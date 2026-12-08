// Agent runs as one markdown file each (R5.3): `runs/2026-12-05/RUN-0001.md`. The front matter holds the status and
// every finished step with its output; the body is the run's log. A run is a handler made of named steps: each step's
// output is written to the file as soon as it finishes, so after a crash `resumeAll()` starts every run that was
// queued or running, and steps already done return their recorded output instead of running again.
//
// Real agent runs (teammates, the Build line) register their kinds in K04 and K10; K02 brings the engine and one
// kind of its own, `index-check`, which compares the live index with one built fresh from the files.
import { createHash } from 'node:crypto';
import { createIndex } from './index/record-index.js';

export const RUN_STATUSES = ['queued', 'running', 'done', 'failed'];
const OPEN = new Set(['queued', 'running']);
const RETRIES = 3;

export function createRuns({ store, index, ids, clock, log = console }) {
  const kinds = new Map();
  const active = new Map();

  /** Re-reads the run and applies `change(data, body)`, retrying when someone else wrote it in between. */
  async function edit(rel, change, actor) {
    for (let attempt = 1; ; attempt++) {
      const current = await store.read(rel);
      try {
        return await store.update(rel, () => change(structuredClone(current.data), current.body ?? ''), { ifMatch: current.revision, actor, source: 'run' });
      } catch (err) {
        if (err.status !== 409 || attempt >= RETRIES) throw err;
      }
    }
  }

  const stamp = () => clock.iso().slice(11, 19);

  async function execute(id) {
    const entry = index.get(id);
    if (!entry) throw new Error(`No run ${id}`);
    const rel = entry.path;
    const run = await store.read(rel);
    const kind = kinds.get(run.data.kind);
    const actor = run.data.teammate ?? 'system';
    if (!kind) {
      await edit(rel, (data, body) => ({ data: { ...data, status: 'failed', error: `No handler for runs of kind ${data.kind}`, finished_at: clock.iso() }, body }), actor);
      return;
    }
    let current = await edit(rel, (data, body) => ({
      data: { ...data, status: 'running', attempts: (Number(data.attempts) || 0) + 1, started_at: data.started_at ?? clock.iso() },
      body: `${body}${body && !body.endsWith('\n') ? '\n' : ''}- ${stamp()} ${data.attempts ? 'resumed' : 'started'} (attempt ${(Number(data.attempts) || 0) + 1})\n`,
    }), actor);

    const ctx = {
      id,
      path: rel,
      input: current.data.input ?? {},
      record: current.data.record ?? null,
      /** Runs `fn` once per run: a step already in the file returns its recorded output. */
      async step(name, fn) {
        const done = (current.data.steps ?? []).find((s) => s.name === name && s.status === 'done');
        if (done) return done.output ?? null;
        const output = (await fn()) ?? null;
        current = await edit(rel, (data, body) => ({
          data: { ...data, steps: [...(data.steps ?? []).filter((s) => s.name !== name), { name, status: 'done', at: clock.iso(), output }] },
          body: `${body}- ${stamp()} ${name}: done\n`,
        }), actor);
        return output;
      },
      /** Adds a line to the run's log. */
      async note(line) {
        current = await edit(rel, (data, body) => ({ data, body: `${body}- ${stamp()} ${line}\n` }), actor);
      },
    };

    try {
      const result = await kind.handler(ctx);
      await edit(rel, (data, body) => ({ data: { ...data, status: 'done', finished_at: clock.iso(), result: result ?? null }, body: `${body}- ${stamp()} done\n` }), actor);
    } catch (err) {
      log.warn?.(`run ${id} failed: ${err.message}`);
      await edit(rel, (data, body) => ({ data: { ...data, status: 'failed', finished_at: clock.iso(), error: err.message }, body: `${body}- ${stamp()} failed: ${err.message}\n` }), actor);
    }
  }

  function launch(id) {
    if (active.has(id)) return active.get(id);
    const p = execute(id).catch((err) => log.warn?.(`run ${id}: ${err.message}`)).finally(() => active.delete(id));
    active.set(id, p);
    return p;
  }

  const api = {
    kinds: () => [...kinds.keys()].sort(),
    /** Adds a kind of run: `handler(ctx)` uses ctx.step(name, fn) for each step it must not repeat after a crash. */
    register(kind, handler, { title = kind } = {}) {
      kinds.set(kind, { handler, title });
    },
    /** Writes a queued run and starts it. Returns the run record. `defer` writes it without starting it (tests). */
    async start({ kind, record = null, teammate = null, input = {}, actor = 'system', actorKind, defer = false }) {
      const id = await ids.next('RUN', { width: 4 });
      const at = clock.iso();
      const rel = `runs/${at.slice(0, 10)}/${id}.md`;
      const created = await store.create(rel, {
        id, type: 'run', kind, title: `${kinds.get(kind)?.title ?? kind}${record ? ` for ${record}` : ''}`, status: 'queued',
        record: record ?? undefined, teammate: teammate ?? undefined, requested_by: actor, requested_at: at, attempts: 0, steps: [], input,
      }, `# ${id}\n\n- ${at.slice(11, 19)} queued by ${actor}\n`, { actor, actorKind, source: 'api' });
      if (!defer) launch(id);
      return created;
    },
    /** Starts every run the files say was queued or running: the ones a crash or a restart left behind. */
    async resumeAll() {
      const open = index.list({ types: ['run'] }).filter((e) => OPEN.has(e.status));
      for (const e of open) launch(e.id);
      return open.map((e) => e.id);
    },
    async settled() {
      while (active.size) await Promise.allSettled([...active.values()]);
    },
  };

  // K02's own kind: is the index what the files say? Builds a second index from the folder and compares the two.
  // The run's own file changes while it runs, so it is left out of both sides.
  const fingerprint = (ix, own) => ix.snapshot().filter((r) => r.path !== own).map((r) => `${r.path}@${r.revision}`);
  const digest = (lines) => createHash('sha1').update(lines.join('\n')).digest('hex');
  api.register('index-check', async (ctx) => {
    const scan = await ctx.step('scan', async () => {
      const fresh = createIndex({ root: store.root });
      await fresh.build();
      return { records: fresh.size, digest: digest(fingerprint(fresh, ctx.path)) };
    });
    return ctx.step('compare', async () => {
      const live = fingerprint(index, ctx.path);
      if (digest(live) === scan.digest) return { records: scan.records, matches: true, missing: [], extra: [] };
      const fresh = createIndex({ root: store.root });
      await fresh.build();
      const files = new Set(fingerprint(fresh, ctx.path));
      const held = new Set(live);
      return {
        records: fresh.size,
        matches: false,
        missing: [...files].filter((x) => !held.has(x)).slice(0, 20),
        extra: [...held].filter((x) => !files.has(x)).slice(0, 20),
      };
    });
  }, { title: 'Index check' });

  return api;
}
