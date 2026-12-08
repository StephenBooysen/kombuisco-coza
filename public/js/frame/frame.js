// Kombuis's frame (K08; the host owns it, as the hosted-app contract says). It draws the rail of studios, the studio's sidebar and the top bar
// from GET /api/v1/shell (the rail and the words from the data folder: shell.yaml and copy.yaml; the name from the
// brand), then routes every URL client-side as the UI kit's frame did: it picks the app by the longest mount path,
// imports the app's UI module on first use, matches one of its routes and renders that page into the content area.
// Switching pages never reloads. Pages get the same ctx as before, plus the portfolio chosen in the switcher.
import { html } from '/ui/js/html.js';
import { createApi, csrfToken, ApiError } from '/ui/js/api.js';
import { createSse } from '/ui/js/sse.js';
import { appFor, matchRoute, relativePath, fullPath, resolveAsset } from '/ui/js/router.js';
import { renderChatDock } from '/ui/js/shell.js';
import { mountChat, scopeKey } from '/ui/js/chat.js';
import { notice, button } from '/ui/js/components/index.js';
import '/kombuisco/components/index.js';
import { groupOf, currentItem, wordsFor, themeOf } from './model.js';
import { renderRail, renderSidebar, renderTopbar, renderUserMenu } from './chrome.js';
import { readPrefs, writePrefs } from './prefs.js';
import { createSearch } from './search.js';
import { createNotices } from './notices.js';
import { v1get } from './v1.js';

const STATUS_EVERY_MS = 60_000;
const STATUS_AFTER_EVENT_MS = 3000;
const SKIP_PREFIXES = ['/api/', '/services', '/ui/', '/login', '/logout', '/healthz', '/v1/'];

const $ = (id) => document.getElementById(id);
const hostApi = createApi('/api/v1');
const state = {
  person: null,
  brand: { name: '', logo: '', favicon: '' },
  apps: [],
  rail: [],
  permissions: new Set(),
  status: {},
  frame: null, // GET /api/v1/shell/frame: the factory's card and what waits on this person
  needsYou: 0,
  unread: 0,
  portfolios: null, // null while loading
  prefs: { theme: 'light', density: 'comfortable', portfolio: null },
  modules: new Map(),
  current: null, // { app, route, page, controller, token }
  where: null, // { app, nav, pathname }: what the sidebar shows
  path: null,
  token: 0,
  sse: null,
  features: {},
  chat: null,
  chatScoped: false,
  t: (key) => key,
  search: null,
  notices: null,
  portfolioListeners: new Set(),
};
const t = (key, vars) => state.t(key, vars);

// ---------------------------------------------------------------------------- boot

async function boot() {
  let shell;
  try {
    shell = await hostApi.get('shell');
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      location.assign(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    $('noobly-content').innerHTML = String(notice({ title: document.title, text: err.message, tone: 'error', headingLevel: 1 }));
    return;
  }
  state.person = shell.person;
  state.brand = shell.brand ?? state.brand;
  state.t = wordsFor(shell.copy ?? {}, state.brand);
  state.apps = shell.apps.filter((a) => !a.apiOnly);
  state.rail = shell.rail ?? [];
  state.permissions = new Set(shell.permissions ?? []);
  state.sse = createSse({ enabled: Boolean(shell.features?.events) });
  state.features = shell.features ?? {};
  state.prefs = readPrefs(state.person.id);
  applyLook();
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', applyLook);

  $('noobly-rail').setAttribute('aria-label', t('frame.rail_label'));
  document.querySelector('.skip-link')?.replaceChildren(t('frame.skip'));
  const overlay = $('noobly-overlay');
  overlay.innerHTML = '<div data-slot="search"></div><div data-slot="notices"></div><div data-slot="menu"></div>';
  state.search = createSearch({ host: overlay.querySelector('[data-slot="search"]'), t, navigate });
  state.notices = createNotices({ host: overlay.querySelector('[data-slot="notices"]'), personId: state.person.id, t, onUnread: (n) => { state.unread = n; drawTopbar(); } });
  drawUserMenu();

  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  document.addEventListener('change', onChange);
  document.addEventListener('kr-kill', () => factorySwitch('stop'));
  document.addEventListener('kr-resume', () => factorySwitch('resume'));
  window.addEventListener('popstate', () => {
    if (location.pathname !== state.path) route(location.pathname, { focus: true });
  });
  drawTopbar();
  await route(location.pathname, { focus: false });
  loadPortfolios();
  refreshStatus();
  state.notices.refresh();
  setInterval(refreshStatus, STATUS_EVERY_MS);
  let pending = null;
  let last = 0;
  const soon = () => {
    clearTimeout(pending);
    pending = setTimeout(() => {
      last = Date.now();
      refreshStatus();
      state.notices.refresh();
    }, Math.max(400, last + STATUS_AFTER_EVENT_MS - Date.now()));
  };
  state.sse.on('*', soon);
  followFactory(soon);
}

/**
 * The factory's own events (R2.4, D7): a Commons post or a gate written anywhere refreshes the notification centre and
 * Needs you. The stream sends only what this person may see (GET /v1/events), and reconnects by itself.
 */
function followFactory(onChange) {
  if (!globalThis.EventSource) return;
  const stream = new EventSource('/v1/events');
  const relevant = (e) => {
    try { return ['post', 'gate'].includes(JSON.parse(e.data).record_type); } catch { return false; }
  };
  for (const type of ['record.created', 'record.updated', 'record.changed']) stream.addEventListener(type, (e) => { if (relevant(e)) onChange(); });
  window.addEventListener('pagehide', () => stream.close(), { once: true });
}

/** Theme and density on the root element (R4.2): the tokens do the rest. */
function applyLook() {
  const root = document.documentElement;
  root.dataset.theme = themeOf(state.prefs.theme, window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  root.dataset.density = state.prefs.density;
}

// ---------------------------------------------------------------------------- input

function onClick(event) {
  const action = event.target.closest?.('[data-action]');
  if (action && !event.defaultPrevented && (action.closest('#noobly-rail, #noobly-topbar, #noobly-sidebar'))) {
    const name = action.dataset.action;
    if (name === 'search') { event.preventDefault(); state.search.open(); return; }
    if (name === 'notices') { event.preventDefault(); state.notices.isOpen ? state.notices.close() : state.notices.open(action); return; }
    if (name === 'user-menu') { event.preventDefault(); toggleMenu(action); return; }
  }
  if (!event.target.closest?.('#kf-user-menu, [data-action="user-menu"]')) closeMenu(false);
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest?.('a[href]');
  if (!link || link.target || link.hasAttribute('download') || link.hasAttribute('data-reload')) return;
  const url = new URL(link.href, location.href);
  if (url.hash && url.pathname === location.pathname && url.search === location.search) return;
  if (url.origin !== location.origin || SKIP_PREFIXES.some((p) => url.pathname.startsWith(p))) return;
  if (!appFor(state.apps, url.pathname)) return;
  event.preventDefault();
  navigate(url.pathname + url.search + url.hash);
}

function onKey(event) {
  if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    state.search.toggle();
    return;
  }
  if (event.key === 'Escape' && !$('kf-user-menu')?.hidden) closeMenu(true);
}

function onChange(event) {
  const el = event.target;
  if (el.matches?.('[data-portfolio]')) return choosePortfolio(el.value || null);
  if (el.closest?.('#kf-user-menu') && el.name in state.prefs) {
    state.prefs = { ...state.prefs, [el.name]: el.value };
    writePrefs(state.person.id, state.prefs);
    applyLook();
  }
}

let menuOpener = null;
function toggleMenu(buttonEl) {
  const menu = $('kf-user-menu');
  if (!menu.hidden) return closeMenu(true);
  menuOpener = buttonEl;
  menu.hidden = false;
  const r = buttonEl.getBoundingClientRect();
  menu.style.setProperty('--kf-menu-x', `${Math.max(8, Math.min(r.left, window.innerWidth - 280))}px`);
  menu.style.setProperty('--kf-menu-y', `${r.bottom + 8 > window.innerHeight - 260 ? Math.max(8, r.top - 270) : r.bottom + 8}px`);
  buttonEl.setAttribute('aria-expanded', 'true');
  menu.querySelector('input:checked, input')?.focus();
}
function closeMenu(restore) {
  const menu = $('kf-user-menu');
  if (!menu || menu.hidden) return;
  menu.hidden = true;
  for (const b of document.querySelectorAll('[aria-controls="kf-user-menu"]')) b.setAttribute('aria-expanded', 'false');
  // The sidebar and the top bar may have been drawn again since: the first visible button for the menu takes focus.
  const visible = [...document.querySelectorAll('[aria-controls="kf-user-menu"]')].find((b) => b.offsetParent !== null);
  if (restore) (menuOpener?.isConnected ? menuOpener : visible)?.focus();
}

function drawUserMenu() {
  $('noobly-overlay').querySelector('[data-slot="menu"]').innerHTML = String(renderUserMenu({ prefs: state.prefs, t }));
}

/** Goes to `path` (absolute) without reloading the page. */
export function navigate(path, { replace = false } = {}) {
  if (path === location.pathname + location.search && !replace) return;
  history[replace ? 'replaceState' : 'pushState']({}, '', path);
  route(new URL(path, location.href).pathname, { focus: true });
}

// ---------------------------------------------------------------------------- the portfolio switcher (R2.3)
// A portfolio holds the products, objectives and epics, so the frame's choice is a portfolio (owner decision, 2026-12-08).

const chosenPortfolio = () => state.portfolios?.find((p) => p.id === state.prefs.portfolio) ?? null;

async function loadPortfolios() {
  try {
    state.portfolios = (await hostApi.get('shell/portfolios')).items ?? [];
  } catch {
    state.portfolios = [];
  }
  if (state.prefs.portfolio && !chosenPortfolio()) state.prefs = { ...state.prefs, portfolio: null };
  drawSidebar();
}

function choosePortfolio(id) {
  state.prefs = { ...state.prefs, portfolio: id };
  writePrefs(state.person.id, state.prefs);
  const chosen = chosenPortfolio();
  $('noobly-announce').textContent = chosen ? t('frame.portfolio.switched', { portfolio: chosen.name }) : t('frame.portfolio.all');
  for (const fn of state.portfolioListeners) fn(chosen);
  window.dispatchEvent(new CustomEvent('kombuis:portfolio', { detail: { portfolio: chosen } }));
  drawSidebar();
}

// ---------------------------------------------------------------------------- the factory's card

async function factorySwitch(which) {
  const f = state.frame?.factory;
  if (!f) return;
  try {
    await fetch(which === 'stop' ? f.stop : f.resume, { method: 'POST', credentials: 'same-origin', headers: { 'X-CSRF-Token': csrfToken(), Accept: 'application/json' } })
      .then(async (res) => { if (!res.ok) throw new Error((await res.json().catch(() => null))?.error?.message ?? `${res.status}`); });
  } catch (err) {
    $('noobly-announce').textContent = t(which === 'stop' ? 'frame.budget.stop_failed' : 'frame.budget.resume_failed', { reason: err.message });
  }
  refreshStatus();
}

// ---------------------------------------------------------------------------- routing

async function route(pathname, { focus = true, retry = 0 } = {}) {
  const token = ++state.token;
  state.path = pathname;
  const app = appFor(state.apps, pathname);
  leaveCurrentPage();
  const view = $('noobly-content');
  const shellEl = $('noobly-shell');
  shellEl.classList.remove('shell--full');
  view.dataset.module = app?.name ?? '';
  state.chatScoped = false;
  state.where = { app: app?.name ?? null, nav: null, pathname };
  drawChrome();
  closeMenu(false);
  state.notices?.close({ restore: false });

  if (!app) return showNotice({ title: t('frame.pages.not_found'), text: t('frame.pages.not_found_text', { path: pathname }), tone: 'muted' }, t('frame.pages.not_found'), focus);
  if (app.state === 'not-installed') {
    const title = t('frame.pages.not_installed', { app: app.label });
    return showNotice({ title, text: t('frame.pages.not_installed_text', { app: app.label, phase: app.phase ?? 'N' }), tone: 'muted', iconName: app.icon }, app.label, focus);
  }
  if (app.state !== 'ready') {
    return showNotice({ title: t('frame.pages.unavailable', { app: app.label }), text: t('frame.pages.unavailable_text', { app: app.label }), tone: 'error' }, app.label, focus);
  }

  let mod;
  try {
    mod = await loadModule(app, retry);
  } catch (err) {
    console.error(`Kombuis: the ${app.name} module failed to load`, err);
    if (token === state.token) showError(app, pathname, focus, retry);
    return;
  }
  if (token !== state.token) return;

  const rel = relativePath(app.mountPath, pathname);
  const match = matchRoute(mod.routes ?? [], rel);
  if (!match) return showNotice({ title: t('frame.pages.not_found'), text: t('frame.pages.app_not_found_text', { app: app.label, path: pathname }), tone: 'muted' }, app.label, focus);
  if (match.route.redirect) return navigate(fullPath(app.mountPath, match.route.redirect), { replace: true });

  state.where = { app: app.name, nav: match.route.nav ?? null, pathname };
  drawChrome();
  if (match.route.layout === 'full') shellEl.classList.add('shell--full');
  if (match.route.requires && !state.permissions.has(match.route.requires)) {
    return showNotice({ title: t('frame.pages.not_for_role'), text: t('frame.pages.not_for_role_text', { permission: match.route.requires, role: state.person.accessRole }), tone: 'muted' }, match.route.title, focus);
  }

  const controller = new AbortController();
  const ctx = makeCtx(app, controller, token);
  state.current = { app, route: match.route, page: null, controller, token };
  setTitle(match.route.title, app);
  view.innerHTML = String(html`<p class="loading" role="status">${t('frame.loading')}</p>`);
  try {
    const page = await match.route.page();
    if (token !== state.token) return;
    state.current.page = page;
    view.innerHTML = '';
    await page.render(view, { params: match.params, query: new URLSearchParams(location.search), ctx, route: match.route });
  } catch (err) {
    if (token !== state.token || err?.name === 'AbortError') return;
    console.error(`Kombuis: ${app.name} ${pathname} failed`, err);
    showError(app, pathname, focus, retry);
    return;
  }
  if (token !== state.token) return;
  settleChat();
  if (focus) moveFocus(view);
}

function loadModule(app, retry) {
  if (retry || !state.modules.has(app.name)) {
    for (const href of app.ui?.styles ?? []) addStylesheet(resolveAsset(app.mountPath, href));
    const url = resolveAsset(app.mountPath, app.ui.entry) + (retry ? `?retry=${retry}-${Date.now()}` : '');
    const loading = import(url).then(async (mod) => {
      if (typeof mod.init === 'function') await mod.init({ person: state.person, app });
      return mod;
    });
    state.modules.set(app.name, loading);
    loading.catch(() => state.modules.delete(app.name));
  }
  return state.modules.get(app.name);
}

function addStylesheet(href) {
  if (document.querySelector(`link[data-noobly-style="${CSS.escape(href)}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.dataset.nooblyStyle = href;
  // Before the frame's own sheet, so the frame's dark-theme mapping still wins over an app's light defaults.
  document.head.insertBefore(link, document.querySelector('link[href="/css/frame.css"]'));
}

function leaveCurrentPage() {
  const cur = state.current;
  state.current = null;
  if (!cur) return;
  cur.controller.abort();
  try {
    cur.page?.destroy?.();
  } catch (err) {
    console.error('Kombuis: destroy() failed', err);
  }
}

function makeCtx(app, controller, token) {
  const { signal } = controller;
  const apiBase = app.mountPath === '/' ? '/api/v1' : `${app.mountPath}/api/v1`;
  return {
    app: { name: app.name, label: app.label, mountPath: app.mountPath },
    person: state.person,
    brand: state.brand,
    signal,
    api: createApi(apiBase, { signal }),
    hostApi: createApi('/api/v1', { signal }),
    sse: { on: (topic, fn) => state.sse.on(topic, fn, { signal }), enabled: Boolean(state.sse.enabled) },
    can: (permission) => state.permissions.has(permission),
    navigate: (path, { absolute = false, replace = false } = {}) => navigate(absolute ? path : fullPath(app.mountPath, path), { replace }),
    chat: { scope: (scope) => token === state.token && drawChat(scope) },
    setTitle: (text) => token === state.token && setTitle(text, app),
    isCurrent: () => token === state.token && !signal.aborted,
    // K08: the words of copy.yaml, the portfolio chosen in the switcher ({ id, name, products, valueStreams }, or null for
    // all), and a way to follow a change of it.
    t,
    get portfolio() { return chosenPortfolio(); },
    onPortfolio: (fn) => {
      state.portfolioListeners.add(fn);
      signal.addEventListener('abort', () => state.portfolioListeners.delete(fn), { once: true });
    },
    density: () => state.prefs.density,
  };
}

// ---------------------------------------------------------------------------- drawing

function drawChrome() {
  drawRail();
  drawSidebar();
  drawTopbar();
}

function where() {
  const w = state.where ?? { app: null, nav: null, pathname: location.pathname };
  const group = groupOf(state.rail, w);
  return { w, group, item: currentItem(group, w) };
}

function drawRail() {
  const { group } = where();
  $('noobly-rail').innerHTML = String(renderRail({ rail: state.rail, brand: state.brand, current: group?.key ?? null, status: state.status, t }));
}

function drawSidebar() {
  if (!state.person) return;
  const { w, group, item } = where();
  const app = state.apps.find((a) => a.name === w.app) ?? null;
  const side = $('noobly-sidebar');
  // Keep focus on the switcher or the person's button when the sidebar redraws under them.
  const focused = side.contains(document.activeElement) ? (document.activeElement.matches('[data-portfolio]') ? '[data-portfolio]' : document.activeElement.matches('.kf-person__btn') ? '.kf-person__btn' : null) : null;
  side.innerHTML = String(renderSidebar({
    group, app, currentKey: item?.key ?? null, appNavKey: w.nav, status: state.status, frame: state.frame, portfolios: state.portfolios,
    prefs: state.prefs, person: state.person, brand: state.brand, csrf: csrfToken(), t,
  }));
  side.setAttribute('aria-label', t('frame.studio_nav', { studio: group?.title ?? app?.label ?? state.brand.name }));
  if (focused) side.querySelector(focused)?.focus();
}

function drawTopbar() {
  if (!state.person) return;
  const top = $('noobly-topbar');
  const focused = top.contains(document.activeElement) ? document.activeElement.dataset.action ?? (document.activeElement.matches('[data-needs-you]') ? 'needs' : null) : null;
  top.innerHTML = String(renderTopbar({ needsYou: state.needsYou, unread: state.unread, person: state.person, t }));
  if (state.notices?.isOpen) top.querySelector('[data-action="notices"]')?.setAttribute('aria-expanded', 'true');
  if (focused) top.querySelector(focused === 'needs' ? '[data-needs-you]' : `[data-action="${focused}"]`)?.focus();
}

function drawChat(scope) {
  const dock = $('noobly-chat');
  if (!scope) {
    state.chat?.destroy();
    state.chat = null;
    dock.hidden = true;
    dock.innerHTML = '';
    return;
  }
  state.chatScoped = true;
  const key = scopeKey(scope);
  if (state.chat?.key === key) return;
  state.chat?.destroy();
  dock.hidden = false;
  if (!state.features.chat) {
    dock.innerHTML = String(renderChatDock(scope));
    state.chat = { key, destroy() {} };
    return;
  }
  state.chat = mountChat(dock, { scope, person: state.person, can: (permission) => state.permissions.has(permission), sse: state.sse });
}

function settleChat() {
  if (!state.chatScoped) drawChat(null);
}

function setTitle(text, app) {
  document.title = [text, app?.label, state.brand.name].filter(Boolean).filter((v, i, all) => all.indexOf(v) === i).join(' · ');
  $('noobly-announce').textContent = document.title;
}

function showNotice(options, title, focus) {
  settleChat();
  const view = $('noobly-content');
  view.innerHTML = String(notice({ ...options, headingLevel: 1 }));
  setTitle(title, null);
  if (focus) moveFocus(view);
}

function showError(app, pathname, focus, retry) {
  settleChat();
  const view = $('noobly-content');
  view.innerHTML = String(notice({
    title: t('frame.pages.failed', { app: app.label }),
    text: t('frame.pages.failed_text'),
    tone: 'error',
    headingLevel: 1,
    actions: button({ label: t('frame.pages.retry'), kind: 'primary', icon: 'refresh', attrs: { 'data-action': 'retry' } }),
  }));
  setTitle(t('frame.pages.unavailable', { app: app.label }), null);
  view.querySelector('[data-action="retry"]').addEventListener('click', () => route(pathname, { focus: true, retry: retry + 1 }));
  if (focus) moveFocus(view);
}

function moveFocus(view) {
  const target = view.querySelector('h1') ?? view;
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: false });
}

async function refreshStatus() {
  const [status, frame, mine] = await Promise.all([
    hostApi.get('shell/status').catch(() => null),
    hostApi.get('shell/frame').catch(() => null),
    v1get('approvals', { query: { mine: 'true', limit: 1 } }).catch(() => null),
  ]);
  if (status) state.status = status;
  if (frame) state.frame = frame;
  state.needsYou = Number(frame?.waitingOnYou ?? 0) + Number(mine?.total ?? 0);
  drawRail();
  drawSidebar();
  drawTopbar();
}

boot();
