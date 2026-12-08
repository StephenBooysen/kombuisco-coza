// The KombuisCo webviews in VS Code (K07.6, R4.3): approvals and run detail, drawn with the K01 components (media/kombuisco/,
// copied from public/kombuisco/ by npm run clients:sync). The webview holds no token and calls nothing: the extension reads
// the factory and posts ready data here (apps/kombuisco-client/views.js); a vote is posted back to the extension, which
// sends it to the Factory API and posts the answer.
const vscode = acquireVsCodeApi();
const root = document.getElementById('root');

function el(tag, { text, className, attrs } = {}, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  for (const [k, v] of Object.entries(attrs ?? {})) node.setAttribute(k, v);
  node.append(...children);
  return node;
}
function kr(tag, data, attrs = {}) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) node.setAttribute(k, v === true ? '' : v);
  if (data !== undefined) node.data = data;
  return node;
}

function approvals(msg) {
  const list = el('ul', { className: 'gates', attrs: { role: 'list', 'aria-label': 'Gates waiting for you' } }, ...msg.inbox.map((g) => {
    const b = el('button', { className: `gate${g.id === msg.selected ? ' on' : ''}`, attrs: { type: 'button', ...(g.id === msg.selected ? { 'aria-current': 'true' } : {}) } },
      el('span', { className: 'title', text: g.title }), el('span', { className: 'meta', text: `${g.gateLabel} · ${g.record}` }),
      el('span', { className: g.blocked ? 'state blocked' : 'state', text: g.blocked ? `Blocked: ${g.blocked}` : 'Ready for your vote' }));
    b.addEventListener('click', () => vscode.postMessage({ type: 'select', id: g.id }));
    return el('li', {}, b);
  }));
  const side = el('aside', { className: 'side' }, el('h2', { text: `Waiting for you · ${msg.inbox.length}` }), msg.inbox.length ? list : el('p', { className: 'muted', text: 'Nothing waits for you.' }));
  const main = el('div', { className: 'main' });
  if (msg.gate) {
    const node = kr('kr-approval-gate', msg.gate, { variant: 'full', 'gate-id': msg.gate.id, state: msg.state });
    node._undo = false;
    node.addEventListener('kr-approve', () => vscode.postMessage({ type: 'vote', id: msg.gate.id, vote: 'approve' }));
    node.addEventListener('kr-send-back', (e) => vscode.postMessage({ type: 'vote', id: msg.gate.id, vote: 'send-back', reason: e.detail?.reason }));
    node.addEventListener('kr-delegate', () => vscode.postMessage({ type: 'delegate', id: msg.gate.id }));
    main.append(node);
  } else main.append(el('p', { className: 'muted', text: 'Choose a gate.' }));
  main.append(el('p', { className: 'muted notice', text: msg.notice ?? '', attrs: { role: 'status', id: 'notice' } }));
  root.replaceChildren(el('div', { className: 'split' }, side, main));
}

function run(msg) {
  const steps = el('ol', { className: 'steps' }, ...msg.steps.map((s) => el('li', {}, el('strong', { text: s.name }), el('span', { className: 'muted', text: ` · ${s.status}${s.at ? ` · ${s.at}` : ''}` }))));
  const parts = [kr('kr-run-card', msg.card, { 'run-id': msg.card.id }), el('h2', { text: 'Steps' }), msg.steps.length ? steps : el('p', { className: 'muted', text: 'No step has finished yet.' })];
  if (msg.error) parts.push(el('p', { className: 'error', text: msg.error, attrs: { role: 'alert' } }));
  parts.push(el('h2', { text: 'Log' }), el('pre', { className: 'log', text: msg.log || 'No log yet.' }));
  root.replaceChildren(el('div', { className: 'run' }, ...parts));
}

window.addEventListener('message', (event) => {
  const msg = event.data;
  if (msg?.type === 'approvals') approvals(msg);
  else if (msg?.type === 'run') run(msg);
  else if (msg?.type === 'notice') { const n = document.getElementById('notice'); if (n) n.textContent = msg.text; }
  else if (msg?.type === 'error') root.replaceChildren(el('p', { className: 'error', text: msg.text, attrs: { role: 'alert' } }));
});
vscode.postMessage({ type: 'ready' });
