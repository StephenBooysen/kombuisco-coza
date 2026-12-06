// K07.6: the VS Code Kraal view (apps/vscode-extension/extension.js) with a stub `vscode` module, over a live Kraal.
// The stub records what the extension registers, so the test can ask the tree what it shows: the sections, the records
// and where a click opens. The request carries the test person's header through a wrapped fetch, since the extension
// sends a factory token, not a test header.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import Module, { createRequire } from 'node:module';
import { startKraal } from './helpers.js';

let k;
let base;
let token = null;
const realFetch = globalThis.fetch;
const captured = { tree: null, commands: {}, opened: [], config: {} };

class Emitter {
  constructor() { this.listeners = []; this.event = (fn) => { this.listeners.push(fn); return { dispose() {} }; }; }
  fire(v) { for (const fn of this.listeners) fn(v); }
}
const Disposable = class { constructor(fn) { this.fn = fn; } dispose() { this.fn?.(); } };
class TreeItem { constructor(label, collapsibleState) { this.label = label; this.collapsibleState = collapsibleState; } }
class ThemeIcon { constructor(id) { this.id = id; } }
const stub = {
  EventEmitter: Emitter,
  Disposable,
  TreeItem,
  ThemeIcon,
  TreeItemCollapsibleState: { None: 0, Collapsed: 1 },
  FileChangeType: { Changed: 1 },
  FileSystemError: {
    Unavailable: (m) => new Error(m), NoPermissions: (m) => new Error(m), FileNotFound: (p) => new Error(p),
  },
  Uri: { parse: (s) => ({ toString: () => s, path: s.replace(/^kraal:/, '') }) },
  workspace: {
    getConfiguration: () => ({ get: (k) => captured.config[k] }),
    registerFileSystemProvider: () => new Disposable(),
    onDidChangeConfiguration: () => new Disposable(),
    openTextDocument: async (o) => { captured.opened.push(o); return { uri: 'untitled' }; },
  },
  window: {
    registerTreeDataProvider: (id, p) => { captured.tree = p; return new Disposable(); },
    showWarningMessage: async () => undefined,
    showInformationMessage: () => undefined,
    showErrorMessage: () => undefined,
    showInputBox: async () => undefined,
    showTextDocument: async () => undefined,
  },
  commands: {
    registerCommand: (id, fn) => { captured.commands[id] = fn; return new Disposable(); },
    executeCommand: async () => undefined,
  },
};

const require = createRequire(import.meta.url);
const realLoad = Module._load;
Module._load = function load(request, ...rest) {
  return request === 'vscode' ? stub : realLoad.call(this, request, ...rest);
};
const extension = require('../../apps/vscode-extension/extension.js');
Module._load = realLoad;

function contextWith(secret) {
  return { subscriptions: [], secrets: { get: async () => secret, store: async () => undefined } };
}

async function activate(secret) {
  captured.tree = null;
  await extension.activate(contextWith(secret));
  return captured.tree;
}

const labelsOf = (items) => items.map((i) => i.label);
const sectionOf = async (tree, name) => {
  const roots = await tree.getChildren();
  return roots.find((r) => r.label === name);
};

before(async () => {
  k = await startKraal();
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

test('with the address and a token, the Kraal view shows its sections in order', async () => {
  captured.config = { 'kraal.url': base };
  token = 'test-person';
  const tree = await activate('test-person');
  const roots = await tree.getChildren();
  assert.deepEqual(labelsOf(roots), ['Waiting for me', 'My work', 'Work items', 'Products', 'Teammates', 'Commons']);
});

test('Work items shows the types; a story opens its record from work-items/ in the kraal: file system', async () => {
  const tree = captured.tree;
  const work = await sectionOf(tree, 'Work items');
  const types = await tree.getChildren(work);
  assert.ok(labelsOf(types).includes('Stories'));
  const stories = await tree.getChildren(types.find((t) => t.label === 'Stories'));
  const st309 = stories.find((s) => s.label === 'See the slots left today');
  assert.ok(st309, 'ST-309 is listed');
  assert.equal(st309.command.command, 'vscode.open');
  assert.equal(st309.command.arguments[0].toString(), 'kraal:/work-items/ST-309.md');
});

test('Products open from products/, and Teammates from teammates/', async () => {
  const tree = captured.tree;
  const products = await tree.getChildren(await sectionOf(tree, 'Products'));
  const delivery = products.find((p) => p.label === 'Delivery');
  assert.ok(delivery, 'the Delivery product is listed');
  assert.equal(delivery.command.arguments[0].toString(), 'kraal:/products/delivery.md');
  const teammates = await tree.getChildren(await sectionOf(tree, 'Teammates'));
  assert.ok(teammates.length > 0);
  assert.match(teammates[0].command.arguments[0].toString(), /^kraal:\/teammates\/.+\.md$/);
});

test('a Commons channel opens as a read-only, untitled document, never written to the factory', async () => {
  const tree = captured.tree;
  const channels = await tree.getChildren(await sectionOf(tree, 'Commons'));
  assert.ok(channels.length > 0, 'the seed has channels this person can see');
  const before = captured.opened.length;
  await captured.commands['kraal.openChannel'](channels[0].command.arguments[0], channels[0].label);
  assert.equal(captured.opened.length, before + 1);
  const doc = captured.opened.at(-1);
  assert.equal(doc.language, 'markdown');
  assert.match(doc.content, /Read only: this copy is not saved to the factory\./);
  assert.match(doc.content, /### question · bo/, 'the posts are read into the document');
});

test('without a token, the view says to sign in, and offers the token command', async () => {
  token = null;
  const tree = await activate(undefined);
  const roots = await tree.getChildren();
  assert.equal(roots.length, 1);
  assert.equal(roots[0].label, 'Sign in: set the factory token');
  assert.equal(roots[0].command.command, 'kraal.setToken');
});

test('without an address, the view says so instead of failing', async () => {
  captured.config = {};
  const tree = await activate('test-person');
  const roots = await tree.getChildren();
  assert.equal(roots.length, 1);
  assert.equal(roots[0].label, 'Set kraal.url in the settings to your factory address.');
});

test('BUG-001: an address the server does not speak (https for a plain-http Kraal) names the address and the scheme to check', async () => {
  // The factory listens on plain http; with https in kraal.url the TLS handshake fails. The view must say which address
  // it tried and what to check, not "fetch failed".
  captured.config = { 'kraal.url': base.replace(/^http:/, 'https:') };
  const tree = await activate('test-person');
  const roots = await tree.getChildren();
  assert.equal(roots.length, 1);
  assert.match(roots[0].label, /^Kraal did not answer at https:\/\/.+\. Check kraal\.url/);
  assert.doesNotMatch(roots[0].label, /fetch failed/, 'no raw network error text in the label');
});
