// The Kraal VS Code extension (K07.6, K07.8): the `kraal:` file system, so factory records open and save as markdown in
// the editor. Thin: every call goes through apps/kraal-client/vfs.js, which calls the Factory API only (K07.9).
//
// Settings: `kraal.url` (the factory's address). The factory token is kept in VS Code's SecretStorage, set with the
// command "Kraal: Set factory token". No secret is in settings or in this file.
//
// Not yet built: the tree views, commands for tasks and teammates, the webviews, the status bar item (K07.6, K07.7),
// and sign-in through the browser (K03). This slice is the file system only.

const vscode = require('vscode');

// The client modules are ES modules (the root package is "type": "module"); VS Code loads this file as CommonJS,
// so they are loaded with import() in activate().
let FactoryFiles, FOLDERS, StaleRevision, resolveStale;

const SCHEME = 'kraal';
const TOKEN_KEY = 'kraal.token';

async function activate(context) {
  ({ FactoryFiles, FOLDERS } = await import('../kraal-client/vfs.js'));
  ({ StaleRevision, resolveStale } = await import('../kraal-client/records.js'));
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

  context.subscriptions.push(
    vscode.workspace.registerFileSystemProvider(SCHEME, provider, { isCaseSensitive: true }),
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
      vscode.window.showInformationMessage('Kraal token saved.');
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('kraal.url')) files = null;
    }),
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
