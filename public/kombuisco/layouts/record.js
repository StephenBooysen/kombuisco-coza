// The record page layout (K08, R3.2, R3.3): any record's front matter as a properties panel, its markdown body as rich
// text, and tabs for Activity, Commons and Links; a work item also shows the delivery flow (Product > Design > Build >
// Ops) with the gate it is at. The page hands in the record and how to load each tab; the layout draws them, with
// the loading, empty and error states of <kr-state>. Words from copy.yaml through `t` (layouts.record.*).
import { esc, safeUrl } from '../lib/format.js';
import { renderMarkdown } from '../lib/markdown.js';
import { pill } from '../components/status-pill.js';
import { STATUS, POST_TYPES, STAGES, GATE_AFTER } from '../lib/vocab.js';
import '../components/properties.js';
import '../components/flow-breadcrumb.js';
import '../components/state.js';

export const WORK_TYPES = ['idea', 'epic', 'feature', 'story', 'task', 'defect'];
const ID_FORM = /^[A-Z][A-Z0-9]{0,7}-\d+$/;
// Fields the header already shows, or that say where the file is rather than what the record is.
const HIDDEN = new Set(['id', 'type', 'title', 'body', 'path', 'revision', 'links']);
const TABS = ['activity', 'commons', 'links'];

const humanise = (key) => String(key).replace(/[_-]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
/** A date and time from the front matter as people read it (en-GB, UTC: the factory's clock is UTC). */
export const readableTime = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? String(iso) : d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
};

/** The front matter as kr-properties fields: status as a pill, lists as chips, ids as links, objects as short text. */
export function propertiesOf(record, { hrefOf = (id) => `/home/records/${encodeURIComponent(id)}` } = {}) {
  const fields = [];
  for (const [key, value] of Object.entries(record ?? {})) {
    if (HIDDEN.has(key) || value === undefined) continue;
    if (key === 'status' && typeof value === 'string') { fields.push({ key, label: humanise(key), value, type: STATUS[value] ? 'status' : 'text' }); continue; }
    if (typeof value === 'string' && ISO_TIME.test(value)) { fields.push({ key, label: humanise(key), value: readableTime(value), type: 'text' }); continue; }
    if (typeof value === 'string' && ID_FORM.test(value) && value !== record.id) { fields.push({ key, label: humanise(key), value: { text: value, href: hrefOf(value) }, type: 'link' }); continue; }
    if (Array.isArray(value)) { fields.push({ key, label: humanise(key), value: value.map((v) => (typeof v === 'object' ? JSON.stringify(v) : String(v))), type: 'list' }); continue; }
    if (value && typeof value === 'object') {
      const short = Object.entries(value).map(([k, v]) => `${humanise(k)}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join(' · ');
      fields.push({ key, label: humanise(key), value: short, type: 'text' });
      continue;
    }
    fields.push({ key, label: humanise(key), value: value === null ? '' : String(value), type: 'text' });
  }
  return fields;
}

/** The records this one names: its links (from, to) and every field whose value is a record id. [{ id, why }]. */
export function linksOf(record) {
  const out = [];
  const add = (id, why) => { if (typeof id === 'string' && ID_FORM.test(id) && id !== record.id && !out.some((l) => l.id === id)) out.push({ id, why }); };
  for (const id of record?.links?.from ?? []) add(id, 'from');
  for (const id of record?.links?.to ?? []) add(id, 'to');
  for (const [key, value] of Object.entries(record ?? {})) {
    if (key === 'links' || key === 'id') continue;
    if (Array.isArray(value)) value.forEach((v) => add(v, key));
    else add(value, key);
  }
  return out;
}

/**
 * Where a work item is in the delivery flow, from its gates (/v1/approvals?record=): waiting at the gate that is open,
 * past every approved gate, Production once go-live is approved. Null for a record that is not a work item.
 */
export function flowOf(record, gates = []) {
  if (!record || !WORK_TYPES.includes(record.type)) return null;
  const order = STAGES.map((s) => GATE_AFTER[s]);
  const waiting = gates.find((g) => g.status === 'waiting-for-approval' || g.status === 'blocked');
  if (waiting) {
    const at = order.indexOf(waiting.gate);
    return { stage: at >= 0 ? STAGES[at] : 'product', atGate: true, gate: waiting.gate };
  }
  let reached = -1;
  for (const g of gates) if (g.status === 'approved') reached = Math.max(reached, order.indexOf(g.gate));
  if (reached >= order.length - 1) return { stage: 'production', atGate: false, gate: null };
  return { stage: STAGES[reached + 1] ?? 'product', atGate: false, gate: null };
}

/** The header: id and type, title, status and revision, and the flow for a work item. Pure. */
export function renderHead(record, { t, flow }) {
  const status = record.status ? (STATUS[record.status] ? pill(record.status) : `<span class="kr-rec__status">${esc(record.status)}</span>`) : '';
  return `<header class="kr-rec__head"><p class="kr-rec__eyebrow"><span class="kr-rec__id">${esc(record.id)}</span><span aria-hidden="true"> · </span><span>${esc(humanise(record.type ?? ''))}</span></p>`
    + `<h1 class="kr-rec__title">${esc(record.title ?? record.name ?? record.id)}</h1>`
    + `<div class="kr-rec__meta">${status}${record.revision ? `<span class="kr-rec__rev">${esc(t('layouts.record.revision', { n: record.revision }))}</span>` : ''}</div>`
    + (flow ? `<nav class="kr-rec__flow" aria-label="${esc(t('layouts.flow.label'))}"><kr-flow-breadcrumb stage="${esc(flow.stage)}"${flow.atGate ? ' at-gate' : ''}></kr-flow-breadcrumb></nav>` : '')
    + '</header>';
}

const when = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };

/** A tab's list, or its empty state. Pure. */
export function renderTab(tab, rows, { t }) {
  if (!rows.length) return `<kr-state kind="empty" heading="${esc(t(`layouts.record.tabs.${tab}`))}" body="${esc(t(`layouts.record.${tab}_empty`))}"></kr-state>`;
  if (tab === 'activity') {
    return `<ol class="kr-rec__events">${rows.map((e) => `<li><span class="kr-rec__when">${esc(when(e.at))}</span><span class="kr-rec__what">${esc(e.type)}</span><span class="kr-rec__who">${esc(e.actor ?? '')}</span>${e.revision ? `<span class="kr-rec__rev">r${esc(e.revision)}</span>` : ''}</li>`).join('')}</ol>`;
  }
  if (tab === 'commons') {
    return `<ul class="kr-rec__posts">${rows.map((p) => `<li><span class="kr-rec__kind">${esc(POST_TYPES[p.kind]?.label ?? p.kind ?? '')}</span><span class="kr-rec__who">${esc(p.author ?? '')}</span>`
      + `<a href="${esc(safeUrl(p.href))}">${esc(p.title ?? p.id)}</a><span class="kr-rec__when">${esc(when(p.created_at))}</span></li>`).join('')}</ul>`;
  }
  return `<ul class="kr-rec__links">${rows.map((l) => `<li><span class="kr-rec__why">${esc(humanise(l.why))}</span><a class="kr-rec__id" href="${esc(safeUrl(l.href))}">${esc(l.id)}</a>`
    + `${l.title ? `<span>${esc(l.title)}</span>` : ''}${l.status && STATUS[l.status] ? pill(l.status) : ''}</li>`).join('')}</ul>`;
}

/**
 * Mounts a record page into `host`.
 * @param {HTMLElement} host
 * @param {object} o
 * @param {Function} o.t
 * @param {() => Promise<object>} o.load                          the record (front matter, body)
 * @param {(record) => Promise<object[]>} [o.gates]               its gates, for the flow (work items)
 * @param {{ activity?(record), commons?(record), links?(record) }} o.tabs   each a Promise of rows
 * @param {(record) => void} [o.onLoad]                           e.g. the page's title
 * @param {AbortSignal} [o.signal]
 */
export function mountRecord(host, o) {
  const { t, load, tabs = {}, signal } = o;
  let record = null;
  let current = 'activity';
  const cache = new Map();

  function state(kind, heading, body) {
    return `<kr-state kind="${kind}"${heading ? ` heading="${esc(heading)}"` : ''}${body ? ` body="${esc(body)}"` : ''}${kind === 'loading' ? ` label="${esc(t('layouts.record.loading'))}"` : ''}${kind === 'error' ? ` action="${esc(t('layouts.list.retry'))}"` : ''}></kr-state>`;
  }

  async function drawTab() {
    const panel = host.querySelector('[data-tabpanel]');
    if (!panel) return;
    panel.setAttribute('aria-labelledby', `kr-rec-tab-${current}`);
    for (const b of host.querySelectorAll('[role="tab"]')) {
      const on = b.dataset.tab === current;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    }
    panel.innerHTML = state('loading');
    try {
      if (!cache.has(current)) cache.set(current, Promise.resolve(tabs[current] ? tabs[current](record) : []));
      const rows = await cache.get(current);
      if (signal?.aborted) return;
      panel.innerHTML = renderTab(current, rows ?? [], { t });
    } catch (err) {
      cache.delete(current);
      if (err?.name === 'AbortError') return;
      panel.innerHTML = state('error', t('layouts.record.error_heading'), err.message);
    }
  }

  async function draw() {
    host.innerHTML = state('loading');
    let gates = [];
    try {
      record = await load();
      if (signal?.aborted) return;
      gates = o.gates && WORK_TYPES.includes(record.type) ? await o.gates(record).catch(() => []) : [];
    } catch (err) {
      if (err?.name === 'AbortError') return;
      const missing = err?.status === 404;
      host.innerHTML = `<h1 class="kr-sr">${esc(t('layouts.record.error_heading'))}</h1>${state(missing ? 'empty' : 'error', missing ? t('layouts.record.not_found', { id: o.id ?? '' }) : t('layouts.record.error_heading'), missing ? '' : err.message)}`;
      return;
    }
    if (signal?.aborted) return;
    o.onLoad?.(record);
    const body = String(record.body ?? '').trim();
    host.innerHTML = `<article class="kr-rec">${renderHead(record, { t, flow: flowOf(record, gates) })}`
      + '<div class="kr-rec__grid"><div class="kr-rec__main">'
      + `<section class="kr-rec__body" aria-labelledby="kr-rec-body-h"><h2 class="kr-rec__h2" id="kr-rec-body-h">${esc(t('layouts.record.body'))}</h2>`
      + (body ? `<div class="kr-md">${renderMarkdown(body)}</div>` : `<p class="kr-rec__none">${esc(t('layouts.record.body_empty'))}</p>`) + '</section>'
      + `<div class="kr-rec__tabs" role="tablist" aria-label="${esc(record.id)}">${TABS.map((tab) => `<button class="kr-rec__tab" type="button" role="tab" id="kr-rec-tab-${tab}" data-tab="${tab}" aria-controls="kr-rec-panel" aria-selected="false" tabindex="-1">${esc(t(`layouts.record.tabs.${tab}`))}</button>`).join('')}</div>`
      + '<div class="kr-rec__panel" role="tabpanel" id="kr-rec-panel" tabindex="0" data-tabpanel></div></div>'
      + `<aside class="kr-rec__props" aria-labelledby="kr-rec-props-h"><h2 class="kr-rec__h2" id="kr-rec-props-h">${esc(t('layouts.record.properties'))}</h2><kr-properties mode="read"></kr-properties></aside>`
      + '</div></article>';
    host.querySelector('kr-properties').data = { fields: propertiesOf(record, { hrefOf: o.hrefOf }) };
    await drawTab();
  }

  host.addEventListener('click', (e) => {
    const tab = e.target.closest('[role="tab"]');
    if (!tab || tab.dataset.tab === current) return;
    current = tab.dataset.tab;
    drawTab();
  }, { signal });
  host.addEventListener('keydown', (e) => {
    const tab = e.target.closest('[role="tab"]');
    if (!tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const i = TABS.indexOf(tab.dataset.tab);
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length;
    current = TABS[next];
    host.querySelector(`[data-tab="${current}"]`).focus();
    drawTab();
  }, { signal });
  host.addEventListener('kr-retry', () => (record ? (cache.delete(current), drawTab()) : draw()), { signal });

  draw();
  return { reload: () => { cache.clear(); return draw(); }, get record() { return record; } };
}
