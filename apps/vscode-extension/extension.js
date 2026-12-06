// The Kraal VS Code extension (K07.6, K07.8): the `kraal:` file system, so factory records open and save as markdown in
// the editor. Thin: every call goes through apps/kraal-client/vfs.js, which calls the Factory API only (K07.9).
//
// Settings: `kraal.url` (the factory's address). The factory token is kept in VS Code's SecretStorage, set with the
// command "Kraal: Set factory token". No secret is in settings or in this file.
//
// The tree views (K07.6): one Kraal view in the Explorer, read only. A record opens through the `kraal:` file system;
// a Commons channel opens its posts as an untitled document that is never saved to the factory.
//
// Not yet built: commands for tasks and teammates, the webviews, the status bar item (K07.6, K07.7), the pull requests
// waiting (no route in the Factory API yet), and sign-in through the browser (K03).

const vscode = require('vscode');

// The client modules are ES modules (the root package is "type": "module"); VS Code loads this file as CommonJS,
// so they are loaded with import() in activate().
let FactoryFiles, FOLDERS, StaleRevision, resolveStale, FactoryTree, WORK_TYPES;

const SCHEME = 'kraal';
const TREE_VIEW = 'kraal.tree';
const TOKEN_KEY = 'kraal.token';

async function activate(context) {
  ({ FactoryFiles, FOLDERS } = await import('../kraal-client/vfs.js'));
  ({ StaleRevision, resolveStale } = await import('../kraal-client/records.js'));
  ({ FactoryTree, WORK_TYPES } = await import('../kraal-client/tree.js'));
  const emitter = new vscode.EventEmitter();
  let files = null;

  /** The file layer for the current settings and token. Rebuilt when either changes. */
  async function filesFor() {
    if (files) return files;
    const base = vscode.workspace.getConfiguration().get('kraal.url');
    if (!base) throw vscode.FileSystemError.Unavailable('Set kraal.url in the settings to your factory address.');
    const token = await context.secrets.get(TOKEN_KEY);
    files = new FactoryFiles({ base, token, errors: vscode.FileSystemError });
    return files;
  }

  /** A client for the tree views: the same address and token as the file system, read only. */
  async function treeClient() {
    const base = vscode.workspace.getConfiguration().get('kraal.url');
    if (!base) throw new Error('Set kraal.url in the settings to your factory address.');
    const token = await context.secrets.get(TOKEN_KEY);
    return new FactoryTree({ base, token });
  }

  const provider = {
    onDidChangeFile: emitter.event,
    watch() {
      return new vscode.Disposable(() => {});
    },
    async stat(uri) {
      return (await filesFor()).stat(uri.path);
    },
    async readDirectory(uri) {
      return (await filesFor()).readDirectory(uri.path);
    },
    async readFile(uri) {
      return (await filesFor()).readFile(uri.path);
    },
    async writeFile(uri, content, options) {
      const f = await filesFor();
      try {
        await f.writeFile(uri.path, content, options);
        emitter.fire([{ type: vscode.FileChangeType.Changed, uri }]);
      } catch (err) {
        if (!(err instanceof StaleRevision)) throw err;
        await staleChoice(uri, err);
      }
    },
    createDirectory() {
      throw vscode.FileSystemError.NoPermissions('Folders are the factory\'s own; there is nothing to create here.');
    },
    delete() {
      throw vscode.FileSystemError.NoPermissions('Records are not deleted from the editor.');
    },
    rename() {
      throw vscode.FileSystemError.NoPermissions('Records are not moved from the editor.');
    },
  };

  /**
   * A stale save (brief §7): Compare, Take theirs, or Reapply mine. The person chooses; nothing is overwritten silently.
   * Only Reapply mine saves. For the other two the save is refused (the throw), so VS Code keeps the file unsaved.
   */
  async function staleChoice(uri, stale) {
    const choice = await vscode.window.showWarningMessage(
      'This record changed in the factory since you opened it.',
      { modal: true },
      'Compare', 'Take theirs', 'Reapply mine',
    );
    if (choice === 'Reapply mine') {
      const f = await filesFor();
      const [, folder, file] = uri.path.split('/');
      const id = decodeURIComponent(file.replace(/\.md$/, ''));
      await resolveStale.reapplyMine(f.base, FOLDERS[folder].type, id, stale, f.options);
      emitter.fire([{ type: vscode.FileChangeType.Changed, uri }]);
      return;
    }
    if (choice === 'Compare') {
      const mine = await vscode.workspace.openTextDocument({ content: resolveStale.compare(stale).mine, language: 'markdown' });
      const theirs = await vscode.workspace.openTextDocument({ content: resolveStale.compare(stale).theirs, language: 'markdown' });
      await vscode.commands.executeCommand('vscode.diff', theirs.uri, mine.uri, 'Factory (now) ↔ Mine');
      throw vscode.FileSystemError.Unavailable('Not saved: compare the two versions, then save again.');
    }
    if (choice === 'Take theirs') {
      // The editor keeps the file unsaved; revert it to the factory's version, which is now the same text.
      await vscode.commands.executeCommand('workbench.action.files.revert');
      throw vscode.FileSystemError.Unavailable('Not saved: reverted to the factory\'s version.');
    }
    throw vscode.FileSystemError.Unavailable('Not saved: the record changed in the factory.');
  }

  // ---------- the tree views (K07.6) ----------
  const treeEmitter = new vscode.EventEmitter();
  const treeProvider = {
    onDidChangeTreeData: treeEmitter.event,
    getTreeItem: (n) => n,
    getChildren: (n) => (n ? n.load() : roots()),
  };

  /** A tree item. `load` makes it a section whose children are read when it is opened. */
  function node(label, { description, tooltip, uri, icon, command, load } = {}) {
    const n = new vscode.TreeItem(label, load ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None);
    if (description) n.description = description;
    if (tooltip) n.tooltip = tooltip;
    if (icon) n.iconPath = new vscode.ThemeIcon(icon);
    if (uri) {
      n.resourceUri = uri;
      n.command = { command: 'vscode.open', title: 'Open', arguments: [uri] };
    }
    if (command) n.command = command;
    if (load) n.load = load;
    return n;
  }

  const message = (text, icon = 'info') => node(text, { icon });
  const recordUri = (folder, id) => vscode.Uri.parse(`${SCHEME}:/${folder}/${encodeURIComponent(id)}.md`);
  const ICON = { epic: 'rocket', feature: 'symbol-method', story: 'bookmark', task: 'checklist', defect: 'bug', idea: 'lightbulb', product: 'package' };
  const GATE = { 'product-package': 'Product package', 'design-package': 'Design package', 'build-package': 'Build package', 'go-live': 'Go-live' };

  /** A product opens from products/, anything else from work-items/. */
  const recordNode = (r) => node(r.title, {
    description: [r.id, r.status].filter(Boolean).join(' · '),
    icon: ICON[r.type] ?? 'file',
    uri: recordUri(r.type === 'product' ? 'products' : 'work-items', r.id),
  });
  const gateNode = (g) => node(g.title, {
    description: `${GATE[g.gate] ?? g.gate} · ${g.blockedBy.length ? 'blocked' : 'ready for your vote'}`,
    tooltip: [g.blockedBy.length ? g.blockedBy.join('; ') : 'Ready for your vote', `Waiting ${Math.round(g.waitHours)} h`].join('\n'),
    icon: g.blockedBy.length ? 'error' : 'check',
    uri: recordUri(/^[A-Z]{2,3}-\d+$/.test(g.record) ? 'work-items' : 'products', g.record),
  });
  const teammateNode = (t) => node(t.title, { description: t.status ?? '', icon: 'hubot', uri: recordUri('teammates', t.id) });
  const channelNode = (c) => node(c.title, { icon: 'comment', tooltip: c.id, command: { command: 'kraal.openChannel', title: 'Open', arguments: [c.id, c.title] } });

  /** Reads one list; a failure is one line in the view, so the other sections still show. */
  async function listOf(fetchRows, empty) {
    try {
      const rows = await fetchRows(await treeClient());
      return rows.length ? rows : [message(empty)];
    } catch (err) {
      return [message(`Could not read Kraal: ${err.message}`, 'warning')];
    }
  }

  const PLURAL = { epic: 'Epics', feature: 'Features', story: 'Stories', task: 'Tasks', defect: 'Defects', idea: 'Ideas' };

  async function workTypes() {
    return WORK_TYPES.map((type) => node(PLURAL[type], {
      icon: ICON[type],
      load: () => listOf(async (c) => (await c.workItems(type)).map(recordNode), `No ${PLURAL[type].toLowerCase()}.`),
    }));
  }

  /** The top level: what waits for the person, their work, then the lists. Without a sign-in it says so once. */
  async function roots() {
    let me;
    try {
      me = await (await treeClient()).me();
    } catch (err) {
      if (err.status === 401) return [node('Sign in: set the factory token', { icon: 'key', command: { command: 'kraal.setToken', title: 'Set factory token' } })];
      // A network failure (fetch failed, a TLS error) means the address does not answer as Kraal: say which address and what to check.
      const address = vscode.workspace.getConfiguration().get('kraal.url');
      if (!address) return [message('Set kraal.url in the settings to your factory address.', 'warning')];
      return [message(`Kraal did not answer at ${address}. Check kraal.url: it must use the scheme Kraal serves (http for a local Kraal). ${err.cause?.code ?? err.message}`, 'warning')];
    }
    return [
      node('Waiting for me', { icon: 'bell', load: () => listOf(async (c) => (await c.waitingForMe()).map(gateNode), 'Nothing waits for you.') }),
      node('My work', { icon: 'person', load: () => listOf(async (c) => (await c.myWork(me.id)).map(recordNode), 'Nothing is assigned to you.') }),
      node('Work items', { icon: 'list-tree', load: () => workTypes() }),
      node('Products', { icon: 'package', load: () => listOf(async (c) => (await c.products()).map(recordNode), 'No products.') }),
      node('Teammates', { icon: 'hubot', load: () => listOf(async (c) => (await c.teammates()).map(teammateNode), 'No teammates.') }),
      node('Commons', { icon: 'comment-discussion', load: () => listOf(async (c) => (await c.channels()).map(channelNode), 'No channels you can see.') }),
    ];
  }

  /** A Commons channel's posts, as a read-only untitled document. Nothing is written to the factory. */
  async function openChannel(channelId, title) {
    try {
      const posts = await (await treeClient()).posts(channelId);
      const body = posts.map((p) => `### ${p.kind ?? 'post'} · ${p.author ?? 'unknown'}${p.at ? ` · ${p.at}` : ''}\n\n${p.body}`).join('\n\n');
      const doc = await vscode.workspace.openTextDocument({
        language: 'markdown',
        content: `# ${title ?? channelId}\n\nRead only: this copy is not saved to the factory.\n\n${body || '_No posts yet._'}\n`,
      });
      await vscode.window.showTextDocument(doc, { preview: true });
    } catch (err) {
      vscode.window.showErrorMessage(`Could not open the channel: ${err.message}`);
    }
  }

  context.subscriptions.push(
    vscode.workspace.registerFileSystemProvider(SCHEME, provider, { isCaseSensitive: true }),
    vscode.window.registerTreeDataProvider(TREE_VIEW, treeProvider),
    vscode.commands.registerCommand('kraal.refresh', () => treeEmitter.fire()),
    vscode.commands.registerCommand('kraal.openChannel', (channelId, title) => openChannel(channelId, title)),
    vscode.commands.registerCommand('kraal.open', async () => {
      const id = await vscode.window.showInputBox({ prompt: 'Record id, for example PRD-031 or ST-309' });
      if (!id) return;
      // Work items are two or three capitals and a number (ST-309, EP-031); a product is a slug (delivery).
      const folder = /^[A-Z]{2,3}-\d+$/.test(id.trim()) ? 'work-items' : 'products';
      await vscode.window.showTextDocument(vscode.Uri.parse(`${SCHEME}:/${folder}/${encodeURIComponent(id)}.md`));
    }),
    vscode.commands.registerCommand('kraal.setToken', async () => {
      const token = await vscode.window.showInputBox({ prompt: 'Factory token (kept in SecretStorage)', password: true });
      if (!token) return;
      await context.secrets.store(TOKEN_KEY, token);
      files = null;
      treeEmitter.fire();
      vscode.window.showInformationMessage('Kraal token saved.');
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('kraal.url')) { files = null; treeEmitter.fire(); }
    }),
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
