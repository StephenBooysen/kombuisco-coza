// /v1/auth (K03): sign in for a factory token, refresh it, sign out, client credentials for an integration service,
// and who am I. The first four are public (they are how a caller gets a token); their answers are never cached.
import { readJson } from './http.js';
import { SignInRefused, NotSignedIn } from '../identity/index.js';

const NO_STORE = { 'Cache-Control': 'no-store', Pragma: 'no-cache' };

export function registerAuthRoutes(router, { identity, audit }) {
  /** Runs a sign-in step; a refusal is audited (with its reason, never with a token or a password) and passed on. */
  async function audited(action, detail, step) {
    try {
      return await step();
    } catch (err) {
      if (err instanceof SignInRefused || err instanceof NotSignedIn) audit({ action: `${action}_refused`, actor: null, ...detail(), reason: err.message });
      throw err;
    }
  }

  router.add('POST', '/auth/session', async ({ req, res }) => {
    const input = await readJson(req);
    const provider = typeof input?.provider === 'string' ? input.provider.slice(0, 20) : null;
    const out = await audited('auth.sign_in', () => ({ provider, email: typeof input?.email === 'string' ? input.email.slice(0, 120) : undefined }), () => identity.signIn(input ?? {}));
    audit({ action: 'auth.signed_in', actor: out.person.id, actor_kind: 'person', provider: provider ?? 'default', roles: out.person.roles });
    if (res.locals) res.locals.audit = { action: 'auth.signed_in', actor: out.person.id, actor_kind: 'person', target: out.person.id };
    return { status: 200, body: out, headers: NO_STORE };
  }, { public: true });

  router.add('POST', '/auth/refresh', async ({ req, res }) => {
    const input = await readJson(req);
    const out = await audited('auth.refresh', () => ({}), () => identity.refresh(input?.refresh_token));
    if (res.locals) res.locals.audit = { action: 'auth.refreshed' };
    return { status: 200, body: out, headers: NO_STORE };
  }, { public: true });

  router.add('DELETE', '/auth/session', async ({ req, res }) => {
    const input = await readJson(req);
    const ended = await identity.signOut(input?.refresh_token);
    if (res.locals) res.locals.audit = { action: ended ? 'auth.signed_out' : 'auth.sign_out_unknown' };
    return { status: 204, text: '', type: 'text/plain', headers: NO_STORE };
  }, { public: true });

  router.add('POST', '/auth/token', async ({ req, res }) => {
    const input = await readJson(req);
    if (input?.grant_type !== 'client_credentials') {
      throw new SignInRefused('grant_type must be client_credentials: this route is for integration services.', { status: 422, code: 'invalid' });
    }
    const clientId = typeof input.client_id === 'string' ? input.client_id.slice(0, 41) : null;
    const out = await audited('auth.token', () => ({ client: clientId }), () => identity.serviceToken(input));
    audit({ action: 'auth.service_token', actor: `service:${clientId}`, actor_kind: 'service', scope: out.scope });
    if (res.locals) res.locals.audit = { action: 'auth.service_token', actor: `service:${clientId}`, actor_kind: 'service' };
    return { status: 200, body: out, headers: NO_STORE };
  }, { public: true });

  router.add('GET', '/auth/me', async ({ actor }) => ({
    status: 200,
    body: { id: actor.id, kind: actor.kind, name: actor.name, roles: actor.roles, permissions: actor.permissions, via: actor.via ?? 'session' },
  }));
}
