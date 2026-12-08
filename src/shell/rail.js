// The rail from the data folder (K08, R1): system/config/shell.yaml says which studio groups the rail has, in which
// order, and which pages each studio's sidebar lists. Each item names a page by its full path; the host resolves it to
// the app that serves it (the longest mount path) and to that app's own nav row (its icon and badge). Pure functions
// over the file's contents and the apps' descriptions, so they are tested without a server.

const KEY = /^[a-z][a-z0-9-]{0,40}$/;
const ROUTE = /^\/[A-Za-z0-9._~\-/]*$/;
export const ACCESS_ROLES = Object.freeze(['Owner', 'Approver', 'Contributor', 'Viewer']);

const text = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
const roleList = (v) => (Array.isArray(v) ? v.filter((r) => typeof r === 'string') : null);
const trimSlash = (p) => (p.length > 1 ? p.replace(/\/+$/, '') : p);

/** The page's full path from an app's mount path and a nav row's path (as the frame's router builds it). */
export const fullPath = (mountPath, path) => (mountPath === '/' ? path : `${mountPath}${path === '/' ? '' : path}`) || '/';
const isUnder = (mountPath, pathname) => mountPath === '/' || pathname === mountPath || pathname.startsWith(`${mountPath}/`);

/** The app that serves `route`: the one whose mount path is the longest prefix (as the frame routes). */
export function appFor(apps, route) {
  return [...apps].filter((a) => a.mountPath && isUnder(a.mountPath, route)).sort((a, b) => b.mountPath.length - a.mountPath.length)[0] ?? null;
}

/**
 * Reads the file's contents into groups and items, and says what is wrong with it. A group or item that can't be read
 * is left out (and named in `problems`); the rest of the rail still draws.
 * @returns {{ groups: object[], problems: string[] }}
 */
export function parseShell(doc) {
  const problems = [];
  const groups = [];
  const seen = new Set();
  const list = Array.isArray(doc?.groups) ? doc.groups : null;
  if (!list) return { groups, problems: ['shell.yaml has no groups: list'] };
  list.forEach((g, gi) => {
    const key = text(g?.key);
    if (!key || !KEY.test(key)) return problems.push(`group ${gi + 1} has no key (lower-case letters, digits and dashes)`);
    if (seen.has(key)) return problems.push(`group ${key} is listed twice`);
    seen.add(key);
    const label = text(g.label);
    if (!label) return problems.push(`group ${key} has no label`);
    const items = [];
    const routes = new Set();
    (Array.isArray(g.items) ? g.items : []).forEach((it, ii) => {
      const route = text(it?.route);
      const itemLabel = text(it?.label);
      if (!route || !ROUTE.test(route)) return problems.push(`item ${ii + 1} of ${key} has no route (a path such as /product/roadmap)`);
      if (!itemLabel) return problems.push(`item ${route} of ${key} has no label`);
      const r = trimSlash(route);
      if (routes.has(r)) return problems.push(`item ${route} is listed twice in ${key}`);
      routes.add(r);
      items.push({ label: itemLabel, route: r, icon: text(it.icon), section: text(it.section), roles: roleList(it.roles) });
    });
    if (!items.length) problems.push(`group ${key} has no items`);
    groups.push({ key, label, title: text(g.title) ?? label, icon: text(g.icon) ?? 'dot', roles: roleList(g.roles), divider: g.divider === true, items });
  });
  for (const role of groups.flatMap((g) => [...(g.roles ?? []), ...g.items.flatMap((i) => i.roles ?? [])])) {
    if (!ACCESS_ROLES.includes(role)) problems.push(`${role} is not an access role (${ACCESS_ROLES.join(', ')})`);
  }
  return { groups, problems };
}

/** The app nav row an item's route is, or null. */
function rowFor(app, route) {
  return (app?.nav ?? []).find((row) => trimSlash(fullPath(app.mountPath, row.path ?? '/')) === route) ?? null;
}

/**
 * Each app's entries checked against the file (R1.5): items whose page no app serves (`missing`), and app pages that
 * have a nav row but are on no group of the rail (`unlisted`). `apps` is every app, unfiltered (shell.list()).
 */
export function checkRail(groups, apps) {
  const missing = [];
  const listed = new Set();
  for (const g of groups) {
    for (const item of g.items) {
      const app = appFor(apps, item.route);
      if (!app || app.apiOnly) { missing.push({ group: g.key, route: item.route, why: 'no app serves it' }); continue; }
      if (app.state !== 'ready') { listed.add(`${app.name} ${item.route}`); continue; }
      const row = rowFor(app, item.route);
      if (!row) { missing.push({ group: g.key, route: item.route, why: `${app.name} has no page there in its navigation` }); continue; }
      listed.add(`${app.name} ${item.route}`);
    }
  }
  const unlisted = [];
  for (const app of apps) {
    if (app.state !== 'ready' || app.apiOnly || app.rail === false) continue;
    for (const row of app.nav ?? []) {
      const route = trimSlash(fullPath(app.mountPath, row.path ?? '/'));
      if (!listed.has(`${app.name} ${route}`)) unlisted.push({ app: app.name, route, label: row.label });
    }
  }
  return { missing, unlisted };
}

const allowed = (roles, accessRole) => !roles?.length || roles.includes(accessRole);

/**
 * The rail one person sees: the groups in the file's order with the items they may see, each resolved to its app.
 * `apps` is this person's (shell.appsFor(person): nav rows they lack the permission for are already left out) and
 * `allApps` everyone's, to tell a page this person may not open from one that doesn't exist. A group left with no item
 * is not drawn.
 */
export function railFor(groups, { apps, allApps = apps, accessRole }) {
  const out = [];
  for (const g of groups) {
    if (!allowed(g.roles, accessRole)) continue;
    const items = [];
    for (const item of g.items) {
      if (!allowed(item.roles, accessRole)) continue;
      const app = appFor(apps, item.route);
      if (!app || app.apiOnly) continue;
      let row = null;
      if (app.state === 'ready') {
        row = rowFor(app, item.route);
        if (!row) continue; // not this person's (a permission) or not a page at all (checkRail names it)
      }
      items.push({
        key: `${app.name}:${row?.key ?? item.route}`,
        label: item.label,
        href: item.route,
        icon: item.icon ?? row?.icon ?? app.icon ?? 'dot',
        section: item.section,
        app: app.name,
        nav: row?.key ?? null,
        badge: row?.badge ?? null,
        state: app.state,
      });
    }
    if (items.length) out.push({ key: g.key, label: g.label, title: g.title, icon: g.icon, divider: g.divider, href: items[0].href, items });
  }
  return out;
}
