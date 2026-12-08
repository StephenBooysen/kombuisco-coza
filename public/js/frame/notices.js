// The notification centre (K08, R2.4): what was sent to this person (the host's notices) and the Commons posts that
// name them (GET /v1/commons/posts?notify=me), newest first. Opened from the bell; "new" means newer than when this
// person last opened it in this browser. Live: the frame refreshes the count when events arrive.
import { html } from '/ui/js/html.js';
import { createApi } from '/ui/js/api.js';
import { POST_TYPES } from '/kombuisco/lib/vocab.js';
import { v1get } from './v1.js';
import { anyIcon } from './chrome.js';

const SEEN = (personId) => `kombuis.notices.seen.${personId}`;
const hostApi = createApi('/api/v1');

/** The two feeds as one list: { id, at, icon, title, text, href } newest first. */
export function mergeNotices({ notices = [], posts = [], t }) {
  const fromNotices = notices.map((n) => ({ id: n.id, at: n.at, icon: 'bell', title: n.title, text: n.text ?? '', href: n.href ?? n.link ?? null }));
  const fromPosts = posts.map((p) => ({
    id: p.id,
    at: p.created_at ?? p.updated_at,
    icon: POST_TYPES[p.kind]?.icon ?? 'commons',
    title: `${POST_TYPES[p.kind]?.label ?? p.kind ?? ''} · ${p.author ?? ''}`.replace(/^ · | · $/g, ''),
    text: p.title ?? '',
    href: p.channel ? `/commons/channels/${encodeURIComponent(p.channel)}` : '/commons/for-me',
  }));
  return [...fromNotices, ...fromPosts].filter((n) => n.at).sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

export function renderNotices({ items, state, seen, t }) {
  const body = state === 'loading' ? html`<p class="kf-notices__note" role="status">${t('frame.loading')}</p>`
    : state === 'error' ? html`<p class="kf-notices__note" role="alert">${t('frame.notifications.failed')}</p>`
      : !items.length ? html`<p class="kf-notices__note">${t('frame.notifications.empty')}</p>`
        : html`<ul class="kf-notices__list" role="list">${items.map((n) => html`<li class="kf-note${seen && String(n.at) > seen ? ' kf-note--new' : ''}"><span class="kf-note__icon">${anyIcon(n.icon, { size: 18 })}</span><span class="kf-note__body"><strong class="kf-note__title">${n.title}</strong>${n.text ? html`<span class="kf-note__text">${n.text}</span>` : ''}${n.href ? html`<a class="kf-note__open" href="${n.href}">${t('frame.notifications.open_item')}</a>` : ''}</span></li>`)}</ul>`;
  return html`<div class="kf-notices__head"><h2 class="kf-notices__title" id="kf-notices-title">${t('frame.notifications.title')}</h2><a class="kf-notices__all" href="/commons/for-me">${t('frame.notifications.all')}</a></div>${body}`;
}

export function createNotices({ host, personId, t, onUnread }) {
  host.innerHTML = '<div class="kf-notices" id="kf-notices" role="dialog" aria-labelledby="kf-notices-title" hidden></div>';
  const panel = host.querySelector('#kf-notices');
  let items = [];
  let opener = null;
  const seen = () => { try { return localStorage.getItem(SEEN(personId)) ?? ''; } catch { return ''; } };

  async function load() {
    const [notices, posts] = await Promise.all([
      hostApi.get('shell/notices').then((r) => r.items ?? []),
      v1get('commons/posts', { query: { notify: 'me', limit: 20 } }).then((r) => r.items ?? []).catch(() => []),
    ]);
    items = mergeNotices({ notices, posts, t });
    const since = seen();
    onUnread(items.filter((n) => String(n.at) > since).length);
    return items;
  }

  async function open(button) {
    opener = button;
    const since = seen();
    panel.hidden = false;
    button?.setAttribute('aria-expanded', 'true');
    panel.innerHTML = String(renderNotices({ items, state: 'loading', seen: since, t }));
    try {
      await load();
      panel.innerHTML = String(renderNotices({ items, state: 'done', seen: since, t }));
    } catch {
      panel.innerHTML = String(renderNotices({ items, state: 'error', seen: since, t }));
    }
    try { localStorage.setItem(SEEN(personId), new Date().toISOString()); } catch { /* the dot stays */ }
    onUnread(0);
    panel.querySelector('h2')?.setAttribute('tabindex', '-1');
    panel.querySelector('h2')?.focus();
  }

  function close({ restore = true } = {}) {
    if (panel.hidden) return;
    panel.hidden = true;
    for (const b of document.querySelectorAll('[aria-controls="kf-notices"]')) b.setAttribute('aria-expanded', 'false');
    // The top bar is drawn again when the unread count changes: give focus to the bell that is there now.
    if (restore) (opener?.isConnected ? opener : document.querySelector('#noobly-topbar [aria-controls="kf-notices"]'))?.focus();
  }

  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  panel.addEventListener('click', (e) => { if (e.target.closest('a[href]')) close({ restore: false }); });
  document.addEventListener('pointerdown', (e) => {
    if (!panel.hidden && !panel.contains(e.target) && !e.target.closest?.('[data-action="notices"]')) close({ restore: false });
  });

  return { open, close, refresh: () => load().catch(() => {}), get isOpen() { return !panel.hidden; } };
}
