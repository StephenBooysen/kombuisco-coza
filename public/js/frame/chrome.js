// The frame's chrome as HTML (K08): the rail of studios, the studio's sidebar, the top bar, the user menu. Pure
// functions over GET /api/v1/shell (the rail and the words come from the data folder: shell.yaml, copy.yaml), so the
// tests can call them in Node. Every value is escaped by the UI kit's html tag; icons are trusted SVG.
import { html, raw } from '/ui/js/html.js';
import { icon as kitIcon, ICONS as KIT_ICONS } from '/ui/js/icons.js';
import { initials } from '/ui/js/format.js';
import { renderNav, renderStatusCard } from '/ui/js/shell.js';
import { ICONS as KR_ICONS, icon as krIcon } from '/kombuisco/icons.js';
import { sectionsOf, itemBadge, groupBadge } from './model.js';

/** An icon by name from Kombuis's set, else the UI kit's (the apps' nav rows name the kit's icons). */
export function anyIcon(name, { size = 18 } = {}) {
  if (KR_ICONS[name]) return raw(krIcon(name, { size }));
  return kitIcon(KIT_ICONS.includes(name) ? name : 'dot', { size });
}

const badge = (n, t) => (n > 0 ? html`<span class="kf-badge">${n > 99 ? '99+' : n}<span class="visually-hidden"> ${t('frame.needs_you.count', { n })}</span></span>` : '');
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';

/** The rail: the brand's mark (Home), then one entry per studio group, in the file's order. */
export function renderRail({ rail, brand, current, status, t }) {
  const items = rail.map((g) => {
    const n = groupBadge(g, status);
    return html`<li class="kf-rail__li${g.divider ? ' kf-rail__li--divider' : ''}"><a class="kf-rail__item rail__item" href="${g.href}" data-group="${g.key}"${g.key === current ? html` aria-current="page"` : ''}><span class="kf-rail__icon">${anyIcon(g.icon, { size: 22 })}${badge(n, t)}</span><span class="kf-rail__label">${g.label}</span></a></li>`;
  });
  return html`<a class="kf-rail__logo" href="/" aria-label="${brand.name}"><img src="${brand.logo}" alt="" width="34" height="34"></a><ul class="kf-rail__list" role="list">${items}</ul><button class="kf-rail__search" type="button" data-action="search" aria-label="${t('frame.search.open')}">${anyIcon('search', { size: 20 })}</button>`;
}

const STATE_KEY = { 'not-installed': 'not_installed', unavailable: 'unavailable', 'not-running-here': 'not_running_here' };

function itemHtml(item, { currentKey, status, t }) {
  const n = itemBadge(item, status);
  const state = STATE_KEY[item.state] ? html`<span class="kf-nav__state">${t(`frame.states.${STATE_KEY[item.state]}`)}</span>` : '';
  return html`<a class="nav__item kf-nav__item" href="${item.href}" data-nav="${item.nav ?? ''}" data-item="${item.key}"${item.key === currentKey ? html` aria-current="page"` : ''}><span class="nav__label">${anyIcon(item.icon)}<span class="kf-nav__text">${item.label}</span></span>${state}${n ? html`<span class="nav__badge kf-badge">${n}<span class="visually-hidden"> ${t('frame.needs_you.count', { n })}</span></span>` : ''}</a>`;
}

/** A studio's items, under their section headings when the file gives them. */
export function renderStudioNav(group, { currentKey, status, t }) {
  const blocks = sectionsOf(group.items).map((s, i) => {
    const rows = s.items.map((item) => itemHtml(item, { currentKey, status, t }));
    if (!s.name) return html`<div class="kf-nav__section">${rows}</div>`;
    const id = `kf-sec-${slug(group.key)}-${i}`;
    return html`<div class="kf-nav__section" role="group" aria-labelledby="${id}"><div class="kf-nav__heading" id="${id}">${s.name}</div>${rows}</div>`;
  });
  return html`<nav class="nav kf-nav" aria-label="${t('frame.studio_nav', { studio: group.title })}">${blocks}</nav>`;
}

/**
 * The portfolio switcher (owner decision, 2026-12-08): a portfolio holds the products, objectives and epics, so the choice
 * is a portfolio, the person's choice selected. The list is Product Studio's (GET /api/v1/shell/portfolios).
 */
export function renderPortfolioSwitcher({ portfolios, selected, t }) {
  if (portfolios === null) return html`<div class="kf-portfolio kf-portfolio--loading" aria-hidden="true"></div>`;
  if (!portfolios.length) {
    return html`<div class="kf-portfolio kf-portfolio--none"><span class="kf-portfolio__label">${t('frame.portfolio.label')}</span><span class="kf-portfolio__name">${t('frame.portfolio.none')}</span><span class="kf-portfolio__hint">${t('frame.portfolio.none_hint')}</span></div>`;
  }
  const chosen = portfolios.find((p) => p.id === selected) ?? null;
  const holds = chosen ? html`<span class="kf-portfolio__hint">${t('frame.portfolio.holds', { products: chosen.products.length, streams: chosen.valueStreams.length })}</span>` : '';
  return html`<label class="kf-portfolio"><span class="kf-portfolio__label">${t('frame.portfolio.label')}</span><select class="kf-portfolio__select" data-portfolio>
    <option value=""${chosen ? '' : html` selected`}>${t('frame.portfolio.all')}</option>
    ${portfolios.map((p) => html`<option value="${p.id}"${p.id === chosen?.id ? html` selected` : ''}>${p.name}</option>`)}
  </select>${holds}</label>`;
}

/** The factory's card: its state, today's spend and Stop all runs (kr-budget-card), or why there is none. */
export function renderBudget({ frame, t }) {
  const f = frame?.factory;
  if (!f) return frame ? html`<p class="kf-side__note">${t('frame.budget.no_factory')}</p>` : '';
  return html`<kr-budget-card class="kf-budget" state="${f.state}" spent="${f.spent}" budget="${f.budget ?? 0}" label="${t('frame.budget.label')}"${f.canStop ? '' : html` readonly`}></kr-budget-card>`;
}

/** A work role by its name in work-roles.yaml (the shell sends it); the key only if the file has no name for it. */
const ROLE_NAME = (person) => person.workRoleName || person.workRole || '';

/** The person at the foot of the sidebar: who they are, their menu (theme, density) and Sign out. */
export function renderPerson({ person, csrf, t, workRoleLabel = ROLE_NAME }) {
  const role = [workRoleLabel(person), person.accessRole].filter(Boolean).join(' · ');
  return html`<div class="person kf-person"><button class="kf-person__btn" type="button" data-action="user-menu" aria-haspopup="true" aria-expanded="false" aria-controls="kf-user-menu"><span class="avatar" aria-hidden="true">${initials(person.name)}</span><span class="person__who"><span class="person__name">${person.name}</span><span class="person__role">${role}</span></span></button><form method="post" action="/logout" class="person__form"><input type="hidden" name="_csrf" value="${csrf}"><button class="person__out" type="submit" title="${t('frame.user.sign_out')}" data-reload>${kitIcon('out', { size: 18 })}<span class="visually-hidden">${t('frame.user.sign_out')}</span></button></form></div>`;
}

/** The user menu: theme and density as radio groups (R4.2). */
export function renderUserMenu({ prefs, t }) {
  const radio = (name, value, label) => html`<label class="kf-menu__opt"><input type="radio" name="${name}" value="${value}"${prefs[name] === value ? html` checked` : ''}>${label}</label>`;
  return html`<div class="kf-menu" id="kf-user-menu" role="dialog" aria-label="${t('frame.user.menu')}" hidden>
    <fieldset class="kf-menu__set"><legend>${t('frame.user.theme')}</legend>${radio('theme', 'light', t('frame.user.theme_light'))}${radio('theme', 'dark', t('frame.user.theme_dark'))}${radio('theme', 'system', t('frame.user.theme_system'))}</fieldset>
    <fieldset class="kf-menu__set"><legend>${t('frame.user.density')}</legend>${radio('density', 'comfortable', t('frame.user.density_comfortable'))}${radio('density', 'compact', t('frame.user.density_compact'))}</fieldset>
  </div>`;
}

/**
 * The whole sidebar. On a studio's page: the brand and the studio, the portfolio switcher, the studio's items. On a
 * page no studio lists (development pages, an app the file doesn't name): that app's own navigation.
 */
export function renderSidebar({ group, app, currentKey, appNavKey, status, frame, portfolios, prefs, person, brand, csrf, t }) {
  const head = html`<div class="sidebar__head kf-side__head"><span class="kf-side__brand">${brand.name}</span><span class="sidebar__tag kf-side__tag">${group ? group.title : app?.label ?? ''}</span></div>`;
  const nav = group ? renderStudioNav(group, { currentKey, status, t }) : app ? renderNav(app, { currentKey: appNavKey, badges: status?.[app.name]?.badges }) : '';
  const pinned = app && status?.[app.name]?.card?.pinned ? renderStatusCard(status[app.name].card) : '';
  return html`${head}${renderPortfolioSwitcher({ portfolios, selected: prefs.portfolio, t })}${nav}<div class="sidebar__foot kf-side__foot">${pinned}${renderBudget({ frame, t })}${renderPerson({ person, csrf, t })}</div>`;
}

/** The top bar: search (Ctrl K), Needs you, notifications; at side-panel width also the person's menu. */
export function renderTopbar({ needsYou, unread, person, t }) {
  return html`<button class="kf-search-btn" type="button" data-action="search" aria-keyshortcuts="Control+K Meta+K">${anyIcon('search', { size: 18 })}<span class="kf-search-btn__text">${t('frame.search.placeholder')}</span><kbd class="kf-kbd">${t('frame.search.shortcut')}</kbd></button>
    <a class="kf-needs${needsYou ? ' kf-needs--on' : ''}" href="/home/approvals" data-needs-you>${anyIcon('hand', { size: 18 })}<span class="kf-needs__text">${t('frame.needs_you.label')}</span>${needsYou ? html`<span class="kf-badge">${needsYou}</span>` : ''}<span class="visually-hidden">${needsYou ? t('frame.needs_you.count', { n: needsYou }) : t('frame.needs_you.none')}</span></a>
    <button class="kf-bell" type="button" data-action="notices" aria-haspopup="dialog" aria-expanded="false" aria-controls="kf-notices">${anyIcon('bell', { size: 20 })}<span class="visually-hidden">${t('frame.notifications.open')}${unread ? ` · ${t('frame.notifications.unread', { n: unread })}` : ''}</span>${unread ? html`<span class="kf-dot" aria-hidden="true"></span>` : ''}</button>
    <button class="kf-top__me" type="button" data-action="user-menu" aria-haspopup="true" aria-expanded="false" aria-controls="kf-user-menu"><span class="avatar" aria-hidden="true">${initials(person.name)}</span><span class="visually-hidden">${t('frame.user.menu')}</span></button>`;
}
