// A stub `vscode` module for the KombuisCo VS Code extension's tests (K07.6 to K07.8). It records what the extension
// registers (the tree, the commands, the status bar item, webview panels) and answers the prompts from queues the test
// fills, so a test can drive a command as a person would. `loadExtension()` loads apps/vscode-extension/extension.js
// with this stub in place of the real module.
import Module, { createRequire } from 'node:module';

export function createStub() {
  const captured = {
    tree: null, commands: {}, opened: [], shown: [], config: {}, messages: [], status: null, panels: [],
    inputs: [], picks: [], choices: [], executed: [], fs: null, secrets: new Map(),
  };
  class Emitter {
    constructor() { this.listeners = []; this.event = (fn) => { this.listeners.push(fn); return { dispose() {} }; }; }
    fire(v) { for (const fn of this.listeners) fn(v); }
  }
  const Disposable = class { constructor(fn) { this.fn = fn; } dispose() { this.fn?.(); } };
  class TreeItem { constructor(label, collapsibleState) { this.label = label; this.collapsibleState = collapsibleState; } }
  class ThemeIcon { constructor(id) { this.id = id; } }
  const uri = (s) => ({ toString: () => s, path: s.replace(/^[a-z]+:/, ''), scheme: s.split(':')[0] });
  const say = (level) => (text) => { captured.messages.push({ level, text }); return Promise.resolve(undefined); };

  const vscode = {
    EventEmitter: Emitter,
    Disposable,
    TreeItem,
    ThemeIcon,
    TreeItemCollapsibleState: { None: 0, Collapsed: 1 },
    FileChangeType: { Changed: 1 },
    StatusBarAlignment: { Left: 1, Right: 2 },
    ViewColumn: { Active: -1 },
    FileSystemError: {
      Unavailable: (m) => new Error(m), NoPermissions: (m) => new Error(m), FileNotFound: (p) => new Error(p),
    },
    Uri: { parse: uri, joinPath: (base, ...parts) => uri(`${base.toString()}/${parts.join('/')}`) },
    workspace: {
      getConfiguration: () => ({ get: (k) => captured.config[k] }),
      registerFileSystemProvider: (scheme, provider) => { captured.fs = provider; return new Disposable(); },
      onDidChangeConfiguration: () => new Disposable(),
      openTextDocument: async (o) => { captured.opened.push(o); return { uri: 'untitled' }; },
    },
    window: {
      registerTreeDataProvider: (id, p) => { captured.tree = p; return new Disposable(); },
      createStatusBarItem: () => {
        captured.status = { text: '', tooltip: '', command: null, visible: false, show() { this.visible = true; }, hide() { this.visible = false; }, dispose() {} };
        return captured.status;
      },
      createWebviewPanel: (viewType, title) => {
        const listeners = [];
        const panel = {
          viewType, title, posted: [], disposed: false,
          webview: {
            html: '', cspSource: 'vscode-resource:',
            asWebviewUri: (u) => u,
            onDidReceiveMessage: (fn) => { listeners.push(fn); return new Disposable(); },
            postMessage: async (m) => { panel.posted.push(m); return true; },
          },
          /** What the webview would send: runs the extension's handlers and waits for them. */
          send: async (m) => { for (const fn of listeners) await fn(m); },
          reveal() {},
          onDidDispose: () => new Disposable(),
        };
        captured.panels.push(panel);
        return panel;
      },
      showWarningMessage: (text) => { captured.messages.push({ level: 'warning', text }); return Promise.resolve(captured.choices.shift()); },
      showInformationMessage: say('info'),
      showErrorMessage: say('error'),
      showInputBox: async () => captured.inputs.shift(),
      showQuickPick: async (items) => {
        const want = captured.picks.shift();
        const list = await items;
        return typeof want === 'function' ? list.find(want) : want;
      },
      showTextDocument: async (d) => { captured.shown.push(d); return undefined; },
    },
    commands: {
      registerCommand: (id, fn) => { captured.commands[id] = fn; return new Disposable(); },
      executeCommand: async (...args) => { captured.executed.push(args); return undefined; },
    },
  };
  return { vscode, captured };
}

/** The extension, loaded with the stub. */
export function loadExtension(vscode) {
  const require = createRequire(import.meta.url);
  const realLoad = Module._load;
  Module._load = function load(request, ...rest) {
    return request === 'vscode' ? vscode : realLoad.call(this, request, ...rest);
  };
  try {
    const path = require.resolve('../../apps/vscode-extension/extension.js');
    delete require.cache[path];
    return require(path);
  } finally {
    Module._load = realLoad;
  }
}

/** An extension context whose SecretStorage is the captured map. */
export function contextFor(captured) {
  return {
    subscriptions: [],
    extensionUri: { toString: () => 'file:///ext' },
    secrets: {
      get: async (k) => captured.secrets.get(k),
      store: async (k, v) => { captured.secrets.set(k, v); },
      delete: async (k) => { captured.secrets.delete(k); },
    },
  };
}
