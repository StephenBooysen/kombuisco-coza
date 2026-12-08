// npm run steering:sync          copies .claude/steering/kombuisco-shared-rules.md into each app's .claude/steering/kombuisco.md,
//                                so an agent working in an app loads the shared rules
// npm run steering:sync -- --check  changes nothing; exits 1 if any copy is missing or out of date
// The solution root owns everything shared; the copies are generated and never edited by hand. The rules name every
// path from the solution root, so each copy is a byte copy of the source. Until 2026-12-05 the source was
// nooblyjs-ai-shared-rules.md and the copies nooblyjs-ai.md (removed under D1); a sync deletes a copy left under that name.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** The solution root: the host at the top, its apps under src/apps/. */
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SOURCE = path.join(ROOT, '.claude', 'steering', 'kombuisco-shared-rules.md');
export const COPY = 'kombuisco.md';
const OLD_COPY = 'nooblyjs-ai.md';
// The folders that get a copy: every app under src/apps/. The libraries beside the solution (nooblyjs-core, the agent
// harness) are other repositories and get none. The Software Factory's Test section (src/apps/factory/quality) reads the
// Factory's copy.

async function repoDirs(root) {
  const apps = (await fs.readdir(path.join(root, 'src', 'apps'), { withFileTypes: true }).catch(() => []))
    .filter((d) => d.isDirectory()).map((d) => `src/apps/${d.name}`);
  return apps.sort();
}

/** Each folder that exists, with where its copy goes and whether that copy matches the source. */
export async function steeringCopies({ root = ROOT } = {}) {
  const source = await fs.readFile(SOURCE, 'utf8');
  const copies = [];
  for (const repoDir of await repoDirs(root)) {
    const dir = path.join(root, repoDir);
    if (!(await fs.stat(dir).catch(() => null))?.isDirectory()) continue;
    const target = path.join(dir, '.claude', 'steering', COPY);
    const old = path.join(dir, '.claude', 'steering', OLD_COPY);
    const now = await fs.readFile(target, 'utf8').catch(() => null);
    const leftover = Boolean(await fs.stat(old).catch(() => null));
    copies.push({ repo: repoDir, target, old: leftover ? old : null, source, current: now === source && !leftover });
  }
  return copies;
}

async function main() {
  const check = process.argv.includes('--check');
  const copies = await steeringCopies();
  const stale = copies.filter((c) => !c.current);
  if (check) {
    for (const c of stale) console.error(`out of date: ${c.repo}/.claude/steering/${COPY} (run npm run steering:sync)`);
    if (!stale.length) console.log(`steering: ${copies.length} copies match .claude/steering/kombuisco-shared-rules.md`);
    process.exitCode = stale.length ? 1 : 0;
    return;
  }
  for (const c of stale) {
    await fs.mkdir(path.dirname(c.target), { recursive: true });
    await fs.writeFile(c.target, c.source);
    console.log(`wrote ${c.repo}/.claude/steering/${COPY}`);
    if (c.old) {
      await fs.rm(c.old);
      console.log(`removed ${c.repo}/.claude/steering/${OLD_COPY} (the copy of the removed NooblyJS rules)`);
    }
  }
  console.log(`steering: ${copies.length} copies, ${stale.length} updated`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
