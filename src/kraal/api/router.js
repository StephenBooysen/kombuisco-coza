// A small in-house router (Native Node.js approach: no web framework). Patterns use the OpenAPI notation
// (`/work-items/{id}`), so the contract test can compare the routes with the OpenAPI file exactly (R1.2).

export function createRouter() {
  const routes = [];

  function compile(pattern) {
    const names = [];
    const source = pattern.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\w+)\}/g, (_, name) => {
      names.push(name);
      return '([^/]+)';
    });
    return { regex: new RegExp(`^${source}$`), names };
  }

  return {
    routes,
    /** Adds a route. `options.permission` names the access permission it needs; `public` needs no sign-in. */
    add(method, pattern, handler, options = {}) {
      routes.push({ method, pattern, handler, ...compile(pattern), ...options });
    },
    /** `{ route, params }`, or `{ allowed: [...] }` when only the method is wrong, or null. */
    match(method, pathname) {
      const allowed = [];
      for (const route of routes) {
        const m = route.regex.exec(pathname);
        if (!m) continue;
        if (route.method !== method) {
          allowed.push(route.method);
          continue;
        }
        const params = {};
        route.names.forEach((name, i) => {
          params[name] = decodeURIComponent(m[i + 1]);
        });
        return { route, params };
      }
      return allowed.length ? { allowed: [...new Set(allowed)] } : null;
    },
  };
}
