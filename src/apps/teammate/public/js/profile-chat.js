// The profile's chat (CHG-008): talk to a teammate and read its answers as they come. Each message is a task run as the
// teammate on a conversation thread (POST /api/v1/teammates/:id/tasks with `thread`), so it is checked, billed and
// recorded like any other work, and the teammate sees the earlier turns. Your conversations with this teammate are
// listed from GET /api/v1/teammates/:id/conversations. The state lives outside the page's markup, so a live refresh of
// the profile redraws the card without losing the conversation or what you were typing.
import { html, raw } from '/ui/js/html.js';
import { renderMarkdown } from './markdown.js';
import { api, stream, ApiError } from './client.js';

const remembered = (id) => `tm-chat:${id}`;
const recall = (id) => { try { return localStorage.getItem(remembered(id)); } catch { return null; } };
const keep = (id, thread) => { try { if (thread) localStorage.setItem(remembered(id), thread); else localStorage.removeItem(remembered(id)); } catch { /* storage unavailable */ } };
const time = (iso) => (iso ? new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '');
const served = (turn) => [turn.provider && turn.modelId ? `${turn.provider}/${turn.modelId}` : turn.provider, turn.cost ? `$${Number(turn.cost).toFixed(3)}` : '', turn.durationMs ? `${(turn.durationMs / 1000).toFixed(1)} s` : ''].filter(Boolean).join(' · ');

/** The chat's state for one profile: kept across redraws. */
export function chatState(teammateId) {
  return { teammateId, thread: recall(teammateId), turns: [], conversations: [], loaded: false, busy: false, draft: '', note: '', controller: null };
}

/** Why this teammate can't answer now, or '' when it can. */
function blocked(t) {
  if (t.retiredAt) return `${t.name} was retired.`;
  if (t.status === 'offline') return `${t.name} is offline: no model is configured. An Owner sets one in KombuisCo Platform · Settings.`;
  if (t.status === 'paused') return `${t.name} is paused. Resume them to chat.`;
  if (t.status === 'off') return `${t.name} is off shift. Resume them to chat.`;
  return '';
}

/** The card's frame; mountChat() fills it. */
export function chatCard(t) {
  const first = t.name.split(' ')[0];
  return html`
    <section class="card tm-chat" id="chat" aria-labelledby="chat-h">
      <div class="card-head">
        <h2 class="card-title" id="chat-h">Chat with ${first}</h2>
        <div class="d-flex gap-2 tm-chat__tools">
          <label class="visually-hidden" for="chat-thread">Conversation</label>
          <select id="chat-thread" class="tm-chat__select"></select>
          <button type="button" class="btn btn-secondary btn-sm" data-chat="new">New chat</button>
        </div>
      </div>
      <div class="tm-chat__log" role="log" aria-live="polite" aria-label="Conversation with ${t.name}" tabindex="0"></div>
      <form class="tm-chat__form" data-chat="form">
        <label class="visually-hidden" for="chat-input">Message ${first}</label>
        <textarea id="chat-input" class="tm-chat__input" rows="2" maxlength="8000" placeholder="Ask ${first} something… (Enter sends, Shift+Enter for a new line)"></textarea>
        <div class="tm-chat__actions">
          <span class="help tm-chat__note" role="status"></span>
          <button type="button" class="btn btn-secondary btn-sm" data-chat="stop" hidden>Stop</button>
          <button type="submit" class="btn btn-primary" data-chat="send">Send</button>
        </div>
      </form>
    </section>`;
}

/**
 * Wires the card in `view` (after each redraw of the profile) to `state`.
 * @param {HTMLElement} view
 * @param {object} t        the teammate's profile
 * @param {object} state    from chatState()
 * @param {{ isCurrent: () => boolean, onAnswered?: () => void }} o
 */
export function mountChat(view, t, state, { isCurrent, onAnswered = () => {} }) {
  const card = view.querySelector('#chat');
  if (!card) return;
  const log = card.querySelector('.tm-chat__log');
  const form = card.querySelector('[data-chat="form"]');
  const input = card.querySelector('#chat-input');
  const send = card.querySelector('[data-chat="send"]');
  const stop = card.querySelector('[data-chat="stop"]');
  const note = card.querySelector('.tm-chat__note');
  const select = card.querySelector('#chat-thread');
  const first = t.name.split(' ')[0];

  function drawThreads() {
    const options = state.conversations.map((c) => html`<option value="${c.id}" ${c.id === state.thread ? 'selected' : ''}>${c.title || 'Conversation'} · ${c.turns} ${c.turns === 1 ? 'message' : 'messages'}</option>`);
    select.innerHTML = String(html`<option value="" ${state.thread ? '' : 'selected'}>New conversation</option>${options}`);
    select.disabled = state.busy;
  }

  function drawLog() {
    const turns = state.turns;
    log.innerHTML = String(turns.length
      ? html`${turns.map((turn) => html`
          <div class="tm-chat__msg tm-chat__msg--me"><div class="tm-chat__bubble">${turn.request}</div><div class="tm-chat__meta">You · ${time(turn.at)}</div></div>
          ${turn.status === 'failed'
            ? html`<div class="tm-chat__msg tm-chat__msg--them"><div class="tm-chat__bubble tm-chat__bubble--error">${turn.error || 'No answer.'}</div><div class="tm-chat__meta">${first}</div></div>`
            : turn.pending && !turn.response
              ? html`<div class="tm-chat__msg tm-chat__msg--them"><div class="tm-chat__bubble tm-chat__typing"><span class="spinner" aria-hidden="true"></span> ${first} is thinking…</div></div>`
              : html`<div class="tm-chat__msg tm-chat__msg--them"><div class="tm-chat__bubble tm-chat__md">${raw(renderMarkdown(turn.response))}</div><div class="tm-chat__meta">${first} · ${served(turn) || time(turn.at)}</div></div>`}`)}`
      : html`<p class="help tm-chat__empty">Ask ${first} anything about their work. Each message is a task: it is billed to ${first}'s timesheet and kept on their work timeline.</p>`);
    log.scrollTop = log.scrollHeight;
  }

  function drawComposer() {
    const why = blocked(t);
    input.disabled = Boolean(why) || state.busy;
    send.disabled = Boolean(why) || state.busy;
    stop.hidden = !state.busy;
    note.textContent = why || state.note;
    note.classList.toggle('tm-chat__note--warn', Boolean(why));
    if (document.activeElement !== input) input.value = state.draft;
  }

  const draw = () => { drawThreads(); drawLog(); drawComposer(); };
  // Work that finishes after a live redraw of the profile draws on the card mounted last, not on this one.
  Object.assign(state, { draw, drawLog, drawThreads, focus: () => input.focus() });

  async function open(threadId) {
    state.thread = threadId || null;
    keep(state.teammateId, state.thread);
    state.note = '';
    if (!state.thread) {
      state.turns = [];
      draw();
      return;
    }
    try {
      const c = await api.get(`/api/v1/teammates/${t.id}/conversations/${state.thread}`);
      if (!isCurrent()) return;
      state.turns = c.turns;
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) { state.thread = null; keep(state.teammateId, null); state.turns = []; } else state.note = err.message;
    }
    state.draw();
  }

  async function refreshList() {
    try {
      state.conversations = (await api.get(`/api/v1/teammates/${t.id}/conversations`)).conversations;
    } catch { /* the list is a convenience */ }
    if (isCurrent()) state.drawThreads();
  }

  async function ask(text) {
    const turn = { request: text, response: '', at: new Date().toISOString(), pending: true };
    state.turns = [...state.turns, turn];
    state.busy = true;
    state.draft = '';
    state.note = '';
    input.value = '';
    state.controller = new AbortController();
    draw();
    let finished = false;
    try {
      await stream(`/api/v1/teammates/${t.id}/tasks`, { task: text, ...(state.thread ? { thread: state.thread } : {}) }, {
        start: (e) => { turn.provider = e.provider; if (e.thread && !state.thread) { state.thread = e.thread; keep(state.teammateId, e.thread); } },
        delta: (e) => { turn.response += e.text ?? ''; if (isCurrent()) state.drawLog(); },
        done: (r) => {
          finished = true;
          Object.assign(turn, { pending: false, response: r.output ?? turn.response, provider: r.provider, modelId: r.modelId, cost: r.apiCost, workId: r.workId, status: 'succeeded' });
          if (r.thread && !state.thread) { state.thread = r.thread; keep(state.teammateId, r.thread); }
        },
        error: (e) => { finished = true; Object.assign(turn, { pending: false, status: 'failed', error: e.message }); },
      }, state.controller.signal);
      if (!finished) Object.assign(turn, { pending: false, status: 'failed', error: 'The task is waiting for the owner\'s approval: it is over this teammate\'s cost threshold.' });
    } catch (err) {
      const aborted = err?.name === 'AbortError';
      Object.assign(turn, { pending: false, status: 'failed', error: aborted ? 'Stopped.' : err.message });
    } finally {
      state.busy = false;
      state.controller = null;
    }
    if (!isCurrent()) return;
    state.draw();
    state.focus();
    refreshList();
    onAnswered();
  }

  form.onsubmit = (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || state.busy || blocked(t)) return;
    ask(text);
  };
  input.oninput = () => { state.draft = input.value; };
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); }
  };
  stop.onclick = () => state.controller?.abort();
  select.onchange = () => open(select.value);
  card.querySelector('[data-chat="new"]').onclick = () => { open(null); input.focus(); };

  draw();
  if (!state.loaded) {
    state.loaded = true;
    refreshList();
    if (state.thread) open(state.thread);
  }
}

/** Stops an answer still streaming when the page is left. */
export function leaveChat(state) {
  state?.controller?.abort();
}
