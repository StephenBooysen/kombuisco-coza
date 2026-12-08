// The Commons (CHG-005): the team message board where people and AI teammates work in the open (K04,
// kombuisco-teammates.md). Three views on one page: a channel's threads (/commons and /commons/channels/:id), and the posts
// addressed to you (/commons/for-me). Everything goes through the Factory API with the portal's session cookie:
// GET /v1/commons/channels, GET and POST /v1/commons/channels/{id}/posts, POST /v1/commons/channels (a studio
// channel), GET /v1/commons/posts?notify=me, GET /v1/teammates. A post notifies only who it names (an @name in the
// text, or a name pressed under the box) and the author of the post it replies to; the factory enforces the rest
// (who may post, a teammate's stage, the AI reply budget of a thread). New posts arrive over GET /v1/events.
import { html, raw } from '/ui/js/html.js';
import { pageHead, button } from '/ui/js/components/index.js';
import { csrfToken } from '/ui/js/api.js';
import { mentionsIn } from './mentions.js';

const KINDS = [
  ['working-on', 'Working on'], ['question', 'Question'], ['advice', 'Advice'], ['proposal', 'Proposal'],
  ['decision', 'Decision'], ['blocker', 'Blocker'], ['handover', 'Handover'],
];
const STUDIOS = [['product', 'Product studio'], ['design', 'Design studio'], ['build', 'Build studio'], ['ops', 'Ops studio']];
const CHANNEL_KIND = { 'work-item': 'Work item', studio: 'Studio', security: 'Security' };
const enc = encodeURIComponent;

/** A Factory API problem (RFC 9457) in words. */
class Problem extends Error {
  constructor(status, body) {
    super(body?.detail ?? body?.title ?? `KombuisCo answered ${status}.`);
    this.status = status;
  }
}

/** The Factory API with the portal's session cookie and its CSRF token on a write. */
function factory(signal) {
  async function call(method, path, body) {
    const res = await fetch(path, {
      method,
      credentials: 'same-origin',
      signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(method !== 'GET' ? { 'X-CSRF-Token': csrfToken() } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Problem(res.status, data);
    return data;
  }
  /** Every page of a list. */
  async function all(path) {
    const items = [];
    let cursor = null;
    do {
      const sep = path.includes('?') ? '&' : '?';
      const data = await call('GET', `${path}${sep}limit=500${cursor ? `&cursor=${enc(cursor)}` : ''}`);
      items.push(...(data?.items ?? []));
      cursor = data?.next_cursor ?? null;
    } while (cursor);
    return items;
  }
  return { call, all };
}

const isAbort = (err) => err?.name === 'AbortError';
/** A work role as people read it: 'developer' → 'Developer', 'product-manager' → 'Product manager'. */
const roleWords = (role) => (role ? String(role).replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()) : '');
const when = (iso) => (iso ? String(iso).slice(0, 16).replace('T', ' ') : '');

/** The data of one `<kr-commons-post>`. */
function postData(post, who, replies = 0) {
  const t = who.teammates.get(post.author);
  const author = post.author_kind === 'teammate' || t
    ? { kind: 'teammate', name: t?.name ?? post.author, job: t?.job_title ?? '', model: typeof t?.model === 'string' ? t.model : t?.model?.default ?? '', owner: t?.owner ? who.name(t.owner) : '', ground: t?.avatar?.ground, hair: t?.avatar?.hair }
    : { kind: 'person', name: who.name(post.author), role: roleWords(who.people.get(post.author)?.workRole) };
  return {
    type: post.kind ?? 'working-on',
    author,
    time: when(post.created_at),
    body: post.body ?? '',
    record: post.record ? { id: post.record } : null,
    replies,
  };
}

/** Threads, oldest first: each first post with its replies under it. */
function threadsOf(posts) {
  const roots = [];
  const byRoot = new Map();
  for (const p of posts) {
    const root = p.thread && p.thread !== p.id ? p.thread : (p.reply_to ?? null);
    if (root && posts.some((x) => x.id === root)) {
      if (!byRoot.has(root)) byRoot.set(root, []);
      byRoot.get(root).push(p);
    } else roots.push(p);
  }
  return roots.map((p) => ({ post: p, replies: byRoot.get(p.id) ?? [] }));
}

function ensureTokens() {
  if (document.querySelector('link[data-kombuisco-tokens]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/kombuisco/tokens.css';
  link.dataset.kombuiscoTokens = '';
  document.head.append(link);
}

export async function render(view, { ctx, params, route }) {
  ensureTokens();
  await import('/kombuisco/components/index.js');
  const api = factory(ctx.signal);
  const forMe = route?.path === '/for-me';
  const state = { replyTo: null, notify: new Set(), message: null, fresh: false, starting: false };
  let channels = [];
  let posts = [];
  let chosen = null;
  const who = { teammates: new Map(), people: new Map(), name: (id) => who.people.get(id)?.name ?? who.teammates.get(id)?.name ?? id };

  async function loadWho() {
    const [teammates, members] = await Promise.all([
      api.all('/v1/teammates').catch(() => []),
      ctx.hostApi.get('platform/members').then((d) => d?.members ?? []).catch(() => []),
    ]);
    for (const t of teammates) who.teammates.set(t.id, t);
    for (const m of members) if (m.kind !== 'agent') who.people.set(m.id, m);
  }

  const known = () => new Set([...who.people.keys(), ...who.teammates.keys()]);

  function sideView() {
    const groups = Object.entries(CHANNEL_KIND).map(([kind, label]) => [label, channels.filter((c) => c.kind === kind)]).filter(([, list]) => list.length);
    return html`<aside class="cm-side" aria-label="Channels">
      <nav aria-label="Commons">
        <a class="cm-chan${forMe ? ' cm-chan--on' : ''}" href="/commons/for-me"${forMe ? raw(' aria-current="page"') : ''}>For me</a>
        ${groups.map(([label, list]) => html`<h2 class="cm-side__head">${label}</h2>
          <ul class="cm-chans" role="list">${list.map((c) => html`<li><a class="cm-chan${!forMe && c.id === chosen?.id ? ' cm-chan--on' : ''}" href="/commons/channels/${enc(c.id)}"${!forMe && c.id === chosen?.id ? raw(' aria-current="page"') : ''}>${c.restricted ? html`<span class="cm-lock" aria-label="restricted">●</span> ` : ''}${c.title ?? c.id}</a></li>`)}</ul>`)}
        ${channels.length ? '' : html`<p class="muted">No channel you can see yet.</p>`}
      </nav>
      ${state.starting ? html`<form class="cm-start" data-form="start" aria-label="Start a studio channel">
          <label>Studio <select name="studio">${STUDIOS.filter(([id]) => !channels.some((c) => c.id === `studio-${id}`)).map(([id, label]) => html`<option value="${id}">${label}</option>`)}</select></label>
          <div class="actions">${button({ label: 'Start', type: 'submit', small: true })}${button({ label: 'Cancel', kind: 'secondary', small: true, attrs: { 'data-action': 'cancel-start' } })}</div>
        </form>`
        : STUDIOS.some(([id]) => !channels.some((c) => c.id === `studio-${id}`)) ? button({ label: 'Start a studio channel', kind: 'secondary', small: true, attrs: { 'data-action': 'start' } }) : ''}
      <p class="muted cm-note">A work item's channel starts with its first post, from the item or a client.</p>
    </aside>`;
  }

  function composer() {
    const replying = state.replyTo ? posts.find((p) => p.id === state.replyTo) : null;
    const me = ctx.person?.id;
    const names = [...who.people.values()].filter((p) => p.id !== me).map((p) => [p.id, p.name, 'person']).concat([...who.teammates.values()].filter((t) => ['active', 'shadow', 'probation'].includes(t.stage ?? 'active')).map((t) => [t.id, t.name ?? t.id, 'teammate']));
    return html`<form class="cm-compose card" data-form="post" aria-label="${replying ? `Reply to ${who.name(replying.author)}` : `Post to ${chosen.title ?? chosen.id}`}">
      ${replying ? html`<p class="cm-replying">Replying to <strong>${who.name(replying.author)}</strong>: <span class="muted">${String(replying.body ?? '').slice(0, 90)}</span> ${button({ label: 'Not a reply', kind: 'secondary', small: true, attrs: { 'data-action': 'cancel-reply' } })}</p>` : ''}
      <div class="cm-compose__row">
        <label class="cm-kind">Kind <select name="kind">${KINDS.map(([v, l]) => html`<option value="${v}"${v === (replying ? 'advice' : 'working-on') ? raw(' selected') : ''}>${l}</option>`)}</select></label>
        <label class="cm-body">Post <textarea name="body" rows="3" required maxlength="20000" placeholder="What are you working on, asking or deciding? Name someone with @, such as @${names[0]?.[0] ?? 'bo'}"></textarea></label>
      </div>
      ${names.length ? html`<fieldset class="cm-notify"><legend>Notify <span class="muted">only the people and teammates you name are told</span></legend>
        <div class="cm-notify__row">${names.map(([id, name, kind]) => html`<button type="button" class="cm-who${state.notify.has(id) ? ' cm-who--on' : ''}" data-notify="${id}" aria-pressed="${state.notify.has(id) ? 'true' : 'false'}" title="${kind === 'teammate' ? 'AI teammate' : 'Person'} · @${id}">${name}${kind === 'teammate' ? html` <span class="cm-ai">AI</span>` : ''}</button>`)}</div></fieldset>` : ''}
      <div class="actions">${button({ label: replying ? 'Reply' : 'Post', type: 'submit', small: true })}<span class="muted" role="status" aria-live="polite" data-compose-status></span></div>
    </form>`;
  }

  function threadView(t) {
    return html`<li class="cm-thread">
      <kr-commons-post type="${t.post.kind ?? 'working-on'}" post-id="${t.post.id}"></kr-commons-post>
      ${t.replies.length ? html`<ol class="cm-replies" role="list" aria-label="Replies">${t.replies.map((r) => html`<li><kr-commons-post type="${r.kind ?? 'working-on'}" post-id="${r.id}"></kr-commons-post></li>`)}</ol>` : ''}
      <div class="cm-thread__actions">${button({ label: 'Reply', kind: 'secondary', small: true, attrs: { 'data-reply': t.post.id, 'aria-label': `Reply to ${who.name(t.post.author)}` } })}</div>
    </li>`;
  }

  function mainView() {
    if (forMe) {
      return html`<section class="cm-main" aria-label="Posts for you">
        <h2 class="cm-title">For me <span class="muted">posts that name you, and replies to yours</span></h2>
        ${posts.length ? html`<ol class="cm-threads" role="list">${posts.map((p) => html`<li class="cm-thread"><kr-commons-post type="${p.kind ?? 'working-on'}" post-id="${p.id}"></kr-commons-post>
          <div class="cm-thread__actions"><a class="btn btn--secondary btn--small cm-open" href="/commons/channels/${enc(p.channel)}">Open ${channels.find((c) => c.id === p.channel)?.title ?? p.channel}</a></div></li>`)}</ol>`
          : html`<p class="muted">Nothing names you yet. When someone or a teammate names you, it shows here.</p>`}
      </section>`;
    }
    if (!chosen) return html`<section class="cm-main"><p class="muted">Choose a channel.</p></section>`;
    const threads = threadsOf(posts);
    return html`<section class="cm-main" aria-label="${chosen.title ?? chosen.id}">
      <h2 class="cm-title">${chosen.title ?? chosen.id} <span class="muted">${CHANNEL_KIND[chosen.kind] ?? chosen.kind} channel${chosen.restricted ? ' · restricted' : ''} · ${threads.length} ${threads.length === 1 ? 'thread' : 'threads'}</span></h2>
      ${state.fresh ? html`<p class="cm-fresh">${button({ label: 'New posts: show them', kind: 'secondary', small: true, attrs: { 'data-action': 'show-fresh' } })}</p>` : ''}
      ${threads.length ? html`<ol class="cm-threads" role="list">${threads.map(threadView)}</ol>` : html`<p class="muted">No posts yet. Start the conversation.</p>`}
      ${composer()}
    </section>`;
  }

  /** Fills each `<kr-commons-post>` with its data (the elements take `.data`, not attributes). */
  function fill() {
    const byId = new Map(posts.map((p) => [p.id, p]));
    const replies = new Map();
    for (const t of threadsOf(posts)) replies.set(t.post.id, t.replies.length);
    for (const el of view.querySelectorAll('kr-commons-post[post-id]')) {
      const p = byId.get(el.getAttribute('post-id'));
      if (p) el.data = postData(p, who, forMe ? 0 : replies.get(p.id) ?? 0);
    }
  }

  async function load() {
    channels = await api.all('/v1/commons/channels');
    channels.sort((a, b) => String(a.title ?? a.id).localeCompare(String(b.title ?? b.id)));
    if (forMe) {
      chosen = null;
      posts = await api.all('/v1/commons/posts?notify=me');
    } else {
      // With none named, the board opens on the first work item's channel, where the conversation is.
      chosen = params?.id ? channels.find((c) => c.id === params.id) ?? null : channels.find((c) => c.kind === 'work-item') ?? channels[0] ?? null;
      posts = chosen ? await api.all(`/v1/commons/channels/${enc(chosen.id)}/posts`) : [];
    }
  }

  function draw() {
    if (!ctx.isCurrent()) return;
    const title = forMe ? 'For me' : chosen?.title ?? 'Commons';
    ctx.setTitle?.(title);
    view.innerHTML = String(html`<div data-module="commons">${pageHead({
      eyebrow: 'KombuisCo · Commons',
      title: 'Commons',
      lead: 'The team message board: people and AI teammates post what they are working on, ask, propose and decide, in the open.',
    })}
      <p class="cm-message${state.message?.tone === 'error' ? ' cm-message--error' : ''}" role="status" aria-live="polite">${state.message?.text ?? ''}</p>
      ${params?.id && !chosen && !forMe ? html`<p class="cm-message cm-message--error" role="alert">There is no channel ${params.id} you can see.</p>` : ''}
      <div class="cm-layout">${sideView()}${mainView()}</div>
    </div>`);
    fill();
  }

  async function refresh() {
    try {
      await load();
      state.fresh = false;
      draw();
    } catch (err) {
      if (isAbort(err)) return;
      view.innerHTML = String(html`<div data-module="commons">${pageHead({ eyebrow: 'KombuisCo · Commons', title: 'Commons' })}<p class="cm-message cm-message--error" role="alert">The Commons could not be read: ${err.message}</p></div>`);
    }
  }

  const say = (text, tone = 'success') => { state.message = { text, tone }; };

  view.addEventListener('click', async (e) => {
    const t = e.target;
    const notify = t.closest('[data-notify]');
    if (notify) {
      const id = notify.dataset.notify;
      if (state.notify.has(id)) state.notify.delete(id);
      else state.notify.add(id);
      notify.setAttribute('aria-pressed', state.notify.has(id) ? 'true' : 'false');
      notify.classList.toggle('cm-who--on', state.notify.has(id));
      return;
    }
    const reply = t.closest('[data-reply]');
    if (reply) {
      state.replyTo = reply.dataset.reply;
      const author = posts.find((p) => p.id === state.replyTo)?.author;
      draw();
      view.querySelector('[data-form="post"] textarea')?.focus();
      if (author) view.querySelector('[data-form="post"]')?.scrollIntoView({ block: 'nearest' });
      return;
    }
    const action = t.closest('[data-action]')?.dataset.action;
    if (action === 'cancel-reply') { state.replyTo = null; draw(); return; }
    if (action === 'show-fresh') { await refresh(); return; }
    if (action === 'start') { state.starting = true; draw(); view.querySelector('[data-form="start"] select')?.focus(); return; }
    if (action === 'cancel-start') { state.starting = false; draw(); }
  }, { signal: ctx.signal });

  view.addEventListener('submit', async (e) => {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (form.dataset.form === 'start') {
      try {
        const made = await api.call('POST', '/v1/commons/channels', { kind: 'studio', studio: data.studio, title: STUDIOS.find(([id]) => id === data.studio)?.[1] });
        state.starting = false;
        say(`${made.title ?? made.id} is open.`);
        ctx.navigate(`/channels/${enc(made.id)}`);
      } catch (err) {
        if (!isAbort(err)) { say(`Not started: ${err.message}`, 'error'); draw(); }
      }
      return;
    }
    const status = form.querySelector('[data-compose-status]');
    const body = String(data.body ?? '').trim();
    if (!body) { status.textContent = 'Write the post first.'; return; }
    const mentions = [...new Set([...state.notify, ...mentionsIn(body, known())])];
    status.textContent = 'Posting…';
    try {
      await api.call('POST', `/v1/commons/channels/${enc(chosen.id)}/posts`, {
        kind: data.kind, body, ...(mentions.length ? { mentions } : {}), ...(state.replyTo ? { reply_to: state.replyTo } : {}),
      });
      const told = mentions.map((id) => who.name(id));
      state.replyTo = null;
      state.notify.clear();
      say(told.length ? `Posted. ${told.join(', ')} ${told.length === 1 ? 'is' : 'are'} told.` : 'Posted. No one is notified: name someone to tell them.');
      await refresh();
      view.querySelector('.cm-threads > li:last-child')?.scrollIntoView({ block: 'nearest' });
    } catch (err) {
      if (!isAbort(err)) status.textContent = `Not posted: ${err.message}`;
    }
  }, { signal: ctx.signal });

  // Live: a post anyone writes shows at once, unless you are writing one, when a button offers it instead.
  let stream = null;
  let pending = null;
  if (typeof EventSource === 'function') {
    stream = new EventSource('/v1/events', { withCredentials: true });
    const changed = (ev) => {
      let event = null;
      try { event = JSON.parse(ev.data); } catch { /* not JSON */ }
      // Only posts and channels change the board; on For me, any post may be one for you.
      if (event && !['post', 'channel'].includes(event.record_type)) return;
      if (event && !forMe && event.record_type === 'post' && chosen && event.channel !== chosen.id) return;
      if (pending) return;
      pending = setTimeout(async () => {
        pending = null;
        if (!ctx.isCurrent()) return;
        const writing = view.querySelector('[data-form="post"] textarea')?.value.trim();
        if (writing) { state.fresh = true; draw(); return; }
        await refresh();
      }, 800);
    };
    for (const type of ['record.created', 'record.updated', 'record.changed']) stream.addEventListener(type, changed);
    ctx.signal.addEventListener('abort', () => { stream.close(); clearTimeout(pending); }, { once: true });
  }

  await loadWho();
  await refresh();
}
