// Ctrl K (K08, R2.2): one search for records, people and teammates over the factory core's BM25 index
// (GET /v1/search, grouped by type). A modal dialog with a combobox: arrows move through the hits, Enter opens one,
// Escape closes. A record opens on its record page; a person on theirs.
import { html } from '/ui/js/html.js';
import { v1get } from './v1.js';
import { anyIcon } from './chrome.js';

const TYPE_ICON = { person: 'person', teammate: 'teammates', product: 'product', epic: 'epic', idea: 'star', story: 'document', task: 'check', defect: 'bug', gate: 'gate', channel: 'commons', post: 'commons', run: 'activity' };

/** Where a hit opens. */
const PAGE_OF = { person: 'people', gate: 'gates' };
export const hrefOf = (hit) => `/home/${PAGE_OF[hit.type] ?? 'records'}/${encodeURIComponent(hit.id)}`;

/** The dialog's results as HTML: one group per type, each hit an option. Pure, for the tests. */
export function renderResults({ q, groups, state, t }) {
  if (state === 'idle') return html`<p class="kf-sr__note">${t('frame.search.hint')}</p>`;
  if (state === 'loading') return html`<p class="kf-sr__note" role="status">${t('frame.search.searching')}</p>`;
  if (state === 'error') return html`<p class="kf-sr__note" role="alert">${t('frame.search.failed')}</p>`;
  if (!groups.length) return html`<p class="kf-sr__note" role="status">${t('frame.search.none', { q })}</p>`;
  let n = 0;
  return html`<div class="kf-sr__list" role="listbox" id="kf-search-list" aria-label="${t('frame.search.title')}">${groups.map((g) => {
    const typeKey = `frame.search.types.${g.type}`;
    const label = t(typeKey) === typeKey ? t('frame.search.types.other') : t(typeKey);
    return html`<div class="kf-sr__group" role="group" aria-labelledby="kf-sr-h-${g.type}"><div class="kf-sr__head" id="kf-sr-h-${g.type}" role="presentation">${label}<span class="kf-sr__count">${g.total}</span></div>${g.items.map((hit) => {
      const id = `kf-sr-${n++}`;
      return html`<a class="kf-sr__hit" role="option" id="${id}" href="${hrefOf(hit)}" aria-selected="false" tabindex="-1">${anyIcon(TYPE_ICON[hit.type] ?? 'document', { size: 18 })}<span class="kf-sr__id">${hit.type === 'person' ? '' : hit.id}</span><span class="kf-sr__title">${hit.title ?? hit.name ?? hit.id}</span>${hit.work_role ? html`<span class="kf-sr__meta">${hit.work_role}</span>` : hit.status ? html`<span class="kf-sr__meta">${hit.status}</span>` : ''}</a>`;
    })}</div>`;
  })}</div>`;
}

export function createSearch({ host, t, navigate }) {
  host.innerHTML = String(html`<dialog class="kf-search" id="kf-search" aria-labelledby="kf-search-title">
    <form method="dialog" class="kf-search__form" role="search">
      <h2 class="visually-hidden" id="kf-search-title">${t('frame.search.title')}</h2>
      <label class="kf-search__field">${anyIcon('search', { size: 20 })}<span class="visually-hidden">${t('frame.search.placeholder')}</span>
        <input class="kf-search__input" type="search" autocomplete="off" spellcheck="false" placeholder="${t('frame.search.placeholder')}" role="combobox" aria-expanded="false" aria-controls="kf-search-list" aria-autocomplete="list"></label>
      <button class="kf-search__close" type="submit" value="close">${anyIcon('x', { size: 18 })}<span class="visually-hidden">${t('frame.search.close')}</span></button>
    </form>
    <div class="kf-search__results" aria-live="polite"></div>
  </dialog>`);
  const dialog = host.querySelector('dialog');
  const input = dialog.querySelector('input');
  const results = dialog.querySelector('.kf-search__results');
  let timer = null;
  let asked = 0;
  let active = -1;
  let opener = null;

  const options = () => [...results.querySelectorAll('[role="option"]')];
  function setActive(i) {
    const all = options();
    if (!all.length) { active = -1; input.removeAttribute('aria-activedescendant'); return; }
    active = (i + all.length) % all.length;
    all.forEach((o, k) => o.setAttribute('aria-selected', k === active ? 'true' : 'false'));
    input.setAttribute('aria-activedescendant', all[active].id);
    all[active].scrollIntoView({ block: 'nearest' });
  }
  function show(state, groups = [], q = '') {
    results.innerHTML = String(renderResults({ q, groups, state, t }));
    input.setAttribute('aria-expanded', state === 'done' && groups.length ? 'true' : 'false');
    active = -1;
    input.removeAttribute('aria-activedescendant');
  }
  async function run(q) {
    const mine = ++asked;
    if (!q.trim()) return show('idle');
    show('loading');
    try {
      const body = await v1get('search', { query: { q, limit: 1, per_group: 5 } });
      if (mine === asked) show('done', body.groups ?? [], q);
    } catch {
      if (mine === asked) show('error');
    }
  }
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => run(input.value), 160);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    // A search field would spend the first Escape clearing itself: here Escape closes, as everywhere in the frame.
    else if (e.key === 'Escape') { e.preventDefault(); dialog.close(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const target = options()[active >= 0 ? active : 0];
      if (target) go(target.getAttribute('href'));
      else run(input.value);
    }
  });
  results.addEventListener('click', (e) => {
    const hit = e.target.closest('[role="option"]');
    if (!hit || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    go(hit.getAttribute('href'));
  });
  dialog.addEventListener('close', () => opener?.focus?.());
  function go(href) {
    opener = null;
    dialog.close();
    navigate(href);
  }
  function open() {
    if (dialog.open) return;
    opener = document.activeElement;
    dialog.showModal();
    input.select();
    if (!input.value) show('idle');
  }
  return { open, close: () => dialog.close(), get isOpen() { return dialog.open; }, toggle: () => (dialog.open ? dialog.close() : open()) };
}
