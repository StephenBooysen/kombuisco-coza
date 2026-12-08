// Helpers for the KombuisCo core tests: a factory folder in a temp directory, the API on its own node:http server (no
// host), and a reader for server-sent events.
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createKombuisCo } from '../../src/kombuisco/index.js';
import { writeKombuisCoStory } from '../fixtures/sample-story/kombuisco.js';
import { withCommons } from '../../src/kombuisco/identity/roles.js';

export const tempRoot = () => fs.mkdtemp(path.join(os.tmpdir(), 'kombuisco-test-'));
export const clock = { iso: () => new Date().toISOString() };

/**
 * People for the API tests, as the host's session adapter would give them: a ready actor with its permissions (the
 * K03 tests sign in for real, through test/kombuisco/identity.test.js). Stevie is Admin and Approver.
 */
export const PEOPLE = {
  stevie: ['read', 'write', 'approve', 'hire', 'admin'],
  'priya-s': ['read', 'write'],
  'lerato-m': ['read', 'write', 'approve'],
  'thabo-n': ['read', 'write', 'approve'],
  'jeff-jefferson': ['read', 'write', 'security', 'approve'],
  viewer: ['read'],
  // CHG-020: a person with no role in this factory: the Commons only.
  nobody: [],
};

/** A teammate's permissions: read and write, never approve, admin, hire or deploy (K03-6). */
const TEAMMATE_PERMISSIONS = ['read', 'write'];

/** Who is calling: the `x-test-person` header names one of PEOPLE, or `teammate:<id>` for a teammate. */
export const auth = async (req) => {
  const id = req.headers['x-test-person'];
  if (typeof id === 'string' && id.startsWith('teammate:')) {
    const tid = id.slice('teammate:'.length);
    const permissions = [...withCommons(new Set(TEAMMATE_PERMISSIONS), 'teammate')];
    return { id: tid, kind: 'teammate', name: tid, roles: [], permissions, via: 'token', can: (p) => permissions.includes(p) };
  }
  if (!id || !PEOPLE[id]) return null;
  // As identity's makeActor does: every person has the Commons (CHG-020).
  const permissions = [...withCommons(new Set(PEOPLE[id]), 'person')];
  return { id, kind: 'person', name: id, roles: [], permissions, via: 'session', can: (p) => permissions.includes(p) };
};

/**
 * createKombuisCo on a temp folder (or `root`), served on port 0. CHG-019: KombuisCo writes no sample content; `story` (the
 * default) writes the sample story (test/fixtures/sample-story/kombuisco.js) into a new folder, `story: false` the
 * settings only, as a real start does.
 */
export async function startKombuisCo({ root, story = true, watch = true, ...rest } = {}) {
  const dir = root ?? await tempRoot();
  const kombuisco = await createKombuisCo({ root: dir, clock, auth, story: story ? writeKombuisCoStory : null, watch, log: { info() {}, warn() {}, error() {} }, ...rest });
  const server = http.createServer((req, res) => kombuisco.handle(req, res));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = async (pathname, { method = 'GET', as = 'stevie', headers = {}, json, body } = {}) => {
    const h = { ...headers };
    if (as) h['x-test-person'] = as;
    let payload = body;
    if (json !== undefined) {
      h['content-type'] ??= 'application/json';
      payload = JSON.stringify(json);
    }
    const res = await fetch(base + pathname, { method, headers: h, body: payload });
    const type = res.headers.get('content-type') ?? '';
    const data = /json/.test(type) ? await res.json() : await res.text();
    return { status: res.status, headers: res.headers, body: data, type };
  };
  return {
    root: dir,
    kombuisco,
    base,
    request,
    async stop({ keep = false } = {}) {
      server.closeAllConnections?.();
      await new Promise((resolve) => server.close(resolve));
      await kombuisco.close();
      if (!keep) await fs.rm(dir, { recursive: true, force: true });
    },
  };
}

/** Opens an event stream; `next(n, ms)` resolves with the next n events (or what came in `ms`). */
export async function openStream(base, pathname, { as = 'stevie', headers = {} } = {}) {
  const controller = new AbortController();
  const res = await fetch(base + pathname, { headers: { 'x-test-person': as, ...headers }, signal: controller.signal });
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  const events = [];
  const waiters = [];
  (async () => {
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let i;
        while ((i = buffer.indexOf('\n\n')) >= 0) {
          const block = buffer.slice(0, i);
          buffer = buffer.slice(i + 2);
          const fields = {};
          for (const line of block.split('\n')) {
            if (!line || line.startsWith(':')) continue;
            const j = line.indexOf(':');
            fields[line.slice(0, j)] = line.slice(j + 1).trimStart();
          }
          if (fields.data) {
            events.push({ id: fields.id, event: fields.event, data: JSON.parse(fields.data) });
            for (const w of waiters.splice(0)) w();
          }
        }
      }
    } catch {
      // aborted
    }
  })();
  return {
    status: res.status,
    type: res.headers.get('content-type'),
    events,
    async next(n, ms = 2000) {
      const until = Date.now() + ms;
      while (events.length < n && Date.now() < until) await new Promise((r) => { waiters.push(r); setTimeout(r, 50); });
      return events.slice(0, n);
    },
    close: () => controller.abort(),
  };
}

export async function eventually(check, { ms = 2000, every = 10 } = {}) {
  const until = Date.now() + ms;
  for (;;) {
    try {
      return await check();
    } catch (err) {
      if (Date.now() > until) throw err;
      await new Promise((r) => setTimeout(r, every));
    }
  }
}
