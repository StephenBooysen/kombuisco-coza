// npm run clients:sync: copies KombuisCo's components (public/kombuisco/, K01) and the clients' shared library
// (apps/kombuisco-client/) into the two extensions, which cannot load files from outside their own folder (K07, R4.3):
//
//   public/kombuisco/        -> apps/chrome-extension/kombuisco/      and apps/vscode-extension/media/kombuisco/
//   apps/kombuisco-client/   -> apps/chrome-extension/kombuisco-client/ and apps/vscode-extension/media/kombuisco-client/
//
// The sources are the truth: never edit a copy. `--check` compares only and exits 1 when a copy is missing or differs
// (test/kombuisco/clients-sync.test.js runs it).
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NOTICE = 'Copied by npm run clients:sync from';

export const COPIES = [
  { from: 'public/kombuisco', to: 'apps/chrome-extension/kombuisco' },
  { from: 'public/kombuisco', to: 'apps/vscode-extension/media/kombuisco' },
  { from: 'apps/kombuisco-client', to: 'apps/chrome-extension/kombuisco-client' },
  { from: 'apps/kombuisco-client', to: 'apps/vscode-extension/media/kombuisco-client' },
];

async function filesUnder(dir, base = dir) {
  const out = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await filesUnder(full, base));
    else out.push(path.relative(base, full));
  }
  return out.sort();
}

const readme = (from) => `# Do not edit\n\n${NOTICE} \`${from}/\`. Change the source and run it again.\n`;

/** The differences between each source and its copy: `[{ copy, file, problem }]`. */
export async function compare() {
  const problems = [];
  for (const { from, to } of COPIES) {
    const src = path.join(ROOT, from);
    const dst = path.join(ROOT, to);
    const want = await filesUnder(src);
    let have = [];
    try { have = (await filesUnder(dst)).filter((f) => f !== 'README.md'); } catch { /* missing: every file is a problem */ }
    for (const f of want) {
      if (!have.includes(f)) { problems.push({ copy: to, file: f, problem: 'missing' }); continue; }
      const [a, b] = await Promise.all([fs.readFile(path.join(src, f)), fs.readFile(path.join(dst, f))]);
      if (!a.equals(b)) problems.push({ copy: to, file: f, problem: 'differs' });
    }
    for (const f of have) if (!want.includes(f)) problems.push({ copy: to, file: f, problem: 'not in the source' });
  }
  return problems;
}

export async function sync() {
  for (const { from, to } of COPIES) {
    const dst = path.join(ROOT, to);
    await fs.rm(dst, { recursive: true, force: true });
    await fs.cp(path.join(ROOT, from), dst, { recursive: true });
    await fs.writeFile(path.join(dst, 'README.md'), readme(from));
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    const problems = await compare();
    for (const p of problems) console.log(`${p.copy}/${p.file}: ${p.problem}`);
    console.log(problems.length ? `${problems.length} difference(s): run npm run clients:sync` : 'The clients\' copies match their sources.');
    process.exitCode = problems.length ? 1 : 0;
  } else {
    await sync();
    console.log(`Copied ${COPIES.length} folders into the extensions.`);
  }
}
