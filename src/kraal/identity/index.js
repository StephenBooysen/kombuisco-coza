// Identity and access for the factory API (K03). Who is calling comes from one of three places:
//   a factory access token (Authorization: Bearer), issued by POST /v1/auth/session to a person, by
//     POST /v1/auth/token to an integration service, or in-process to a teammate (teammateToken);
//   the host's signed-in session (the web portal, D3), mapped to roles through access.yaml (actorForPerson);
//   nothing, and the route must be public.
// Roles always come from the factory folder: settings/access.yaml for people, each teammate's definition for
// teammates, settings/integrations/<name>.yaml for services. What a role may do is fixed in roles.js.
import crypto from 'node:crypto';
import { createProviders, SignInRefused } from './providers.js';
import { createTokens, ephemeralSecret } from './tokens.js';
import { createSecrets } from './secrets.js';
import { TokenError } from './jwt.js';
import {
  ROLES, DEFAULT_TEAMMATE_ROLES, AGENT_FORBIDDEN_PERMISSIONS, allowedRoles, allowedScopes, isAgentKind, permissionsFor,
} from './roles.js';

export { SignInRefused } from './providers.js';
export { TokenError } from './jwt.js';

const CLIENT = /^[a-z][a-z0-9-]{1,40}$/;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}$/;
const clamp = (n, lo, hi, fallback) => (Number.isFinite(Number(n)) ? Math.min(hi, Math.max(lo, Math.round(Number(n)))) : fallback);
const sameSecret = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(String(a)).digest(), crypto.createHash('sha256').update(String(b)).digest());

/** Refused for want of a valid token or sign-in: 401, with the reason for the client to show. */
export class NotSignedIn extends Error {
  constructor(message, reason = 'invalid_token') {
    super(message);
    this.name = 'NotSignedIn';
    this.reason = reason;
  }
}

/**
 * @param {object} o
 * @param {string} o.root                   the factory folder
 * @param {object} o.index                  the record index (settings, teammates)
 * @param {object} o.locks
 * @param {string} [o.secret]               KRAAL_TOKEN_SECRET; one per process when missing (development and tests)
 * @param {object} [o.env]                  where secret values are read (process.env)
 * @param {Function} [o.fetch]              the network, for the identity providers
 * @param {() => number} [o.now]            real time in ms
 * @param {(email: string) => Promise<{ id, name, email, active }|null>} [o.personByEmail]  the host's people
 * @param {(email: string, password: string) => Promise<{ id, name, email }|null>} [o.verifyLocal]  local sign-in (D4)
 * @param {(entry: object) => void} [o.audit]
 */
export function createIdentity({ root, index, locks, secret, env = process.env, fetch: fetchFn, now = () => Date.now(), personByEmail = null, verifyLocal = null, audit = () => {}, log = console }) {
  const secrets = createSecrets({ env });
  const settingsOf = (name) => index.get(`settings:${name}`)?.data ?? {};
  const lifetimes = () => {
    const auth = settingsOf('auth');
    return { minutes: clamp(auth.token_minutes, 1, 60, 15), refreshDays: clamp(auth.refresh_days, 1, 30, 7) };
  };
  if (!secret) log.warn?.('kraal: KRAAL_TOKEN_SECRET is not set, so factory tokens last until this process stops (development only).');
  const tokens = createTokens({ root, locks, secret: secret || ephemeralSecret(), now, lifetimes });
  const providers = createProviders({ fetch: fetchFn, secret: secrets.value, now });

  /** An actor from what a token or a session says: its permissions worked out once, here. */
  function makeActor({ id, kind, name, roles = [], scopes = [], sid = null, via }) {
    const permissions = kind === 'service' ? new Set(allowedScopes(scopes)) : permissionsFor(roles, kind);
    if (isAgentKind(kind)) for (const p of AGENT_FORBIDDEN_PERMISSIONS) permissions.delete(p);
    return Object.freeze({
      id, kind, name: name ?? id, via, sid,
      roles: kind === 'service' ? [] : [...roles],
      permissions: [...permissions],
      can: (permission) => permissions.has(permission),
    });
  }

  /** A person's roles from access.yaml: by id, by email, and (Entra) by group and app role (R2.2, R4.1). */
  function rolesOfPerson({ id, email, groups = [], appRoles = [] }) {
    const access = settingsOf('access');
    const people = access.people && typeof access.people === 'object' ? access.people : {};
    const wanted = [...(people[id] ?? []), ...(email && email !== id ? people[email] ?? [] : [])];
    for (const g of groups) wanted.push(...(access.groups?.[g] ?? []));
    for (const r of appRoles) if (ROLES.includes(r)) wanted.push(r);
    // A teammate's roles live in its own definition: an access.yaml line cannot make it a person with more.
    const kind = index.get(id)?.type === 'teammate' ? 'teammate' : 'person';
    return allowedRoles(wanted, kind, access.never_for_teammates).roles;
  }

  /** A teammate's roles from its definition, without the ones no teammate may hold (refusals are audited, R5.2). */
  function rolesOfTeammate(entry) {
    const access = settingsOf('access');
    const { roles, dropped } = allowedRoles(entry.data.roles ?? DEFAULT_TEAMMATE_ROLES, 'teammate', access.never_for_teammates);
    if (dropped.length) audit({ action: 'identity.role_refused', actor: entry.id, actor_kind: 'teammate', reason: `a teammate cannot hold ${dropped.join(', ')}`, target: entry.path });
    return roles;
  }

  // ---------- who is calling ----------

  /** The actor behind an Authorization header, or null when there is none. Throws NotSignedIn for a bad token. */
  async function fromBearer(header) {
    if (!header) return null;
    const match = /^Bearer\s+([A-Za-z0-9._~+/-]+=*)$/i.exec(String(header).trim());
    if (!match) throw new NotSignedIn('The Authorization header must be "Bearer <factory token>".', 'invalid_request');
    let claims;
    try {
      claims = tokens.verifyAccess(match[1]);
    } catch (err) {
      if (err instanceof TokenError) throw new NotSignedIn(`The factory token was not accepted: ${err.message}.`);
      throw err;
    }
    if (claims.sid && !(await tokens.sessionOpen(claims.sid))) throw new NotSignedIn('The session behind this token has ended. Sign in again.');
    if (claims.kind === 'teammate') {
      const entry = index.get(claims.sub);
      if (!entry || entry.type !== 'teammate') throw new NotSignedIn(`There is no teammate ${claims.sub} in this factory any more.`);
      if (['paused', 'retired'].includes(entry.data.stage)) throw new NotSignedIn(`${entry.data.name ?? claims.sub} is ${entry.data.stage}, so its tokens no longer work.`);
    }
    if (claims.kind === 'service') {
      const def = settingsOf(`integrations.${claims.sub.replace(/^service:/, '')}`);
      if (!Object.keys(def).length || def.enabled === false) throw new NotSignedIn(`The integration ${claims.sub} is not set up in this factory any more.`);
    }
    return makeActor({ id: claims.sub, kind: claims.kind, name: claims.name, roles: claims.roles, scopes: claims.scopes, sid: claims.sid ?? null, via: 'token' });
  }

  /** The host's signed-in person (the web portal's session cookie), with roles from access.yaml (K03-7). */
  function actorForPerson(person) {
    if (!person?.id) return null;
    return makeActor({ id: person.id, kind: 'person', name: person.name, roles: rolesOfPerson({ id: person.id, email: person.email }), via: 'session' });
  }

  // ---------- signing in (R1 to R3, R7) ----------

  async function personFor(who) {
    const known = personByEmail ? await personByEmail(who.email) : null;
    if (known && known.active === false) throw new SignInRefused(`${who.email} has been switched off in this factory. Ask an Admin.`);
    return known ? { id: known.id, name: known.name ?? who.name, email: who.email } : { id: who.email, name: who.name, email: who.email };
  }

  async function issueFor(person, provider) {
    const roles = rolesOfPerson({ id: person.id, email: person.email, groups: person.groups, appRoles: person.appRoles });
    if (!roles.length) throw new SignInRefused(`${person.email ?? person.id} has no role in this factory yet. Ask an Admin to add you to settings/access.yaml.`);
    const { sid, refreshToken } = await tokens.startSession({ id: person.id, kind: 'person', provider, email: person.email, name: person.name, groups: person.groups, appRoles: person.appRoles });
    const access = tokens.issueAccess({ id: person.id, kind: 'person', name: person.name, roles, sid });
    const actor = makeActor({ id: person.id, kind: 'person', name: person.name, roles, sid, via: 'token' });
    return {
      access_token: access.token, token_type: 'Bearer', expires_in: access.expiresIn, refresh_token: refreshToken,
      person: { id: person.id, name: person.name, email: person.email ?? null, roles: actor.roles, permissions: actor.permissions },
    };
  }

  /** POST /v1/auth/session: an ID token, a code with its PKCE verifier, or (while allowed) a local password. */
  async function signIn(input) {
    const auth = settingsOf('auth');
    const provider = typeof input?.provider === 'string' ? input.provider : auth.provider;
    if (provider === 'local') {
      if (auth.local_sign_in !== true) throw new SignInRefused('Local sign-in is turned off in this factory (settings/auth.yaml). Sign in with your identity provider.');
      const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
      if (!EMAIL.test(email) || typeof input.password !== 'string' || !input.password || input.password.length > 1024) {
        throw new SignInRefused('email and password are required.', { status: 422, code: 'invalid' });
      }
      if (!verifyLocal) throw new SignInRefused('Local sign-in is not available here.', { status: 503, code: 'provider-unavailable' });
      const found = await verifyLocal(email, input.password);
      if (!found) throw new SignInRefused('The email address or password is wrong.', { status: 401 });
      return issueFor({ id: found.id, name: found.name, email }, 'local');
    }
    const who = typeof input?.id_token === 'string'
      ? await providers.verifyIdToken(provider, input.id_token, auth)
      : await providers.exchangeCode(provider, input ?? {}, auth);
    const person = await personFor(who);
    return issueFor({ ...person, groups: who.groups, appRoles: who.appRoles }, provider);
  }

  /** POST /v1/auth/refresh: a new access token and refresh token, with the roles access.yaml gives now. */
  async function refresh(refreshToken) {
    let rotated;
    try {
      rotated = await tokens.rotate(refreshToken);
    } catch (err) {
      if (err instanceof TokenError) throw new NotSignedIn(`The refresh token was not accepted: ${err.message}.`);
      throw err;
    }
    const { session } = rotated;
    const known = personByEmail && session.email ? await personByEmail(session.email) : null;
    if (known && known.active === false) {
      await tokens.endSession(rotated.refreshToken);
      throw new NotSignedIn(`${session.email} has been switched off in this factory.`);
    }
    const roles = rolesOfPerson({ id: session.person, email: session.email, groups: session.groups ?? [], appRoles: session.app_roles ?? [] });
    if (!roles.length) {
      await tokens.endSession(rotated.refreshToken);
      throw new NotSignedIn('You no longer have a role in this factory, so the session has ended.');
    }
    const name = known?.name ?? session.name ?? session.person;
    const access = tokens.issueAccess({ id: session.person, kind: 'person', name, roles, sid: session.sid });
    return { access_token: access.token, token_type: 'Bearer', expires_in: access.expiresIn, refresh_token: rotated.refreshToken };
  }

  /** DELETE /v1/auth/session: ends the session; its access tokens stop working at once. */
  const signOut = (refreshToken) => tokens.endSession(refreshToken);

  // ---------- teammates and services (R5) ----------

  /** POST /v1/auth/token: client credentials for an integration service in settings/integrations/<name>.yaml. */
  async function serviceToken({ client_id: clientId, client_secret: clientSecret } = {}) {
    const refuse = () => new NotSignedIn('The client id or secret is wrong, or that integration is not set up.', 'invalid_client');
    if (typeof clientId !== 'string' || !CLIENT.test(clientId) || typeof clientSecret !== 'string' || !clientSecret || clientSecret.length > 512) throw refuse();
    const def = settingsOf(`integrations.${clientId}`);
    const expected = secrets.value(def.client_secret_ref);
    if (!Object.keys(def).length || def.enabled === false || !expected || !sameSecret(clientSecret, expected)) throw refuse();
    const scopes = allowedScopes(def.scopes ?? ['read']);
    const access = tokens.issueAccess({ id: `service:${clientId}`, kind: 'service', name: def.name ?? clientId, scopes });
    return { access_token: access.token, token_type: 'Bearer', expires_in: access.expiresIn, scope: scopes.join(' ') };
  }

  /** A short-lived token for a teammate, issued in-process to the orchestrator (K04): never Approver or Admin. */
  function teammateToken(id) {
    const entry = index.get(id);
    if (!entry || entry.type !== 'teammate') throw new Error(`There is no teammate ${id}.`);
    if (['paused', 'retired'].includes(entry.data.stage)) throw new Error(`${entry.data.name ?? id} is ${entry.data.stage}.`);
    const roles = rolesOfTeammate(entry);
    const access = tokens.issueAccess({ id: entry.id, kind: 'teammate', name: entry.data.name ?? entry.id, roles });
    return { access_token: access.token, token_type: 'Bearer', expires_in: access.expiresIn, roles };
  }

  return { fromBearer, actorForPerson, makeActor, signIn, refresh, signOut, serviceToken, teammateToken, rolesOfPerson, secrets };
}
