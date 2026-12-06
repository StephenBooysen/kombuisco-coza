// The side panel (K07.1, K07.5): is Kraal there, who you are, what waits for you, and what is on the page you have open.
// Nothing here sends page content to Kraal. Every element is built with text (page content never goes through innerHTML).
import { checkKraal, kraalUrl, waitingForMe, whoAmI, gateLabel } from '../shared.js';

const $ = (id) => document.getElementById(id);

function el(tag, { text, className, href } = {}, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  if (href) { node.href = href; node.target = '_blank'; node.rel = 'noopener'; }
  node.append(...children);
  return node;
}

const hours = (h) => (h < 1 ? 'under an hour' : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} days`);

async function showStatus() {
  const status = $('status');
  const result = await checkKraal();
  status.className = `pill ${result.ok ? 'pill-ok' : 'pill-danger'}`;
  status.textContent = result.ok ? 'Connected to Kraal' : result.reason || 'Not connected';
  status.title = result.url;
  $('open-kraal').href = result.url;
  return result.ok;
}

/** Who you are: the Kraal session you already have in this browser. If there is none, the link opens Kraal's sign-in. */
async function showWho() {
  const who = $('who');
  const url = await kraalUrl();
  const me = await whoAmI();
  if (me.person) {
    const roles = me.person.roles.map((r) => (typeof r === 'string' ? r : r.name)).filter(Boolean).join(', ');
    who.replaceChildren(el('span', { text: 'Signed in as ' }), el('strong', { text: me.person.name || me.person.id }),
      el('span', { className: 'muted-inline', text: roles ? ` · ${roles}` : '' }));
    return true;
  }
  if (me.reason) {
    who.replaceChildren(el('span', { className: 'muted-inline', text: me.reason }));
    return false;
  }
  who.replaceChildren(el('a', { text: 'Sign in to Kraal', href: `${url}/login` }), el('span', { className: 'muted-inline', text: ' (in a tab, with your Microsoft or Google account)' }));
  return false;
}

/** What waits for you: the gates in your inbox, oldest first. The count is in the header. */
async function showForYou(signedIn) {
  const box = $('for-you');
  const needs = $('needs');
  if (!signedIn) {
    needs.hidden = true;
    box.replaceChildren(el('p', { className: 'muted', text: 'Sign in to see what waits for you.' }));
    return;
  }
  const inbox = await waitingForMe({ limit: 5 });
  if (inbox.signedIn === false) {
    needs.hidden = true;
    box.replaceChildren(el('p', { className: 'muted', text: 'Sign in to see what waits for you.' }));
    return;
  }
  if (inbox.reason) {
    needs.hidden = true;
    box.replaceChildren(el('p', { className: 'muted', text: inbox.reason }));
    return;
  }
  needs.hidden = false;
  needs.textContent = `${inbox.total} need${inbox.total === 1 ? 's' : ''} you`;
  needs.className = `pill ${inbox.total ? 'pill-warning' : 'pill-muted'}`;
  if (!inbox.items.length) {
    box.replaceChildren(el('p', { className: 'muted', text: 'Nothing waits for you.' }));
    return;
  }
  const cards = inbox.items.map((g) => {
    const state = g.blockedBy.length ? `Blocked: ${g.blockedBy[0]}` : g.state === 'approved' ? 'Approved' : 'Ready for your vote';
    return el('li', { className: `gate${g.overTarget ? ' gate-late' : ''}` },
      el('div', { className: 'gate__title', text: g.title }),
      el('div', { className: 'gate__meta', text: `${gateLabel(g.gate)} · waiting ${hours(g.waitHours)}${g.overTarget ? ' · past its target' : ''}` }),
      el('div', { className: g.blockedBy.length ? 'gate__state gate__state-blocked' : 'gate__state', text: state }));
  });
  box.replaceChildren(el('ul', { className: 'gates', role: 'list', 'aria-label': 'Gates waiting for you' }, ...cards));
}

/** Asks the Jira content script on the active tab; any other page has none and answers nothing. */
async function pageContext() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab?.id) return null;
  try {
    return await chrome.tabs.sendMessage(tab.id, { type: 'kraal:context' });
  } catch {
    return null;
  }
}

async function showPage() {
  const page = $('page');
  const ctx = await pageContext();
  if (!ctx) {
    page.replaceChildren(el('p', { className: 'muted', text: 'Open a Jira issue to see its factory record here.' }));
    return;
  }
  if (!ctx.key) {
    page.replaceChildren(el('p', { className: 'muted', text: `You're on Jira (${ctx.site}). Open an issue to see it here.` }));
    return;
  }
  const rows = [['Issue', ctx.key], ['Summary', ctx.summary], ['Type', ctx.type], ['Status', ctx.status]]
    .filter(([, value]) => value)
    .flatMap(([label, value]) => [el('dt', { text: label }), el('dd', { text: value })]);
  page.replaceChildren(
    el('dl', { className: 'facts' }, ...rows),
    el('p', { className: 'muted', text: 'No factory record is linked to this issue. Linking one is not in the Factory API yet.' }),
    el('p', { className: 'muted', text: 'Read from the page you have open. Nothing has been sent to Kraal.' }),
  );
}

async function refresh() {
  const ok = await showStatus();
  const signedIn = await showWho();
  await showForYou(ok && signedIn);
  await showPage();
}

chrome.tabs.onActivated.addListener(() => { showPage(); });
window.addEventListener('focus', () => { refresh(); });
chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === 'kraal:context-changed') showPage();
});
chrome.storage.onChanged.addListener((changes) => {
  if (changes.kraalUrl) refresh();
});

kraalUrl().then((url) => { $('open-kraal').href = url; });
refresh();
