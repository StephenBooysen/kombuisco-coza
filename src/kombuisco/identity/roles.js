// Roles and permissions (K03, R4). The roles are the KombuisCo set, assigned in settings/access.yaml; what each role may
// do is fixed here, in code, so an edit to a settings file cannot widen it. A teammate or an integration service can
// never hold Approver or Admin, and never gets approve, admin, hire or deploy, whatever a file says (R5.2, D10).

export const ROLES = Object.freeze(['Product Owner', 'Architect', 'Engineer', 'Tester', 'DevOps', 'Approver', 'Security Lead', 'Admin']);

/**
 * The permissions the API checks (each /v1 route names one):
 * read     see records, channels, runs and the index
 * write    create and change records, post in channels, start runs
 * approve  vote on a gate (K05)
 * deploy   go-live actions (K11)
 * security see restricted security findings and the security channel (K12)
 * hire     hire, change and retire teammates
 * admin    settings, the index rebuild, every restricted channel
 * commons  read the Commons channels one may see and post in them (CHG-020): every person has it, whatever their
 *          roles (the Commons is open to everyone), and so does anyone with read
 */
export const PERMISSIONS = Object.freeze(['read', 'write', 'approve', 'deploy', 'security', 'hire', 'admin', 'commons']);

export const ROLE_PERMISSIONS = Object.freeze({
  'Product Owner': ['read', 'write'],
  Architect: ['read', 'write'],
  Engineer: ['read', 'write'],
  Tester: ['read', 'write'],
  DevOps: ['read', 'write', 'deploy'],
  Approver: ['read', 'approve'],
  'Security Lead': ['read', 'write', 'security'],
  Admin: ['read', 'write', 'hire', 'admin'],
});

/**
 * Never a teammate's or a service's, even if settings name them (kombuisco-application-architecture.md, D10). Deploy is
 * kept from them too until the Ops Studio (K11) decides what a teammate may run.
 */
export const AGENT_FORBIDDEN_ROLES = Object.freeze(['Approver', 'Admin']);
export const AGENT_FORBIDDEN_PERMISSIONS = Object.freeze(['approve', 'admin', 'hire', 'deploy']);
/** What a teammate is when its definition names no roles: it drafts. */
export const DEFAULT_TEAMMATE_ROLES = Object.freeze(['Engineer']);
/** What an integration service may be given as scopes. */
export const SERVICE_SCOPES = Object.freeze(['read', 'write']);

export const isAgentKind = (kind) => kind === 'teammate' || kind === 'service';

/**
 * The roles an actor of `kind` may hold out of `wanted`: unknown names are dropped, and for a teammate or service the
 * forbidden ones too (plus any `extraForbidden` access.yaml's never_for_teammates adds; it can add, never remove).
 * Returns { roles, dropped }.
 */
export function allowedRoles(wanted, kind, extraForbidden = []) {
  const forbidden = new Set(isAgentKind(kind) ? [...AGENT_FORBIDDEN_ROLES, ...extraForbidden] : []);
  const roles = [];
  const dropped = [];
  for (const role of Array.isArray(wanted) ? wanted : []) {
    if (!ROLES.includes(role) || forbidden.has(role)) dropped.push(String(role));
    else if (!roles.includes(role)) roles.push(role);
  }
  return { roles, dropped };
}

/** The permissions of `roles` for an actor of `kind` (a person, a teammate or a service). */
export function permissionsFor(roles, kind) {
  const out = new Set();
  for (const role of roles) for (const p of ROLE_PERMISSIONS[role] ?? []) out.add(p);
  if (isAgentKind(kind)) for (const p of AGENT_FORBIDDEN_PERMISSIONS) out.delete(p);
  return withCommons(out, kind);
}

/** CHG-020: the Commons is open to everyone: every person, with or without a role, and anyone who may read. */
export function withCommons(permissions, kind) {
  if (kind === 'person' || permissions.has('read')) permissions.add('commons');
  return permissions;
}

/** A service's scopes, cut to what a service may hold. */
export function allowedScopes(wanted) {
  return [...new Set((Array.isArray(wanted) ? wanted : []).filter((s) => SERVICE_SCOPES.includes(s)))];
}
