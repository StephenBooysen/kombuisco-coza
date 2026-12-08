// The full-tab extension pages (K07.3, R1.3): roadmap, approvals inbox, Commons and teammate management. Thin: each
// page reads the Factory API with the person's KombuisCo session and draws the K01 components; every write is an ordinary
// API call with its revision check, so the factory's rules decide (a vote needs the Approver role; pausing a teammate
// needs the hire permission; teammates never approve).
import { factory, whoAmI, kombuiscoUrl } from '../shared.js';
import { gateView, gateState, postView, roadmapView, teammateView, GATE_LABEL } from '../kombuisco-client/views.js';

const view = document.getElementById('view');
let me = null;
let names = {};      // id -> display name, from the teammates (people have no list route: their id is shown)
let teammates = {};  // id -> definition
const nameOf = (id) => names[id] ?? id;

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
const say = (text) => view.replaceChildren(el('p', { className: 'muted', text }));
const problemText = (err) => err?.message || 'KombuisCo refused it.';
const pageLink = (page, id) => `#${page}${id ? `/${encodeURIComponent(id)}` : ''}`;

// ---------- roadmap: epics by the studio they are in ----------

async function roadmap(client) {
  const epics = await client.epics();
  const board = kr('kr-kanban', roadmapView(epics), { label: 'Roadmap', 'fold-empty': true });
  view.replaceChildren(el('h2', { className: 'page-title', text: 'Roadmap' }), el('p', { className: 'muted', text: 'Every epic, in the studio it is in now. Live is done.' }), board);
}

// ---------- approvals: the inbox and one gate, full ----------

async function approvals(client, id) {
  const [mine, waiting, decided] = await Promise.all([
    client.inbox({ limit: 100 }).then((p) => p.items ?? []),
    client.approvals({ status: 'waiting-for-approval' }).then((p) => p.items ?? []),
    client.approvals({ status: 'approved', limit: 20 }).then((p) => p.items ?? []),
  ]);
  const mineIds = new Set(mine.map((g) => g.id));
  const others = waiting.filter((g) => !mineIds.has(g.id));
  const list = (title, rows, empty) => el('section', { className: 'list-sec' }, el('h3', { text: `${title} · ${rows.length}` }),
    rows.length ? el('ul', { className: 'gates', attrs: { role: 'list' } }, ...rows.map((g) => el('li', { className: `gate${g.id === id ? ' gate-on' : ''}${g.over_target ? ' gate-late' : ''}` },
      el('a', { className: 'gate__open', attrs: { href: pageLink('approvals', g.id), ...(g.id === id ? { 'aria-current': 'true' } : {}) } },
        el('span', { className: 'gate__title', text: g.title }),
        el('span', { className: 'gate__meta', text: `${GATE_LABEL[g.gate] ?? g.gate} · ${g.record}` }),
        el('span', { className: (g.blocked_by ?? []).length ? 'gate__state gate__state-blocked' : 'gate__state', text: g.status === 'approved' ? 'Approved' : (g.blocked_by ?? []).length ? `Blocked: ${g.blocked_by[0]}` : 'Ready for a vote' }))))) : el('p', { className: 'muted', text: empty }));
  const side = el('aside', { className: 'inbox' }, list('Waiting for you', mine, 'Nothing waits for you.'), list('Waiting for others', others, 'No other gate is waiting.'), list('Approved lately', decided, 'None yet.'));
  const main = el('div', { className: 'detail' });
  view.replaceChildren(el('h2', { className: 'page-title', text: 'Approvals' }), el('div', { className: 'split' }, side, main));
  const chosen = id ?? mine[0]?.id ?? others[0]?.id;
  if (!chosen) { main.append(el('p', { className: 'muted', text: 'Choose a gate.' })); return; }
  await gateDetail(client, chosen, main);
}

async function gateDetail(client, id, into) {
  let gate;
  try {
    gate = (await client.record('approvals', id)).record;
  } catch (err) {
    into.replaceChildren(el('p', { className: 'muted', text: `Could not read ${id}: ${problemText(err)}` }));
    return;
  }
  const node = kr('kr-approval-gate', gateView(gate, { me: me?.id, nameOf }), { variant: 'full', 'gate-id': gate.id, state: gateState(gate) });
  node._undo = false;
  const note = el('p', { className: 'muted', attrs: { role: 'status', id: 'gate-note' } });
  const vote = async (kind, reason) => {
    note.textContent = kind === 'approve' ? 'Approving…' : 'Sending back…';
    try {
      const saved = await client.vote(gate.id, kind, reason);
      node.data = gateView(saved, { me: me?.id, nameOf });
      node.setAttribute('state', gateState(saved));
      note.textContent = saved.status === 'approved' ? 'Approved.' : saved.status === 'sent-back' ? 'Sent back. The reason is on the record\'s thread.' : 'Your vote is in. It waits for the other approvers.';
    } catch (err) {
      note.textContent = `Not saved: ${problemText(err)}`;
      node.setAttribute('state', gateState(gate));
    }
  };
  node.addEventListener('kr-approve', () => vote('approve'));
  node.addEventListener('kr-send-back', (e) => vote('send-back', e.detail?.reason));
  node.addEventListener('kr-delegate', () => { note.textContent = 'Set a delegate in KombuisCo\'s approvals settings: it votes for you between two dates.'; });
  into.replaceChildren(node, note);
}

// ---------- the Commons: channels, posts, and posting ----------

const POST_KINDS = ['working-on', 'question', 'advice', 'proposal', 'decision', 'blocker', 'handover'];

async function commons(client, id) {
  const channels = await client.channels();
  const chosen = id ?? channels[0]?.id;
  const side = el('aside', { className: 'inbox' }, el('h3', { text: `Channels · ${channels.length}` }),
    el('ul', { className: 'channels', attrs: { role: 'list' } }, ...channels.map((c) => el('li', {},
      el('a', { className: c.id === chosen ? 'on' : '', text: c.title ?? c.id, attrs: { href: pageLink('commons', c.id), ...(c.id === chosen ? { 'aria-current': 'true' } : {}) } })))));
  const main = el('div', { className: 'detail' });
  view.replaceChildren(el('h2', { className: 'page-title', text: 'Commons' }), el('div', { className: 'split' }, side, main));
  if (!chosen) { main.append(el('p', { className: 'muted', text: 'No channel you can see.' })); return; }
  const channel = channels.find((c) => c.id === chosen);
  const posts = await client.posts(chosen);
  const board = el('div', { className: 'posts' }, ...(posts.length ? posts.map((p) => kr('kr-commons-post', postView(p, { teammates, nameOf }), { type: p.kind, 'post-id': p.id })) : [el('p', { className: 'muted', text: 'No posts yet.' })]));

  const kind = el('select', { attrs: { id: 'post-kind' } }, ...POST_KINDS.map((k) => el('option', { text: k.replace('-', ' '), attrs: { value: k } })));
  const body = el('textarea', { attrs: { id: 'post-body', rows: '3', required: '' } });
  const mentions = el('input', { attrs: { id: 'post-mentions', type: 'text', placeholder: 'bo, priya-s', autocomplete: 'off' } });
  const note = el('p', { className: 'muted', attrs: { role: 'status' }, text: 'A post notifies only the people and teammates it names.' });
  const form = el('form', { className: 'post-form' },
    el('label', { text: 'Kind', attrs: { for: 'post-kind' } }), kind,
    el('label', { text: 'Post', attrs: { for: 'post-body' } }), body,
    el('label', { text: 'Name people or teammates (optional)', attrs: { for: 'post-mentions' } }), mentions,
    el('button', { text: 'Post', attrs: { type: 'submit' } }), note);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!body.value.trim()) { note.textContent = 'Write the post first.'; return; }
    note.textContent = 'Posting…';
    try {
      await client.post({ channel: chosen, kind: kind.value, body: body.value.trim(), mentions: mentions.value.split(',').map((s) => s.trim()).filter(Boolean) });
      await commons(client, chosen);
    } catch (err) {
      note.textContent = `Not posted: ${problemText(err)}`;
    }
  });
  main.append(el('h3', { text: channel?.title ?? chosen }), board, form);
}

// ---------- teammates: the registry, with pause and resume ----------

async function teammatesPage(client) {
  const rows = Object.values(teammates);
  const table = el('table', { className: 'table' },
    el('thead', {}, el('tr', {}, ...['Teammate', 'Stage', 'Owner', ''].map((h) => el('th', { text: h, attrs: { scope: 'col' } })))),
    el('tbody', {}, ...rows.map((t) => {
      const v = teammateView(t, { nameOf });
      const cell = el('td');
      if (t.stage === 'active' || t.stage === 'paused') {
        const next = t.stage === 'active' ? 'paused' : 'active';
        const b = el('button', { className: 'btn-small', text: next === 'paused' ? 'Pause' : 'Resume', attrs: { type: 'button' } });
        b.addEventListener('click', async () => {
          b.disabled = true;
          try {
            const saved = await client.setTeammateStage(t.id, next);
            teammates[t.id] = saved;
            await teammatesPage(client);
          } catch (err) {
            b.disabled = false;
            cell.append(el('span', { className: 'muted-inline', text: ` ${problemText(err)}` }));
          }
        });
        cell.append(b);
      }
      return el('tr', {},
        el('td', {}, kr('kr-teammate-chip', undefined, { name: v.name, job: v.job, model: v.model, state: v.state, ground: v.ground, hair: v.hair, 'teammate-id': v.id })),
        el('td', {}, kr('kr-status-pill', undefined, { status: v.stage, label: v.stage })),
        el('td', { text: v.owner }), cell);
    })));
  view.replaceChildren(el('h2', { className: 'page-title', text: 'Teammates' }),
    el('p', { className: 'muted', text: 'Pausing or resuming a teammate needs the hire permission. Hiring is done in KombuisCo.' }), table);
}

// ---------- routing ----------

async function route() {
  const [page = 'approvals', raw] = location.hash.slice(1).split('/');
  const id = raw ? decodeURIComponent(raw) : undefined;
  for (const a of document.querySelectorAll('.tabs a')) a.toggleAttribute('aria-current', a.dataset.page === page);
  const client = await factory();
  try {
    if (!me) {
      const who = await whoAmI();
      if (!who.signedIn) {
        const url = await kombuiscoUrl();
        view.replaceChildren(el('p', {}, el('a', { text: 'Sign in to KombuisCo', attrs: { href: `${url}/login`, target: '_blank', rel: 'noopener' } }), el('span', { className: 'muted-inline', text: ', then come back to this tab.' })));
        return;
      }
      me = who.person;
      document.getElementById('who').textContent = me.name || me.id;
      const list = await client.teammates();
      teammates = Object.fromEntries(list.map((t) => [t.id, t]));
      names = Object.fromEntries(list.map((t) => [t.id, t.name ?? t.id]));
    }
    if (page === 'roadmap') await roadmap(client);
    else if (page === 'commons') await commons(client, id);
    else if (page === 'teammates') await teammatesPage(client);
    else await approvals(client, id);
  } catch (err) {
    say(`Could not read KombuisCo: ${problemText(err)}`);
  }
}

window.addEventListener('hashchange', route);
route();

