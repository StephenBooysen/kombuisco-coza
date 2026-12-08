// K07.6: the VS Code KombuisCo view (apps/vscode-extension/extension.js) with a stub `vscode` module, over a live KombuisCo.
// The stub records what the extension registers, so the test can ask the tree what it shows: the sections, the records
// and where a click opens. The request carries the test person's header through a wrapped fetch, since the extension
// sends a factory token, not a test header.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startKombuisCo } from './helpers.js';
import { createStub, loadExtension, contextFor } from './vscode-stub.js';

let k;
let base;
let token = null;
const realFetch = globalThis.fetch;
const { vscode, captured } = createStub();
const extension = loadExtension(vscode);

async function activate(secret) {
  captured.tree = null;
  captured.secrets.clear();
  if (secret) captured.secrets.set('kombuisco.token', secret);
  await extension.activate(contextFor(captured));
  return captured.tree;
}

const labelsOf = (items) => items.map((i) => i.label);
const sectionOf = async (tree, name) => {
  const roots = await tree.getChildren();
  return roots.find((r) => r.label === name);
};

before(async () => {
  k = await startKombuisCo();
  base = k.base;
  // The extension sends its token; the test stands in for a token with the test person's header.
  globalThis.fetch = (url, init = {}) => {
    const headers = { ...(init.headers ?? {}) };
    if (headers.authorization === 'Bearer test-person') {
      delete headers.authorization;
      headers['x-test-person'] = 'stevie';
    }
    return realFetch(url, { ...init, headers });
  };
});
after(async () => {
  globalThis.fetch = realFetch;
  await k?.stop();
});

test('with the address and a token, the KombuisCo view shows its sections in order', async () => {
  captured.config = { 'kombuisco.url': base };
  token = 'test-person';
  const tree = await activate('test-person');
  const roots = await tree.getChildren();
  assert.deepEqual(labelsOf(roots), ['Waiting for me', 'My tasks', 'My work', 'Pull requests to review', 'Work items', 'Products', 'Teammates', 'Runs', 'Commons']);
});

test('Work items shows the types; a story opens its record from work-items/ in the kombuisco: file system', async () => {
  const tree = captured.tree;
  const work = await sectionOf(tree, 'Work items');
  const types = await tree.getChildren(work);
  assert.ok(labelsOf(types).includes('Stories'));
  const stories = await tree.getChildren(types.find((t) => t.label === 'Stories'));
  const st309 = stories.find((s) => s.label === 'See the slots left today');
  assert.ok(st309, 'ST-309 is listed');
  assert.equal(st309.command.command, 'vscode.open');
  assert.equal(st309.command.arguments[0].toString(), 'kombuisco:/work-items/ST-309.md');
});

test('Products open from products/, and Teammates from teammates/', async () => {
  const tree = captured.tree;
  const products = await tree.getChildren(await sectionOf(tree, 'Products'));
  const delivery = products.find((p) => p.label === 'Delivery');
  assert.ok(delivery, 'the Delivery product is listed');
  assert.equal(delivery.command.arguments[0].toString(), 'kombuisco:/products/delivery.md');
  const teammates = await tree.getChildren(await sectionOf(tree, 'Teammates'));
  assert.ok(teammates.length > 0);
  assert.match(teammates[0].command.arguments[0].toString(), /^kombuisco:\/teammates\/.+\.md$/);
});

test('a Commons channel opens as a read-only, untitled document, never written to the factory', async () => {
  const tree = captured.tree;
  const channels = await tree.getChildren(await sectionOf(tree, 'Commons'));
  assert.ok(channels.length > 0, 'the seed has channels this person can see');
  const before = captured.opened.length;
  await captured.commands['kombuisco.openChannel'](channels[0].command.arguments[0], channels[0].label);
  assert.equal(captured.opened.length, before + 1);
  const doc = captured.opened.at(-1);
  assert.equal(doc.language, 'markdown');
  assert.match(doc.content, /Read only: this copy is not saved to the factory\./);
  assert.match(doc.content, /### question · bo/, 'the posts are read into the document');
});

test('without a token, the view offers to sign in (K03), or to set a token', async () => {
  token = null;
  const tree = await activate(undefined);
  const roots = await tree.getChildren();
  assert.deepEqual(labelsOf(roots), ['Sign in to KombuisCo', 'Or set a factory token']);
  assert.equal(roots[0].command.command, 'kombuisco.signIn');
  assert.equal(roots[1].command.command, 'kombuisco.setToken');
});

test('without an address, the view says so instead of failing', async () => {
  captured.config = {};
  const tree = await activate('test-person');
  const roots = await tree.getChildren();
  assert.equal(roots.length, 1);
  assert.equal(roots[0].label, 'Set kombuisco.url in the settings to your factory address.');
});

test('BUG-001: an address the server does not speak (https for a plain-http KombuisCo) names the address and the scheme to check', async () => {
  // The factory listens on plain http; with https in kombuisco.url the TLS handshake fails. The view must say which address
  // it tried and what to check, not "fetch failed".
  captured.config = { 'kombuisco.url': base.replace(/^http:/, 'https:') };
  const tree = await activate('test-person');
  const roots = await tree.getChildren();
  assert.equal(roots.length, 1);
  assert.match(roots[0].label, /^KombuisCo did not answer at https:\/\/.+\. Check kombuisco\.url/);
  assert.doesNotMatch(roots[0].label, /fetch failed/, 'no raw network error text in the label');
});
