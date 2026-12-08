// The KombuisCo VS Code extension (K07.6 to K07.8). Thin: every call goes through the clients' shared library
// (media/kombuisco-client/, copied from apps/kombuisco-client/ by npm run clients:sync), which calls the Factory API only (K07.9).
//
//   The `kombuisco:` file system   factory records open and save as markdown, with the revision check (K07.8).
//   The KombuisCo view             in its own activity-bar container (the one-colour mark): Waiting for me, My tasks, My
//                              work, Pull requests to review, Work items, Products, Teammates, Runs and Commons.
//   Commands                   pick up a task, hand it to a coding teammate, take it back, open the technical design,
//                              post to the Commons; open the approvals and a run's detail in a webview (R4.2, R4.3).
//   The status bar item        the one-colour mark and the count of gates waiting for you (K07.7).
//
// Sign-in (K03, R6.2): "KombuisCo: Sign in" signs in with the factory's local accounts and keeps the factory token and its
// refresh token in VS Code's SecretStorage; an expired token is refreshed once, then the person is asked to sign in.
// "KombuisCo: Set factory token" stays for a token from elsewhere. No secret is in settings or in this file.

const vscode = require('vscode');

// The client modules are ES modules; VS Code loads this file as CommonJS, so they are loaded with import() in activate().
let FactoryFiles, FOLDERS, StaleRevision, resolveStale, FactoryTree, WORK_TYPES, FactoryClient, isCodingTeammate, signIn, refreshToken, views;

const SCHEME = 'kombuisco';
const TREE_VIEW = 'kombuisco.tree';
const TOKEN_KEY = 'kombuisco.token';
const REFRESH_KEY = 'kombuisco.refresh';
const STATUS_EVERY_MS = 60_000;
const WORK_ID = /^[A-Z]{2,3}-\d+$/;
const POST_KINDS = ['working-on', 'question', 'advice', 'proposal', 'decision', 'blocker', 'handover'];

async function activate(context) {
  ({ FactoryFiles, FOLDERS } = await import('./media/kombuisco-client/vfs.js'));
  ({ StaleRevision, resolveStale } = await import('./media/kombuisco-client/records.js'));
  ({ FactoryTree, WORK_TYPES } = await import('./media/kombuisco-client/tree.js'));
  ({ FactoryClient, isCodingTeammate, signIn, refreshToken } = await import('./media/kombuisco-client/actions.js'));
  views = await import('./media/kombuisco-client/views.js');
  const emitter = new vscode.EventEmitter();
  let files = null;

  const address = () => vscode.workspace.getConfiguration().get('kombuisco.url');
  function needAddress() {
    const base = address();
    if (!base) throw new Error('Set kombuisco.url in the settings to your factory address.');
    return base;
  }

  /**
   * fetch with the factory token from SecretStorage. A 401 with a refresh token kept is refreshed once (K03: each
   * refresh token works once, so the new one is kept) and the call is made again.
   */
  async function authFetch(url, init = {}) {
    const withToken = (t) => ({ ...init, headers: { ...(init.headers ?? {}), ...(t ? { authorization: `Bearer ${t}` } : {}) } });
    const res = await globalThis.fetch(url, withToken(await context.secrets.get(TOKEN_KEY)));
    if (res.status !== 401) return res;
    const refresh = await context.secrets.get(REFRESH_KEY);
    if (!refresh) return res;
    try {
      const out = await refreshToken(needAddress(), refresh);
      await context.secrets.store(TOKEN_KEY, out.access_token);
      if (out.refresh_token) await context.secrets.store(REFRESH_KEY, out.refresh_token);
      files = null;
      return globalThis.fetch(url, withToken(out.access_token));
    } catch {
      return res;
    }
  }

  /** The file layer for the current settings and token. Rebuilt when either changes. */
  async function filesFor() {
    if (files) return files;
    const base = address();
    if (!base) throw vscode.FileSystemError.Unavailable('Set kombuisco.url in the settings to your factory address.');
    const token = await context.secrets.get(TOKEN_KEY);
    files = new FactoryFiles({ base, token, errors: vscode.FileSystemError });
    return files;
  }

  /** A client for the tree views: the same address and token as the file system, read only. */
  const treeClient = async () => new FactoryTree({ base: needAddress(), fetch: authFetch });
  /** A client for the commands and webviews: writes go through the API with their revision check. */
  const client = async () => new FactoryClient({ base: needAddress(), fetch: authFetch });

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

  // ---------- the tree view (K07.6) ----------
  const treeEmitter = new vscode.EventEmitter();
  const treeProvider = {
    onDidChangeTreeData: treeEmitter.event,
    getTreeItem: (n) => n,
    getChildren: (n) => (n ? n.load() : roots()),
  };

  /** A tree item. `load` makes it a section whose children are read when it is opened. */
  function node(label, { description, tooltip, uri, icon, command, load, contextValue, recordId } = {}) {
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
    if (contextValue) n.contextValue = contextValue;
    if (recordId) n.recordId = recordId;
    return n;
  }

  const message = (text, icon = 'info') => node(text, { icon });
  const recordUri = (folder, id) => vscode.Uri.parse(`${SCHEME}:/${folder}/${encodeURIComponent(id)}.md`);
  const ICON = { epic: 'rocket', feature: 'symbol-method', story: 'bookmark', task: 'checklist', defect: 'bug', idea: 'lightbulb', product: 'package' };
  const GATE = { 'product-package': 'Product package', 'design-package': 'Design package', 'build-package': 'Build package', 'go-live': 'Go-live' };

  /** A product opens from products/, anything else from work-items/. A task carries the task commands. */
  const recordNode = (r) => node(r.title, {
    description: [r.id, r.status].filter(Boolean).join(' · '),
    icon: ICON[r.type] ?? 'file',
    uri: recordUri(r.type === 'product' ? 'products' : 'work-items', r.id),
    contextValue: r.type === 'task' ? 'kombuisco.task' : r.type === 'product' ? 'kombuisco.product' : 'kombuisco.workItem',
    recordId: r.id,
  });
  const gateNode = (g) => node(g.title, {
    description: `${GATE[g.gate] ?? g.gate} · ${g.blockedBy.length ? 'blocked' : 'ready for your vote'}`,
    tooltip: [g.blockedBy.length ? g.blockedBy.join('; ') : 'Ready for your vote', `Waiting ${Math.round(g.waitHours)} h`].join('\n'),
    icon: g.blockedBy.length ? 'error' : 'check',
    command: { command: 'kombuisco.openApprovals', title: 'Open the gate', arguments: [g.id] },
    contextValue: 'kombuisco.gate',
    recordId: g.record,
  });
  const reviewNode = (r) => node(r.pullRequest?.title ?? r.title, {
    description: `${r.id} · pull request ${r.pullRequest?.state ?? ''}`.trim(),
    tooltip: r.pullRequest?.url ?? '',
    icon: 'git-pull-request',
    ...(r.pullRequest?.url ? { command: { command: 'vscode.open', title: 'Open the pull request', arguments: [vscode.Uri.parse(r.pullRequest.url)] } } : { uri: recordUri('work-items', r.id) }),
    contextValue: 'kombuisco.workItem',
    recordId: r.id,
  });
  const runNode = (r) => node(r.title, { description: [r.id, r.status].filter(Boolean).join(' · '), icon: 'pulse', command: { command: 'kombuisco.openRun', title: 'Open the run', arguments: [r.id] }, contextValue: 'kombuisco.run' });
  const teammateNode = (t) => node(t.title, { description: t.status ?? '', icon: 'hubot', uri: recordUri('teammates', t.id) });
  const channelNode = (c) => node(c.title, { icon: 'comment', tooltip: c.id, command: { command: 'kombuisco.openChannel', title: 'Open', arguments: [c.id, c.title] }, contextValue: 'kombuisco.channel', recordId: c.id });

  /** Reads one list; a failure is one line in the view, so the other sections still show. */
  async function listOf(fetchRows, empty) {
    try {
      const rows = await fetchRows(await treeClient());
      return rows.length ? rows : [message(empty)];
    } catch (err) {
      return [message(`Could not read KombuisCo: ${err.message}`, 'warning')];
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
      if (!address()) return [message('Set kombuisco.url in the settings to your factory address.', 'warning')];
      if (err.status === 401) {
        return [
          node('Sign in to KombuisCo', { icon: 'account', command: { command: 'kombuisco.signIn', title: 'Sign in' } }),
          node('Or set a factory token', { icon: 'key', command: { command: 'kombuisco.setToken', title: 'Set factory token' } }),
        ];
      }
      // A network failure (fetch failed, a TLS error) means the address does not answer as KombuisCo: say which address and what to check.
      return [message(`KombuisCo did not answer at ${address()}. Check kombuisco.url: it must use the scheme KombuisCo serves (http for a local KombuisCo). ${err.cause?.code ?? err.message}`, 'warning')];
    }
    return [
      node('Waiting for me', { icon: 'bell', load: () => listOf(async (c) => (await c.waitingForMe()).map(gateNode), 'Nothing waits for you.') }),
      node('My tasks', { icon: 'checklist', load: () => listOf(async (c) => (await c.myTasks()).map(recordNode), 'No task is assigned to you.') }),
      node('My work', { icon: 'person', load: () => listOf(async (c) => (await c.myWork(me.id)).map(recordNode), 'Nothing is assigned to you.') }),
      node('Pull requests to review', { icon: 'git-pull-request', load: () => listOf(async (c) => (await c.reviews()).map(reviewNode), 'No pull request waits for your review.') }),
      node('Work items', { icon: 'list-tree', load: () => workTypes() }),
      node('Products', { icon: 'package', load: () => listOf(async (c) => (await c.products()).map(recordNode), 'No products.') }),
      node('Teammates', { icon: 'hubot', load: () => listOf(async (c) => (await c.teammates()).map(teammateNode), 'No teammates.') }),
      node('Runs', { icon: 'pulse', load: () => listOf(async (c) => (await c.runs()).map(runNode), 'No runs yet.') }),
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

  // ---------- the commands (R4.2) ----------

  /** The work item a command is for: the tree item's, or one the person names. */
  async function workItemId(arg, prompt) {
    const fromNode = typeof arg === 'string' ? arg : arg?.recordId;
    if (fromNode && WORK_ID.test(fromNode)) return fromNode;
    const id = (await vscode.window.showInputBox({ prompt, placeHolder: 'TK-119' }))?.trim().toUpperCase();
    if (!id) return null;
    if (!WORK_ID.test(id)) { vscode.window.showErrorMessage(`${id} is not a work item id.`); return null; }
    return id;
  }

  /** Runs a command's call; a refusal from the factory is shown in its own words. */
  async function attempt(work, done) {
    try {
      const out = await work();
      if (done) vscode.window.showInformationMessage(typeof done === 'function' ? done(out) : done);
      treeEmitter.fire();
      updateStatus();
      return out;
    } catch (err) {
      vscode.window.showErrorMessage(`KombuisCo: ${err.message}`);
      return null;
    }
  }

  async function pickUp(arg) {
    const id = await workItemId(arg, 'The task to pick up');
    if (id) await attempt(async () => (await client()).pickUp(id), `${id} is yours, in progress.`);
  }

  async function handToTeammate(arg) {
    const id = await workItemId(arg, 'The task to hand to a coding teammate');
    if (!id) return;
    const c = await client();
    let coding;
    try {
      coding = (await c.teammates()).filter(isCodingTeammate);
    } catch (err) {
      vscode.window.showErrorMessage(`KombuisCo: ${err.message}`);
      return;
    }
    if (!coding.length) { vscode.window.showWarningMessage('No coding teammate is active. Hire one in KombuisCo first.'); return; }
    const pick = await vscode.window.showQuickPick(coding.map((t) => ({ label: t.name ?? t.id, description: t.job_title ?? '', detail: t.model ? `Model: ${t.model}` : undefined, id: t.id })), { placeHolder: `Hand ${id} to` });
    if (!pick) return;
    await attempt(() => c.handToTeammate(id, pick.id), `${id} handed to ${pick.label}. It proposes; you decide what is merged.`);
  }

  async function takeBack(arg) {
    const id = await workItemId(arg, 'The task to take back');
    if (id) await attempt(async () => (await client()).takeBack(id), `${id} is back with you.`);
  }

  async function openDesign(arg) {
    const id = await workItemId(arg, 'The work item whose technical design to open');
    if (!id) return;
    // attempt() answers null when the factory refused (and has said so); a found nothing is { design: null }.
    const found = await attempt(async () => {
      const c = await client();
      const { record } = await c.record('work-items', id);
      return { design: await c.technicalDesign(record) };
    });
    if (!found) return;
    if (!found.design) { vscode.window.showInformationMessage(`${id} has no technical design yet.`); return; }
    await vscode.window.showTextDocument(recordUri('artifacts', found.design.id));
  }

  async function postToCommons(arg) {
    const c = await client();
    let channel = arg?.contextValue === 'kombuisco.channel' ? arg.recordId : null;
    let record = null;
    if (!channel && arg?.recordId && WORK_ID.test(arg.recordId)) {
      try { record = (await c.record('work-items', arg.recordId)).record; } catch (err) { vscode.window.showErrorMessage(`KombuisCo: ${err.message}`); return; }
    }
    if (!channel && !record) {
      let channels;
      try { channels = await c.channels(); } catch (err) { vscode.window.showErrorMessage(`KombuisCo: ${err.message}`); return; }
      const pick = await vscode.window.showQuickPick(channels.map((ch) => ({ label: ch.title ?? ch.id, description: ch.id, id: ch.id })), { placeHolder: 'Post to which channel?' });
      if (!pick) return;
      channel = pick.id;
    }
    const kind = await vscode.window.showQuickPick(POST_KINDS.map((k) => ({ label: k })), { placeHolder: 'What kind of post?' });
    if (!kind) return;
    const body = await vscode.window.showInputBox({ prompt: `Your ${kind.label} post${record ? ` on ${record.id}` : ''}`, placeHolder: 'Name people or teammates with @id to notify them' });
    if (!body?.trim()) return;
    const mentions = [...body.matchAll(/@([a-z0-9][a-z0-9-]*)/g)].map((m) => m[1]);
    await attempt(() => c.post({ channel, record, kind: kind.label, body: body.trim(), mentions }), 'Posted to the Commons.');
  }

  // ---------- the webviews (R4.3): approvals and run detail ----------

  function webviewHtml(webview, title) {
    const media = (...p) => webview.asWebviewUri(vscode.Uri.joinPath(context.extensionUri, 'media', ...p));
    const nonce = [...Array(24)].map(() => Math.floor(Math.random() * 36).toString(36)).join('');
    const csp = [
      "default-src 'none'",
      `style-src ${webview.cspSource} 'unsafe-inline'`,
      `font-src ${webview.cspSource}`,
      `img-src ${webview.cspSource} data:`,
      `script-src 'nonce-${nonce}' ${webview.cspSource}`,
    ].join('; ');
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>
<link rel="stylesheet" href="${media('kombuisco', 'tokens.css')}"><link rel="stylesheet" href="${media('webview.css')}">
<script type="module" nonce="${nonce}" src="${media('kombuisco', 'components', 'index.js')}"></script>
<script type="module" nonce="${nonce}" src="${media('webview.js')}"></script></head>
<body><main id="root"><p>Loading…</p></main></body></html>`;
  }

  let approvalsPanel = null;
  async function openApprovals(gateId) {
    if (approvalsPanel) {
      approvalsPanel.reveal();
    } else {
      approvalsPanel = vscode.window.createWebviewPanel('kombuisco.approvals', 'KombuisCo: Approvals', vscode.ViewColumn.Active, { enableScripts: true, localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'media')] });
      approvalsPanel.iconPath = vscode.Uri.joinPath(context.extensionUri, 'media', 'kombuisco', 'brand', 'kombuisco-mark-mono.svg');
      approvalsPanel.webview.html = webviewHtml(approvalsPanel.webview, 'KombuisCo: Approvals');
      approvalsPanel.onDidDispose(() => { approvalsPanel = null; });
      approvalsPanel.webview.onDidReceiveMessage((msg) => approvalsMessage(msg));
    }
    approvalsPanel.selected = typeof gateId === 'string' ? gateId : approvalsPanel.selected;
    await renderApprovals();
  }

  async function renderApprovals(notice = '') {
    const panel = approvalsPanel;
    if (!panel) return;
    try {
      const c = await client();
      const me = await c.me();
      const inbox = (await c.inbox()).items ?? [];
      const selected = panel.selected ?? inbox[0]?.id ?? null;
      panel.selected = selected;
      let gate = null;
      if (selected) gate = (await c.record('approvals', selected)).record;
      panel.webview.postMessage({
        type: 'approvals', selected, notice,
        inbox: inbox.map((g) => ({ id: g.id, title: g.title, record: g.record, gateLabel: views.GATE_LABEL[g.gate] ?? g.gate, blocked: (g.blocked_by ?? [])[0] ?? '' })),
        gate: gate ? views.gateView(gate, { me: me.id }) : null,
        state: gate ? views.gateState(gate) : null,
      });
    } catch (err) {
      panel.webview.postMessage({ type: 'error', text: `Could not read KombuisCo: ${err.message}` });
    }
  }

  async function approvalsMessage(msg) {
    if (msg?.type === 'ready') return renderApprovals();
    if (msg?.type === 'select') { approvalsPanel.selected = msg.id; return renderApprovals(); }
    if (msg?.type === 'delegate') return approvalsPanel?.webview.postMessage({ type: 'notice', text: 'Set a delegate in KombuisCo\'s approvals settings: it votes for you between two dates.' });
    if (msg?.type === 'vote') {
      try {
        const saved = await (await client()).vote(msg.id, msg.vote, msg.reason);
        const text = saved.status === 'approved' ? `${msg.id} approved.` : saved.status === 'sent-back' ? `${msg.id} sent back. The reason is on the record's thread.` : 'Your vote is in. It waits for the other approvers.';
        treeEmitter.fire();
        updateStatus();
        return renderApprovals(text);
      } catch (err) {
        return renderApprovals(`Not saved: ${err.message}`);
      }
    }
    return undefined;
  }

  async function openRun(runId) {
    const id = typeof runId === 'string' ? runId : (await vscode.window.showInputBox({ prompt: 'Run id', placeHolder: 'RUN-0001' }))?.trim();
    if (!id) return;
    const panel = vscode.window.createWebviewPanel('kombuisco.run', `KombuisCo: ${id}`, vscode.ViewColumn.Active, { enableScripts: true, localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'media')] });
    panel.webview.html = webviewHtml(panel.webview, `KombuisCo: ${id}`);
    panel.webview.onDidReceiveMessage(async (msg) => {
      if (msg?.type !== 'ready') return;
      try {
        const c = await client();
        const { record: run } = await c.record('runs', id);
        const teammates = Object.fromEntries((await c.teammates()).map((t) => [t.id, t]));
        panel.webview.postMessage({
          type: 'run', card: views.runView(run, { teammates }),
          steps: (run.steps ?? []).map((s) => ({ name: s.name, status: s.status ?? 'done', at: s.at ? String(s.at).slice(0, 19).replace('T', ' ') : '' })),
          log: run.body ?? '', error: run.error ?? '',
        });
      } catch (err) {
        panel.webview.postMessage({ type: 'error', text: `Could not read ${id}: ${err.message}` });
      }
    });
  }

  // ---------- the status bar item (K07.7): the mark and what waits for the person ----------

  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 50);
  status.name = 'KombuisCo';
  status.command = 'kombuisco.openApprovals';
  async function updateStatus() {
    if (!address()) { status.hide(); return; }
    try {
      const waiting = await (await treeClient()).waitingForMe();
      status.text = waiting.length ? `$(kombuisco-mark) ${waiting.length}` : '$(kombuisco-mark)';
      status.tooltip = waiting.length ? `KombuisCo: ${waiting.length} gate${waiting.length === 1 ? '' : 's'} wait${waiting.length === 1 ? 's' : ''} for you` : 'KombuisCo: nothing waits for you';
      status.command = 'kombuisco.openApprovals';
    } catch (err) {
      status.text = '$(kombuisco-mark)';
      status.tooltip = err.status === 401 ? 'KombuisCo: sign in' : `KombuisCo did not answer at ${address()}`;
      status.command = err.status === 401 ? 'kombuisco.signIn' : 'kombuisco.refresh';
    }
    status.show();
  }
  const timer = setInterval(updateStatus, STATUS_EVERY_MS);
  timer.unref?.();

  // ---------- sign-in (K03) ----------

  async function doSignIn() {
    let base;
    try { base = needAddress(); } catch (err) { vscode.window.showErrorMessage(err.message); return; }
    const email = await vscode.window.showInputBox({ prompt: 'Your KombuisCo email address', ignoreFocusOut: true });
    if (!email) return;
    const password = await vscode.window.showInputBox({ prompt: 'Your KombuisCo password (sent to KombuisCo only, never kept)', password: true, ignoreFocusOut: true });
    if (!password) return;
    try {
      const out = await signIn(base, { email: email.trim(), password });
      await context.secrets.store(TOKEN_KEY, out.access_token);
      if (out.refresh_token) await context.secrets.store(REFRESH_KEY, out.refresh_token);
      files = null;
      treeEmitter.fire();
      updateStatus();
      vscode.window.showInformationMessage(`Signed in to KombuisCo${out.person?.name ? ` as ${out.person.name}` : ''}.`);
    } catch (err) {
      vscode.window.showErrorMessage(`KombuisCo sign-in: ${err.message}`);
    }
  }

  const refresh = () => { files = null; treeEmitter.fire(); updateStatus(); };

  context.subscriptions.push(
    vscode.workspace.registerFileSystemProvider(SCHEME, provider, { isCaseSensitive: true }),
    vscode.window.registerTreeDataProvider(TREE_VIEW, treeProvider),
    status,
    new vscode.Disposable(() => clearInterval(timer)),
    vscode.commands.registerCommand('kombuisco.refresh', refresh),
    vscode.commands.registerCommand('kombuisco.openChannel', (channelId, title) => openChannel(channelId, title)),
    vscode.commands.registerCommand('kombuisco.pickUp', pickUp),
    vscode.commands.registerCommand('kombuisco.handToTeammate', handToTeammate),
    vscode.commands.registerCommand('kombuisco.takeBack', takeBack),
    vscode.commands.registerCommand('kombuisco.openDesign', openDesign),
    vscode.commands.registerCommand('kombuisco.postToCommons', postToCommons),
    vscode.commands.registerCommand('kombuisco.openApprovals', openApprovals),
    vscode.commands.registerCommand('kombuisco.openRun', openRun),
    vscode.commands.registerCommand('kombuisco.openRecord', (arg) => {
      if (arg?.recordId) return vscode.window.showTextDocument(recordUri(WORK_ID.test(arg.recordId) ? 'work-items' : 'products', arg.recordId));
      return undefined;
    }),
    vscode.commands.registerCommand('kombuisco.signIn', doSignIn),
    vscode.commands.registerCommand('kombuisco.open', async () => {
      const id = await vscode.window.showInputBox({ prompt: 'Record id, for example EP-031, ST-309 or delivery' });
      if (!id) return;
      // Work items are two or three capitals and a number (ST-309, EP-031); a product is a slug (delivery).
      const folder = WORK_ID.test(id.trim()) ? 'work-items' : 'products';
      await vscode.window.showTextDocument(vscode.Uri.parse(`${SCHEME}:/${folder}/${encodeURIComponent(id)}.md`));
    }),
    vscode.commands.registerCommand('kombuisco.setToken', async () => {
      const token = await vscode.window.showInputBox({ prompt: 'Factory token (kept in SecretStorage)', password: true });
      if (!token) return;
      await context.secrets.store(TOKEN_KEY, token);
      await context.secrets.delete?.(REFRESH_KEY);
      refresh();
      vscode.window.showInformationMessage('KombuisCo token saved.');
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('kombuisco.url')) refresh();
    }),
  );
  updateStatus();
}

function deactivate() {}

module.exports = { activate, deactivate };
