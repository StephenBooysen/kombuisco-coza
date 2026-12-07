// A portfolio's objectives, in its card on the Portfolios page (CHG-018; the Objectives page they had since NooblyJS
// Phase 25b is gone). Each objective with its horizon, progress, strategic themes, key results (measure, start → now,
// target, read from the monitor or typed in, status in words) and what serves it, with any item placed earlier than
// its objective pointed out. A person with `draft` sets one up in the portfolio, adds key results and links items; a
// Product lead (`approve`) moves one between horizons. Objectives in no portfolio get a card of their own.
// Each objective is drawn in three bands (2026-12-07, the owner's request to make its sections distinct): its name
// with its horizon and progress; its key results and what serves it, each in a panel of its own with its action; and
// a footer with the move between horizons (and, for one in no portfolio, where to put it).
// Writes: POST /objectives { portfolio }, PATCH /objectives/:id, POST /objectives/:id/move,
// /objectives/:id/key-results, /objectives/:id/key-results/:kr/readings.
import { html } from '/ui/js/html.js';
import { card, button, statusPill } from '/ui/js/components/index.js';
import { hrefFor } from './lib.js';

const HORIZONS = [['now', 'Now'], ['next', 'Next'], ['later', 'Later']];
const KR_TONE = { met: 'success', behind: 'warning', 'on-the-way': 'info', 'not-measured': 'neutral' };
const ORDER = { now: 0, next: 1, later: 2 };

/** Where a linked item's page is. */
const itemHref = (ctx, id) => hrefFor(ctx, /^PRD-/.test(id) ? `/specs/${id}` : /^IDEA-/.test(id) ? `/business-cases/${id}` : /^FEAT-/.test(id) ? `/features/${id}` : /^PEPIC-/.test(id) ? `/portfolio-epics/${id}` : `/epics/${id}`);

/** The items an objective can be served by: specs, open ideas, features and epics. */
export function linkableItems({ specs = [], ideas = [], catalogue = {}, hierarchy = {} }) {
  return [
    ...specs.map((s) => ({ id: s.id, title: s.title })),
    ...ideas.filter((i) => !['merged', 'closed', 'suggested'].includes(i.status)).map((i) => ({ id: i.id, title: i.title })),
    ...(hierarchy.features ?? catalogue.features ?? []).map((f) => ({ id: f.id, title: f.name })),
    ...(hierarchy.epics ?? catalogue.epics ?? []).map((e) => ({ id: e.id, title: e.name })),
  ];
}

function objectiveRow(o, { ctx, items, footer = '' }) {
  const canDraft = ctx.can('draft');
  const canMove = ctx.can('approve');
  const linked = new Set(o.links.map((l) => l.id));
  const krs = o.keyResults.length
    ? html`<ul class="pf-objective__items" aria-label="${o.id}'s key results">${o.keyResults.map((k) => html`<li class="pf-kr">${statusPill({ text: k.statusText, tone: KR_TONE[k.status] })} <span>${k.text}</span>
        ${canDraft ? (k.source === 'monitor'
    ? button({ label: 'Read again', kind: 'secondary', small: true, attrs: { 'data-obj-action': 'refresh', 'data-id': o.id, 'data-kr': k.id, 'aria-label': `Read again: ${k.measure}, from the monitor` } })
    : html`<form class="pf-inline" data-obj-form="reading" data-id="${o.id}" data-kr="${k.id}"><label>Value today <input name="value" maxlength="40" autocomplete="off" required placeholder="${k.target}"></label>${button({ label: 'Record', type: 'submit', small: true, kind: 'secondary' })}</form>`) : ''}</li>`)}</ul>`
    : html`<p class="muted">None yet. A key result says how you will know ${o.id} is met.</p>`;
  const krForm = canDraft ? html`<details class="pf-details pf-details--button"><summary class="btn btn--secondary btn--small">Add a key result</summary><form class="pf-form pf-form--inline" data-obj-form="kr" data-id="${o.id}">
      <label>Measure <input name="measure" required maxlength="160" autocomplete="off" placeholder="Same-day slots still open at 12:00"></label>
      <div class="pf-form__row"><label>Starts at <input name="start" required maxlength="40" autocomplete="off" placeholder="18%"></label><label>Target <input name="target" required maxlength="40" autocomplete="off" placeholder="30%"></label></div>
      <label>Read from <select name="source"><option value="monitor">The monitor (Operations)</option><option value="typed">Typed in by a person</option></select></label>
      <div class="actions">${button({ label: 'Add the key result', kind: 'secondary', type: 'submit', small: true })}</div></form></details>` : '';
  const serves = html`${o.links.length ? html`<ul class="pf-objective__items">${o.links.map((l) => html`<li><span class="pf-objective__what"><a href="${itemHref(ctx, l.id)}">${l.id} ${l.title}</a>${l.horizonText ? html` <span class="muted">· in ${l.horizonText}</span>` : ''}</span>${l.mismatch ? html` ${statusPill({ text: 'Earlier than its objective', tone: 'warning' })}` : ''}${canDraft ? html` ${button({ label: 'Unlink', kind: 'secondary', small: true, attrs: { 'data-obj-action': 'unlink', 'data-id': o.id, 'data-item': l.id, 'aria-label': `Unlink ${l.id} from ${o.id}` } })}` : ''}</li>`)}</ul>` : html`<p class="muted">Nothing serves it yet. Link the ideas, specs, features or epics that move it.</p>`}
    ${o.mismatches.length ? html`<p class="pf-message pf-message--error">${o.mismatches.join('. ')}.</p>` : ''}
    ${canDraft ? html`<form class="pf-inline" data-obj-form="link" data-id="${o.id}"><label><span class="visually-hidden">Link to ${o.id}</span><select name="target" required><option value="">An idea, spec, feature or epic</option>${items.filter((i) => !linked.has(i.id)).map((i) => html`<option value="${i.id}">${i.id} · ${i.title}</option>`)}</select></label>${button({ label: 'Link', type: 'submit', small: true, kind: 'secondary' })}</form>` : ''}`;
  const move = canMove ? html`<form class="pf-inline pf-inline--row" data-obj-form="move" data-id="${o.id}"><label>Move to <select name="horizon">${HORIZONS.filter(([k]) => k !== o.horizon).map(([k, l]) => html`<option value="${k}">${l}</option>`)}</select></label>${button({ label: 'Move', type: 'submit', small: true, kind: 'secondary' })}</form>` : '';
  const panel = (key, title, body) => html`<div class="pf-objective__panel" role="group" aria-labelledby="${o.id}-${key}">
      <h5 class="pf-objective__label" id="${o.id}-${key}">${title}</h5>${body}</div>`;
  return html`<li class="pf-objective pf-objective--${o.horizon}" id="${o.id}">
    <div class="pf-objective__head">
      <div class="pf-objective__name"><span class="pf-objective__id">${o.id}</span><h4 class="pf-objective__title">${o.title}</h4></div>
      <div class="pf-objective__pills">${statusPill({ text: o.horizonText, tone: 'info', dot: false })}${statusPill({ text: o.progressText, tone: o.keyResults.some((k) => k.status === 'behind') ? 'warning' : 'neutral', dot: false })}</div>
    </div>
    ${o.description ? html`<p class="pf-objective__about">${o.description}</p>` : ''}
    <p class="pf-objective__themes">${o.themes.length ? html`<span class="muted">Works towards</span> ${o.themes.map((t) => html`<span class="pf-tag">${t}</span>`)}` : html`<span class="muted">No strategic theme</span>`}</p>
    <div class="pf-objective__panels">${panel('krs', 'Key results', html`${krs}${krForm}`)}${panel('serves', 'What serves it', serves)}</div>
    ${move || footer ? html`<div class="pf-objective__foot">${move}${footer}</div>` : ''}
  </li>`;
}

function newForm(portfolio, themes) {
  // The summary is drawn as a secondary button (the kit's classes); open, the form shows under it.
  return html`<details class="pf-details pf-details--button"><summary class="btn btn--secondary btn--small">Set an objective for ${portfolio ?? 'no portfolio'}</summary>
    <form class="pf-form pf-form--inline" data-obj-form="new" data-portfolio="${portfolio ?? ''}" aria-label="Set an objective for ${portfolio ?? 'no portfolio'}">
    <label>Objective <input name="title" required maxlength="120" autocomplete="off" placeholder="More same-day orders"></label>
    <label>What it means <span class="pf-hint">optional, a sentence or two</span><textarea name="description" rows="2" maxlength="2000"></textarea></label>
    <fieldset class="pf-labels"><legend>Horizon</legend><div class="pf-labels__row">${HORIZONS.map(([k, l], i) => html`<label class="pf-radio"><input type="radio" name="horizon" value="${k}"${i === 0 ? html` checked` : ''}> ${l}</label>`)}</div></fieldset>
    ${themes.length ? html`<fieldset class="pf-labels"><legend>Strategic themes</legend><div class="pf-labels__row">${themes.map((t) => html`<label class="pf-radio"><input type="checkbox" name="themes" value="${t}"> ${t}</label>`)}</div></fieldset>` : ''}
    <div class="actions">${button({ label: 'Set it', kind: 'secondary', type: 'submit', small: true })}</div>
  </form></details>`;
}

const sorted = (list) => [...list].sort((a, b) => ORDER[a.horizon] - ORDER[b.horizon] || a.id.localeCompare(b.id, 'en', { numeric: true }));

/** A portfolio's objectives, Now first, and the form that sets one there. `themes`: the portfolio's (else all). */
export function objectivesSection(p, objectives, { ctx, items, themes }) {
  const mine = sorted(objectives.filter((o) => String(o.portfolio ?? '').toLowerCase() === p.name.toLowerCase()));
  return html`<div class="pf-stack" aria-label="${p.name}'s objectives"><h3 class="card__title card__title--small pf-section-head">Objectives${mine.length ? html` <span class="pf-count" aria-label="${mine.length} ${mine.length === 1 ? 'objective' : 'objectives'}">${mine.length}</span>` : ''}</h3>
    ${mine.length ? html`<p class="pf-section-hint">Now first, then Next and Later.</p>` : ''}
    ${mine.length ? html`<ul class="pf-stack pf-objectives" role="list">${mine.map((o) => objectiveRow(o, { ctx, items }))}</ul>` : html`<p class="muted">No objectives yet. Say what ${p.name}'s work is for.</p>`}
    ${ctx.can('draft') ? newForm(p.name, themes) : ''}</div>`;
}

/** Objectives that name no portfolio, or one that is gone: a card of their own, each with a way to file it. */
export function unfiledObjectives(objectives, portfolios, { ctx, items }) {
  const names = new Set(portfolios.map((p) => p.name.toLowerCase()));
  const loose = sorted(objectives.filter((o) => !o.portfolio || !names.has(String(o.portfolio).toLowerCase())));
  if (!loose.length) return '';
  const file = (o) => (ctx.can('draft') && portfolios.length ? html`<form class="pf-inline pf-inline--row" data-obj-form="file" data-id="${o.id}"><label>Put in <select name="portfolio">${portfolios.map((p) => html`<option>${p.name}</option>`)}</select></label>${button({ label: 'Put it there', type: 'submit', small: true, kind: 'secondary' })}</form>` : '');
  return card({
    title: 'Objectives in no portfolio',
    body: html`<ul class="pf-stack pf-objectives" role="list">${loose.map((o) => objectiveRow(o, { ctx, items, footer: file(o) }))}</ul>`,
  });
}

/**
 * Wires the objectives' buttons and forms on a page. `run(fn, text)` performs a write, draws the page again and says
 * what happened (the page's own act()).
 */
export function wireObjectives(view, ctx, run) {
  const current = async (id) => ctx.api.get(`objectives/${id}`);
  view.addEventListener('click', (e) => {
    const el = e.target.closest('[data-obj-action]');
    if (!el) return;
    const { objAction: action, id, kr, item } = el.dataset;
    if (action === 'refresh') run(() => ctx.api.post(`objectives/${id}/key-results/${kr}/readings`, { refresh: true }), `${kr} was read again from the monitor.`);
    else if (action === 'unlink') run(async () => ctx.api.patch(`objectives/${id}`, { links: (await current(id)).links.map((l) => l.id).filter((x) => x !== item) }), `${item} no longer serves ${id}.`);
  }, { signal: ctx.signal });

  view.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-obj-form]');
    if (!form) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const f = form.elements;
    const id = form.dataset.id;
    const kind = form.dataset.objForm;
    const data = new FormData(form);
    if (kind === 'new') run(() => ctx.api.post('objectives', { title: f.title.value, description: f.description.value, horizon: data.get('horizon'), themes: data.getAll('themes'), ...(form.dataset.portfolio ? { portfolio: form.dataset.portfolio } : {}) }), (o) => `${o.id} is set for ${o.portfolio ?? 'no portfolio'}, in ${o.horizonText}. Add its key results.`);
    else if (kind === 'kr') run(() => ctx.api.post(`objectives/${id}/key-results`, { measure: f.measure.value, start: f.start.value, target: f.target.value, source: f.source.value }), `The key result is added to ${id}.`);
    else if (kind === 'reading') run(() => ctx.api.post(`objectives/${id}/key-results/${form.dataset.kr}/readings`, { value: f.value.value }), `${form.dataset.kr} is recorded.`);
    // Not `item`: form.elements.item is the collection's own method.
    else if (kind === 'link') run(async () => ctx.api.patch(`objectives/${id}`, { links: [...(await current(id)).links.map((l) => l.id), f.target.value] }), `${f.target.value} serves ${id}.`);
    else if (kind === 'move') run(() => ctx.api.post(`objectives/${id}/move`, { horizon: f.horizon.value }), (o) => `${o.id} is in ${o.horizonText} now.`);
    else if (kind === 'file') run(() => ctx.api.patch(`objectives/${id}`, { portfolio: f.portfolio.value }), (o) => `${o.id} is in ${o.portfolio} now.`);
  }, { signal: ctx.signal, capture: true });
}
