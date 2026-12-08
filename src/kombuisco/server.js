// The Factory API's request handler: a plain `(req, res)` function (K02-1), mounted at /v1 by the host today and
// servable by `node:http` on its own later. It finds the route, checks who is calling and what they may do, runs the
// handler and sends its answer; every error leaves as an RFC 9457 problem document (R1.3).
import { createRouter } from './api/router.js';
import { registerRoutes } from './api/routes.js';
import { createEventStream } from './api/sse.js';
import { registerAuthRoutes } from './api/auth-routes.js';
import { Problem } from './api/problem.js';
import { NotSignedIn, SignInRefused } from './identity/index.js';
import { sendJson, sendText, sendProblem } from './api/http.js';
import { represent } from './api/records.js';

const PREFIX = '/v1';

/**
 * @param {object} o
 * @param {object} o.identity  factory tokens, sign-in and roles (identity/index.js, K03)
 * @param {(req) => Promise<object|null>} [o.auth]
 *   the host's signed-in session, for the web portal: a person ({ id, name, email }), whose roles come from
 *   access.yaml; or (tests) a ready actor with its own `can`
 * @param {(entry: object) => void} [o.audit]  told of every refusal (the host keeps its own audit of every write)
 */
export function createHandler({ store, index, ids, runs, clock, identity, auth = async () => null, log = console, audit = () => {}, searchPeople = null }) {
  const router = createRouter();
  const refuse = (actor, permission, detail, instance, method) => {
    audit({ action: 'access.refused', actor: actor.id, actor_kind: actor.kind, permission, path: instance, method, reason: detail });
    return new Problem('forbidden', detail);
  };
  const { canSeeChannel } = registerRoutes(router, { store, index, ids, runs, clock, events: store.events, refuse, audit, searchPeople });
  registerAuthRoutes(router, { identity, audit });

  /** Who is calling: a factory token first (never falling back to the cookie when one is sent), then the session. */
  async function identify(req) {
    const header = req.headers.authorization;
    if (header) return identity.fromBearer(header);
    const fromSession = await auth(req);
    if (!fromSession) return null;
    return typeof fromSession.can === 'function' ? fromSession : identity.actorForPerson(fromSession);
  }
  const stream = createEventStream({ store, canSeeChannel, log });
  // CHG-020: open to everyone for the Commons; without read, only the events of channels one may see (sse.js).
  router.add('GET', '/events', (ctx) => stream.handle(ctx), { permission: 'commons' });

  async function handle(req, res) {
    const url = new URL(req.originalUrl ?? req.url, 'http://kombuisco.local');
    const instance = url.pathname;
    let pathname = url.pathname;
    if (pathname !== PREFIX && !pathname.startsWith(`${PREFIX}/`)) return sendProblem(res, 'not-found', `${pathname} is not a /v1 route.`, instance);
    pathname = pathname.slice(PREFIX.length).replace(/\/+$/, '') || '/';
    try {
      const found = router.match(req.method === 'HEAD' ? 'GET' : req.method, pathname);
      if (!found) throw new Problem('not-found', `There is no route ${req.method} ${instance}.`);
      if (found.allowed) {
        return sendProblem(res, 'method-not-allowed', `${instance} takes ${found.allowed.join(', ')}.`, instance, { headers: { Allow: found.allowed.join(', ') } });
      }
      const { route, params } = found;
      let actor = null;
      if (!route.public) {
        actor = await identify(req);
        if (!actor) throw new Problem('sign-in-required', 'Sign in to use the factory API: send a factory token (Authorization: Bearer) from POST /v1/auth/session.');
        // Every request names who made it in the host's audit log, a teammate or a service as much as a person (R5.3).
        if (res.locals) res.locals.audit = { ...(res.locals.audit ?? {}), actor: actor.id, actor_kind: actor.kind, via: actor.via ?? 'session' };
        if (route.permission && !(await actor.can(route.permission))) {
          if (res.locals) res.locals.audit = { ...res.locals.audit, action: 'access.refused', permission: route.permission, reason: `lacks ${route.permission}` };
          throw refuse(actor, route.permission, `This needs the ${route.permission} permission, which ${actor.kind === 'person' ? 'your roles do not give' : `a ${actor.kind} never has or was not given`}.`, instance, req.method);
        }
      }
      const out = await route.handler({ req, res, params, query: url.searchParams, actor, instance });
      if (!out) return undefined; // the handler answered itself (the event stream)
      if (out.problem) return sendProblem(res, out.problem, out.detail, instance);
      if (out.text !== undefined) return sendText(res, out.status, out.text, out.type, out.headers);
      return sendJson(res, out.status, out.body, out.headers);
    } catch (err) {
      if (err instanceof NotSignedIn) {
        const description = err.message.replace(/["\\]/g, "'");
        return sendProblem(res, 'sign-in-required', err.message, instance, { headers: { 'WWW-Authenticate': `Bearer realm="kombuisco", error="${err.reason}", error_description="${description}"` } });
      }
      if (err instanceof SignInRefused) {
        if (res.locals) res.locals.audit = { ...(res.locals.audit ?? {}), action: 'auth.sign_in_refused', reason: err.message };
        const code = err.code === 'sign-in-refused' ? 'sign-in-refused' : err.code;
        return sendProblem(res, code, err.message, instance, code === 'sign-in-refused' ? { status: err.status } : {});
      }
      if (err instanceof Problem) {
        if (err.code === 'forbidden' && res.locals && !res.locals.audit?.action) res.locals.audit = { ...(res.locals.audit ?? {}), action: 'access.refused', reason: err.message };
        return sendProblem(res, err.code, err.message, instance, err.extra);
      }
      if (err.code && err.status && err.name === 'StoreError') {
        const extra = {};
        if (err.current) {
          extra.current = represent(err.current);
          extra.headers = { ETag: `"${err.current.revision}"` };
        }
        if (err.field) extra.field = err.field;
        return sendProblem(res, err.code, err.message, instance, extra);
      }
      log.error?.(`kombuisco ${req.method} ${instance}: ${err.stack ?? err.message}`);
      return sendProblem(res, 'store-error', 'The factory could not finish this request. Nothing was half-written.', instance);
    }
  }

  return { handle, router, stream };
}
