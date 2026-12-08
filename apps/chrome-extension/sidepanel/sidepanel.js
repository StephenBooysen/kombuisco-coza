// The side panel (K07.1, K07.2, K07.5): is KombuisCo there, who you are, what waits for you (with the compact approval gate),
// and the factory record linked to the page you have open, with its gate, approvals, Commons thread and teammate
// activity. From the page only its key goes to KombuisCo, to find the linked record. Every element is built with text or
// with the K01 components (page content never goes through innerHTML).
import { checkKombuisCo, kombuiscoUrl, waitingForMe, whoAmI, gateLabel, factory, openPage, RECORD_EVENTS } from '../shared.js';
import { gateView, gateState, recordView, postView, runView } from '../kombuisco-client/views.js';
import { humanAvatar } from '../kombuisco/lib/avatars.js';

const $ = (id) => document.getElementById(id);
let me = null;
let selectedGate = null;
let pinned = null; // a record chosen from search, shown in place of the page's

function el(tag, { text, className, href, attrs } = {}, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  if (href) { node.href = href; node.target = '_blank'; node.rel = 'noopener'; }
  for (const [k, v] of Object.entries(attrs ?? {})) node.setAttribute(k, v);
  node.append(...children);
  return node;
}

/** A K01 element with its data. */
function kr(tag, data, attrs = {}) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) node.setAttribute(k, v === true ? '' : v);
  node.data = data;
  return node;
}

const hours = (h) => (h < 1 ? 'under an hour' : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} days`);
const problemText = (err) => err?.message || 'KombuisCo refused it.';

async function showStatus() {
  const status = $('status');
  const result = await checkKombuisCo();
  status.className = `pill ${result.ok ? 'pill-ok' : 'pill-danger'}`;
  status.textContent = result.ok ? 'Connected to KombuisCo' : result.reason || 'Not connected';
  status.title = result.url;
  $('open-kombuisco').href = result.url;
  return result.ok;
}

/** Who you are: the KombuisCo session you already have in this browser. If there is none, the link opens KombuisCo's sign-in. */
async function showWho() {
  const who = $('who');
  const avatar = $('avatar');
  const url = await kombuiscoUrl();
  const res = await whoAmI();
  me = res.person ?? null;
  if (me) {
    const roles = me.roles.map((r) => (typeof r === 'string' ? r : r.name)).filter(Boolean).join(', ');
    who.replaceChildren(el('span', { text: 'Signed in as ' }), el('strong', { text: me.name || me.id }),
      el('span', { className: 'muted-inline', text: roles ? ` · ${roles}` : '' }));
    // humanAvatar escapes the name it is given.
    avatar.innerHTML = humanAvatar({ name: me.name || me.id, size: 26 });
    avatar.title = me.name || me.id;
    avatar.hidden = false;
    return true;
  }
  avatar.hidden = true;
  if (res.reason) {
    who.replaceChildren(el('span', { className: 'muted-inline', text: res.reason }));
    return false;
  }
  who.replaceChildren(el('a', { text: 'Sign in to KombuisCo', href: `${url}/login` }), el('span', { className: 'muted-inline', text: ' (in a tab, with your Microsoft or Google account)' }));
  return false;
}

/** What waits for you: the gates in your inbox, oldest first. Choosing one opens its compact gate. */
async function showForYou(signedIn) {
  const box = $('for-you');
  const needs = $('needs');
  const say = (text) => { needs.hidden = true; box.replaceChildren(el('p', { className: 'muted', text })); $('gate-detail').replaceChildren(); };
  if (!signedIn) return say('Sign in to see what waits for you.');
  const inbox = await waitingForMe({ limit: 5 });
  if (inbox.signedIn === false) return say('Sign in to see what waits for you.');
  if (inbox.reason) return say(inbox.reason);
  needs.hidden = false;
  needs.textContent = `${inbox.total} need${inbox.total === 1 ? 's' : ''} you`;
  needs.className = `pill ${inbox.total ? 'pill-warning' : 'pill-muted'}`;
  if (!inbox.items.length) {
    box.replaceChildren(el('p', { className: 'muted', text: 'Nothing waits for you.' }));
    if (!selectedGate) $('gate-detail').replaceChildren();
    return;
  }
  const cards = inbox.items.map((g) => {
    const state = g.blockedBy.length ? `Blocked: ${g.blockedBy[0]}` : g.state === 'approved' ? 'Approved' : 'Ready for your vote';
    const button = el('button', { className: 'gate__open', attrs: { type: 'button', 'aria-expanded': String(selectedGate === g.id), 'aria-controls': 'gate-detail' } },
      el('span', { className: 'gate__title', text: g.title }),
      el('span', { className: 'gate__meta', text: `${gateLabel(g.gate)} · waiting ${hours(g.waitHours)}${g.overTarget ? ' · past its target' : ''}` }),
      el('span', { className: g.blockedBy.length ? 'gate__state gate__state-blocked' : 'gate__state', text: state }));
    button.addEventListener('click', () => { selectedGate = selectedGate === g.id ? null : g.id; refreshForYou(); });
    return el('li', { className: `gate${g.overTarget ? ' gate-late' : ''}`, attrs: { 'data-gate': g.id } }, button);
  });
  box.replaceChildren(el('ul', { className: 'gates', attrs: { role: 'list', 'aria-label': 'Gates waiting for you' } }, ...cards));
  await showGate(selectedGate);
}

/**
 * One gate, compact (SidePanelGate): Approve and Send back. The element decides nothing; the vote is a POST with the
 * gate's revision, and the server's answer sets the state shown.
 */
async function showGate(id, into = $('gate-detail')) {
  if (!id) { into.replaceChildren(); return; }
  const client = await factory();
  let gate;
  try {
    gate = (await client.record('approvals', id)).record;
  } catch (err) {
    into.replaceChildren(el('p', { className: 'muted', text: `Could not read ${id}: ${problemText(err)}` }));
    return;
  }
  const node = kr('kr-approval-gate', gateView(gate, { me: me?.id }), { variant: 'compact', 'gate-id': gate.id, state: gateState(gate) });
  node._undo = false; // a vote is not undone from here: the factory keeps it
  const note = el('p', { className: 'muted note', attrs: { role: 'status' } });
  const vote = async (kind, reason) => {
    note.textContent = kind === 'approve' ? 'Approving…' : 'Sending back…';
    try {
      const saved = await client.vote(gate.id, kind, reason);
      node.data = gateView(saved, { me: me?.id });
      node.setAttribute('state', gateState(saved));
      note.textContent = saved.status === 'approved' ? 'Approved.' : saved.status === 'sent-back' ? 'Sent back. The reason is on the record\'s thread.' : 'Your vote is in. It waits for the other approvers.';
      chrome.runtime.sendMessage({ type: 'kombuisco:check' }).catch(() => {});
    } catch (err) {
      note.textContent = `Not saved: ${problemText(err)}`;
      node.setAttribute('state', gateState(gate));
    }
  };
  node.addEventListener('kr-approve', () => vote('approve'));
  node.addEventListener('kr-send-back', (e) => vote('send-back', e.detail?.reason));
  const full = el('a', { text: 'Open the full gate', href: chrome.runtime.getURL(`pages/app.html#approvals/${encodeURIComponent(gate.id)}`) });
  into.replaceChildren(node, note, el('p', { className: 'muted' }, full));
}

async function refreshForYou() {
  const ok = $('status').classList.contains('pill-ok');
  await showForYou(ok && Boolean(me));
}

/** Asks the content script on the active tab; a page it does not run on answers nothing. */
async function pageContext() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab?.id) return null;
  try {
    return await chrome.tabs.sendMessage(tab.id, { type: 'kombuisco:context' });
  } catch {
    return null;
  }
}

/**
 * The record linked to the page (R2.1): its card, its gates, its thread and its teammates' runs. With none linked it
 * says so and offers to link one (R2.2).
 */
async function showPage() {
  const page = $('page');
  if (pinned) return showRecord(page, pinned, { from: 'search' });
  const ctx = await pageContext();
  if (!ctx) {
    page.replaceChildren(el('p', { className: 'muted', text: 'Open a Jira issue, a Bitbucket pull request or a Target Process card to see its factory record here.' }));
    return;
  }
  if (!ctx.key) {
    page.replaceChildren(el('p', { className: 'muted', text: `You're on ${ctx.system} (${ctx.site}). Open an item to see it here.` }));
    return;
  }
  const rows = [[ctx.system, ctx.label ?? ctx.key], ['Summary', ctx.summary], ['Type', ctx.type], ['Status', ctx.status]]
    .filter(([, value]) => value)
    .flatMap(([label, value]) => [el('dt', { text: label }), el('dd', { text: value })]);
  const facts = el('dl', { className: 'facts' }, ...rows);
  if (!me) {
    page.replaceChildren(facts, el('p', { className: 'muted', text: 'Sign in to KombuisCo to see the factory record linked to it.' }));
    return;
  }
  const client = await factory();
  let item;
  try {
    item = await client.findByExternal(ctx.external);
  } catch (err) {
    page.replaceChildren(facts, el('p', { className: 'muted', text: `Could not look it up: ${problemText(err)}` }));
    return;
  }
  if (!item) {
    page.replaceChildren(facts, el('p', { className: 'muted', text: `No factory record is linked to ${ctx.label ?? ctx.key}.` }), linkForm(ctx));
    return;
  }
  await showRecord(page, item, { facts, ctx });
}

/** "Link a record": the person names a work item, and the key is added to its `external` list (a PATCH with If-Match). */
function linkForm(ctx) {
  const input = el('input', { attrs: { id: 'link-id', type: 'text', placeholder: 'ST-311', autocomplete: 'off', 'aria-describedby': 'link-note' } });
  const note = el('p', { className: 'muted', attrs: { id: 'link-note', role: 'status' }, text: `Only the key ${ctx.external} is saved on the record.` });
  const form = el('form', { className: 'link' }, el('label', { text: 'Link a work item', attrs: { for: 'link-id' } }), el('div', { className: 'row' }, input, el('button', { text: 'Link', attrs: { type: 'submit' } })), note);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = input.value.trim().toUpperCase();
    if (!/^[A-Z]{2,3}-\d+$/.test(id)) { note.textContent = 'Name a work item by its id, such as ST-311.'; return; }
    note.textContent = `Linking ${id}…`;
    try {
      await (await factory()).linkExternal(id, ctx.external);
      await showPage();
    } catch (err) {
      note.textContent = `Not linked: ${problemText(err)}`;
    }
  });
  return form;
}

async function showRecord(page, item, { facts, from } = {}) {
  const client = await factory();
  const [gates, thread, runs] = await Promise.all([
    client.approvals({ record: item.id }).then((p) => p.items ?? []).catch(() => []),
    client.thread(item).catch(() => null),
    client.runs({ record: item.id, limit: 3 }).then((p) => p.items ?? []).catch(() => []),
  ]);
  const card = kr('kr-record-card', recordView(item), { 'record-id': item.id, 'needs-you': gates.some((g) => (g.votes ?? []).some((v) => v.person === me?.id && v.vote == null) && g.status === 'waiting-for-approval') });
  const parts = [];
  if (from === 'search') {
    const back = el('button', { className: 'link-btn', text: 'Back to this page', attrs: { type: 'button' } });
    back.addEventListener('click', () => { pinned = null; showPage(); });
    parts.push(back);
  }
  if (facts) parts.push(facts);
  parts.push(card);

  const gatesBox = el('div', { className: 'sub' }, el('h3', { text: 'Gate' }));
  if (!gates.length) gatesBox.append(el('p', { className: 'muted', text: 'No gate is open for this record.' }));
  for (const g of gates) {
    const holder = el('div');
    gatesBox.append(holder);
    await showGate(g.id, holder);
  }
  parts.push(gatesBox);

  const threadBox = el('div', { className: 'sub' }, el('h3', { text: 'Commons thread' }));
  const posts = thread?.posts ?? [];
  if (!posts.length) threadBox.append(el('p', { className: 'muted', text: 'No posts on this record yet.' }));
  for (const p of posts.slice(-3)) threadBox.append(kr('kr-commons-post', postView(p), { type: p.kind, 'post-id': p.id }));
  if (thread) threadBox.append(el('p', { className: 'muted' }, el('a', { text: `Open ${thread.channel} in the Commons`, href: chrome.runtime.getURL(`pages/app.html#commons/${encodeURIComponent(thread.channel)}`) })));
  parts.push(threadBox);

  const runBox = el('div', { className: 'sub' }, el('h3', { text: 'Teammate activity' }));
  if (!runs.length) runBox.append(el('p', { className: 'muted', text: 'No teammate has run on this record yet.' }));
  for (const r of runs) runBox.append(kr('kr-run-card', runView(r), { 'run-id': r.id }));
  parts.push(runBox);

  page.replaceChildren(...parts);
}

/** Search (the header): the factory's search, a result opens in "This page". */
async function search(q) {
  const card = $('results-card');
  const box = $('results');
  if (!q.trim()) { card.hidden = true; return; }
  card.hidden = false;
  box.replaceChildren(el('p', { className: 'muted', text: 'Searching…' }));
  try {
    const page = await (await factory()).search(q);
    const items = (page.items ?? []).filter((r) => ['idea', 'epic', 'feature', 'story', 'task', 'defect'].includes(r.type));
    if (!items.length) { box.replaceChildren(el('p', { className: 'muted', text: `Nothing found for "${q}".` })); return; }
    box.replaceChildren(el('ul', { className: 'results', attrs: { role: 'list' } }, ...items.slice(0, 8).map((r) => {
      const b = el('button', { className: 'result', attrs: { type: 'button' } }, el('strong', { text: r.id }), el('span', { text: ` ${r.title ?? ''}` }));
      b.addEventListener('click', () => { pinned = r; card.hidden = true; showPage(); });
      return el('li', {}, b);
    })));
  } catch (err) {
    box.replaceChildren(el('p', { className: 'muted', text: `Could not search: ${problemText(err)}` }));
  }
}

async function refresh() {
  const ok = await showStatus();
  const signedIn = ok && await showWho();
  if (!ok) { me = null; $('who').replaceChildren(el('span', { className: 'muted-inline', text: 'KombuisCo is not reachable.' })); }
  await showForYou(ok && signedIn);
  await showPage();
  if (ok && signedIn) listen();
}

/** Live updates (D7): the factory's event stream while the panel is open. A change refreshes the panel once a second at most. */
let stream = null;
let pending = null;
async function listen() {
  if (stream) return;
  stream = new EventSource(`${await kombuiscoUrl()}/v1/events`, { withCredentials: true });
  const changed = () => {
    if (pending) return;
    pending = setTimeout(async () => {
      pending = null;
      await refreshForYou();
      await showPage();
      chrome.runtime.sendMessage({ type: 'kombuisco:check' }).catch(() => {});
    }, 1000);
  };
  for (const type of RECORD_EVENTS) stream.addEventListener(type, changed);
  stream.onerror = () => { if (stream?.readyState === EventSource.CLOSED) stream = null; };
}

$('search').addEventListener('submit', (e) => { e.preventDefault(); search($('q').value); });
$('q').addEventListener('search', () => { if (!$('q').value) $('results-card').hidden = true; });
$('full-tab').addEventListener('click', () => openPage('approvals'));
chrome.tabs.onActivated.addListener(() => { pinned = null; showPage(); });
window.addEventListener('focus', () => { refresh(); });
chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === 'kombuisco:context-changed') { pinned = null; showPage(); }
});
chrome.storage.onChanged.addListener((changes) => {
  if (changes.kombuiscoUrl) { stream?.close(); stream = null; refresh(); }
});

kombuiscoUrl().then((url) => { $('open-kombuisco').href = url; });
refresh();
