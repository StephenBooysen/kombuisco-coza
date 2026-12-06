// <kr-record-card needs-you selected>: a record at a glance (brief §7): type icon, ID, type, status pill, optional Needs
// you marker, title link, meta line, then a dashed divider with owner, approvers, teammates and cost, and an optional
// action row (slot "actions", or data.actions which fire kr-action).
// .data = { id, type, typeIcon, status, statusLabel, title, href, meta, owner: { name, photo }, approvers: [{ name }],
//           teammates: [{ name, ground, hair }], cost: { spent }, actions: [{ id, label, icon, kind: primary|ghost }] }
import { KrElement, define } from '../lib/base.js';
import { esc, money, safeUrl } from '../lib/format.js';
import { icon, ICONS } from '../icons.js';
import { humanAvatar } from '../lib/avatars.js';
import { pill } from './status-pill.js';
import { stack, STACK_CSS } from './avatar-stack.js';

export const TAG = 'kr-record-card';
export const STATES = ['default', 'needs-you', 'selected'];

export function render({ d, needsYou, selected }) {
  if (!d) return '';
  const first = String(d.owner?.name ?? '').split(/\s+/)[0];
  const actions = (d.actions ?? []).map((a) => {
    const kind = a.kind === 'primary' ? ' btn-primary' : a.kind === 'ghost' ? ' btn-ghost' : '';
    return a.href
      ? `<a class="btn btn-sm${kind}" href="${esc(safeUrl(a.href))}" part="action">${esc(a.label)}${icon(a.icon || 'chevron-right', { size: 16 })}</a>`
      : `<button class="btn btn-sm${kind}" type="button" data-action="${esc(a.id)}" part="action">${a.icon ? icon(a.icon, { size: 16 }) : ''}${esc(a.label)}</button>`;
  }).join('');
  const title = d.href ? `<a class="rowlink title" href="${esc(safeUrl(d.href))}">${esc(d.title)}</a>` : `<span class="rowlink title">${esc(d.title)}</span>`;
  return `<article class="rc${needsYou ? ' ny' : ''}${selected ? ' sel' : ''}" part="card" aria-label="${esc(`${d.id} ${d.title}`)}">`
    + `<div class="head"><span class="mut-i">${icon(ICONS[d.typeIcon] ? d.typeIcon : 'document')}</span>`
    + `<span class="mono id">${esc(d.id)}</span>${d.type ? `<span class="cap type">· ${esc(d.type)}</span>` : ''}`
    + `<span class="pills">${needsYou ? pill('needs-you') : ''}${d.status ? pill(d.status, d.statusLabel) : ''}</span></div>`
    + title
    + (d.meta ? `<span class="meta">${esc(d.meta)}</span>` : '')
    + `<div class="dash foot">`
    + (d.owner ? `<span class="tchip owner">${humanAvatar({ name: d.owner.name, photo: d.owner.photo, size: 24 })}<span class="cap who">${esc(first)} · owner</span></span>` : '')
    + (d.approvers?.length ? `<span class="grp"><span class="cap">Approvers</span>${stack(d.approvers.map((p) => ({ ...p, kind: 'person' })), { label: 'Approvers' })}</span>` : '')
    + (d.teammates?.length ? `<span class="grp"><span class="cap">Teammates</span>${stack(d.teammates.map((t) => ({ ...t, kind: 'teammate' })), { label: 'Teammates' })}</span>` : '')
    + (d.cost ? `<span class="num cost"><span class="sr">Cost so far </span>${money(d.cost.spent)}</span>` : '')
    + '</div>'
    + `<div class="acts">${actions}<slot name="actions"></slot></div>`
    + '</article>';
}

export class KrRecordCard extends KrElement {
  static attrs = ['needs-you', 'selected', 'record-id'];
  static css = `:host { display: block; container-type: inline-size; }
.rc { background: var(--kr-surface); border: 1px solid var(--kr-border); border-radius: var(--kr-radius-tile); padding: 18px 20px;
  display: flex; flex-direction: column; gap: 12px; transition: box-shadow .15s ease, transform .15s ease; }
.rc:hover { box-shadow: var(--kr-shadow-hover); }
.rc.ny { border-color: var(--kr-accent); }
.rc.sel { background: var(--kr-selected); }
.head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.id { font-size: 12.5px; color: var(--kr-muted); }
.type { font-weight: 500; }
.pills { margin-left: auto; display: flex; gap: 6px; flex-wrap: wrap; }
.title { font-size: 16.5px; line-height: 1.3; }
.meta { font-size: 14.5px; color: var(--kr-ink-2); }
.foot { padding-top: 12px; display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.who { color: var(--kr-ink-2); }
.grp { display: inline-flex; align-items: center; gap: 6px; }
.cost { margin-left: auto; font-size: 14px; font-weight: 600; }
.acts { display: flex; gap: 8px; flex-wrap: wrap; }
.acts:not(:has(*)) { display: none; }
@container (max-width: 400px) { .rc { padding: 14px; } .pills { margin-left: 0; width: 100%; } .cost { margin-left: 0; } }
@media (prefers-reduced-motion: reduce) { .rc { transition: none; } }
${STACK_CSS}`;
  static render = render;
  model() { return { d: this.data, needsYou: this.flag('needs-you') || Boolean(this.data?.needsYou), selected: this.flag('selected') }; }
  onAction(id) { this.emit('kr-action', { action: id, record: this.data?.id }); }
}

define(TAG, KrRecordCard);
