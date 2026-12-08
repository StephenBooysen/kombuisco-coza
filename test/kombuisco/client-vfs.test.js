// K07.8 (the VS Code file system) and K07.9 (contract only): apps/kombuisco-client/vfs.js over a live KombuisCo server. The
// extension wraps this class; these tests cover the paths, listing, reading, saving and the stale save.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startKombuisCo } from './helpers.js';
import { FactoryFiles, parsePath } from '../../apps/kombuisco-client/vfs.js';
import { StaleRevision } from '../../apps/kombuisco-client/records.js';

let k;
let base;
const headers = { 'x-test-person': 'stevie' };
const files = () => new FactoryFiles({ base, headers });

before(async () => {
  k = await startKombuisCo();
  base = k.base;
});
after(async () => {
  await k?.stop();
});

test('paths: the three folders, a record file, and nothing else', () => {
  assert.deepEqual(parsePath('/'), { kind: 'root' });
  assert.deepEqual(parsePath('/work-items'), { kind: 'folder', folder: 'work-items' });
  assert.deepEqual(parsePath('/work-items/'), { kind: 'folder', folder: 'work-items' });
  assert.deepEqual(parsePath('/work-items/ST-309.md'), { kind: 'file', folder: 'work-items', id: 'ST-309' });
  assert.deepEqual(parsePath('/products/delivery.md'), { kind: 'file', folder: 'products', id: 'delivery' });
  assert.equal(parsePath('/elsewhere/x.md'), null);
  assert.equal(parsePath('/work-items/ST-309.txt'), null, 'only markdown files');
  assert.equal(parsePath('/work-items/a/b.md'), null, 'no nested paths');
});

test('the root lists the four folders, and a work-items folder lists every work item as a markdown file', async () => {
  const root = await files().readDirectory('/');
  assert.deepEqual(root, [['products', 'directory'], ['work-items', 'directory'], ['teammates', 'directory'], ['artifacts', 'directory']]);
  const artifacts = await files().readDirectory('/artifacts');
  assert.ok(artifacts.some(([name]) => name === 'AR-002.md'), 'the technical design opens from artifacts/ (K07.6)');
  const items = await files().readDirectory('/work-items');
  assert.ok(items.some(([name]) => name === 'ST-309.md'));
  assert.ok(items.every(([name, type]) => name.endsWith('.md') && type === 'file'));
});

test('a record opens as its markdown file, and stat reports a file with its size', async () => {
  const f = files();
  const bytes = await f.readFile('/work-items/ST-309.md');
  const text = Buffer.from(bytes).toString('utf8');
  assert.match(text, /^---\n/);
  assert.match(text, /\nid: ST-309\n/);
  const info = await f.stat('/work-items/ST-309.md');
  assert.equal(info.type, 'file');
  assert.equal(info.size, Buffer.byteLength(text, 'utf8'));
});

test('a saved edit is in the factory: read it back from a new client', async () => {
  const f = files();
  const text = Buffer.from(await f.readFile('/work-items/ST-310.md')).toString('utf8');
  const edited = text.replace(/\n---\n/, '\n---\n\nEdited in VS Code.\n');
  await f.writeFile('/work-items/ST-310.md', Buffer.from(edited, 'utf8'));
  const again = Buffer.from(await files().readFile('/work-items/ST-310.md')).toString('utf8');
  assert.match(again, /Edited in VS Code\./);
});

test('a save over a newer factory version is a stale revision, with the current text', async () => {
  const mine = files();
  const theirs = files();
  const before = Buffer.from(await mine.readFile('/work-items/ST-311.md')).toString('utf8');
  await theirs.readFile('/work-items/ST-311.md');
  await theirs.writeFile('/work-items/ST-311.md', Buffer.from(before.replace(/\n---\n/, '\n---\n\nSomeone else.\n'), 'utf8'));

  let stale = null;
  try {
    await mine.writeFile('/work-items/ST-311.md', Buffer.from(before.replace(/\n---\n/, '\n---\n\nMy version.\n'), 'utf8'));
  } catch (err) {
    stale = err;
  }
  assert.ok(stale instanceof StaleRevision, 'refused as stale, not overwritten');
  assert.match(stale.current, /Someone else\./);
});

test('a folder, an unknown file or an unknown record is not found', async () => {
  const f = files();
  await assert.rejects(f.readFile('/work-items'), (err) => err.code === 'FileNotFound');
  await assert.rejects(f.readFile('/work-items/NOPE-1.md'), (err) => err.code === 'FileNotFound');
  await assert.rejects(f.stat('/nothing/here.md'), (err) => err.code === 'FileNotFound');
  await assert.rejects(f.readDirectory('/work-items/ST-309.md'), (err) => err.code === 'FileNotFound');
});

test('creating a new record file is refused: records are made through the factory\'s own routes', async () => {
  const f = files();
  await assert.rejects(
    f.writeFile('/work-items/NEW-1.md', Buffer.from('---\n---\n'), { create: true }),
    (err) => err.code === 'NoPermissions',
  );
});

test('a person who cannot write gets NoPermissions, not a silent failure', async () => {
  const viewer = new FactoryFiles({ base, headers: { 'x-test-person': 'viewer' } });
  const text = Buffer.from(await viewer.readFile('/work-items/ST-312.md')).toString('utf8');
  await assert.rejects(
    viewer.writeFile('/work-items/ST-312.md', Buffer.from(text.replace(/\n---\n/, '\n---\n\nNope.\n'))),
    (err) => err.code === 'NoPermissions',
  );
});

test('K07.9: the file system calls only the contract\'s list and record routes', async () => {
  const seen = [];
  const real = globalThis.fetch;
  globalThis.fetch = (url, init) => {
    seen.push(new URL(url).pathname);
    return real(url, init);
  };
  try {
    await files().readDirectory('/teammates');
    await files().readFile('/products/delivery.md');
  } finally {
    globalThis.fetch = real;
  }
  assert.ok(seen.length > 0);
  assert.ok(seen.every((p) => /^\/v1\/(products|work-items|teammates)(\/[^/]+)?$/.test(p)), seen.join(', '));
});
