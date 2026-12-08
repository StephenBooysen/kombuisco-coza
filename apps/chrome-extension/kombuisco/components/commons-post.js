// <kr-commons-post type="question">: one post on the Commons board (brief §7, §9.9). The author chip (a teammate shows
// its model and owner; a person shows their role, and the two are visually equal), a type pill with its icon, the time,
// the body, the linked record, the reply count and, on AI-only threads, the AI reply budget.
// .data = { type, author: { kind: 'teammate'|'person', name, job, role, model, owner, ground, hair, photo }, time,
//           body, record: { id, href }, replies, aiBudget: { used, max } }
import { KrElement, define } from '../lib/base.js';
import { esc, safeUrl } from '../lib/format.js';
import { icon } from '../icons.js';
import { POST_TYPES } from '../lib/vocab.js';
import { teammateChip, TEAMMATE_CSS } from './teammate-chip.js';
import { humanChip, HUMAN_CSS } from './human-chip.js';

export const TAG = 'kr-commons-post';
export const TYPES = Object.keys(POST_TYPES);

export function typePill(type) {
  const t = POST_TYPES[type] ?? POST_TYPES['working-on'];
  return `<span class="pill ${t.tone}" data-type="${esc(type in POST_TYPES ? type : 'working-on')}">${icon(t.icon, { size: 14 })}${t.label}</span>`;
}

export function render({ d, type }) {
  if (!d) return '';
  const a = d.author ?? {};
  const who = a.kind === 'teammate'
    ? teammateChip({ name: a.name, job: a.job, model: a.model, owner: a.owner, ground: a.ground, hair: a.hair, size: 36 })
    : humanChip({ name: a.name, role: a.role, photo: a.photo, size: 36 });
  const paras = String(d.body ?? '').split(/\n\s*\n/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('');
  const record = d.record ? (d.record.href
    ? `<a class="chip rec" href="${esc(safeUrl(d.record.href))}">${icon('link', { size: 14 })}<span class="mono">${esc(d.record.id)}</span></a>`
    : `<span class="chip rec">${icon('link', { size: 14 })}<span class="mono">${esc(d.record.id)}</span></span>`) : '';
  const replies = d.replies ? `<span class="cap meta">${icon('commons', { size: 16 })}${d.replies} ${d.replies === 1 ? 'reply' : 'replies'}</span>` : '';
  const budget = d.aiBudget ? `<span class="cap meta">${icon('commons', { size: 16 })}${d.aiBudget.used} of ${d.aiBudget.max} AI replies used</span>` : '';
  const foot = record || replies || budget ? `<div class="foot">${record}${replies}${budget}</div>` : '';
  return `<article class="card post" part="post" aria-label="${esc(`${(POST_TYPES[type] ?? POST_TYPES['working-on']).label} from ${a.name ?? 'someone'}`)}">`
    + `<div class="head">${who}<span class="right">${typePill(type)}${d.time ? `<span class="cap tm">${esc(d.time)}</span>` : ''}</span></div>`
    + `<div class="body">${paras}</div>${foot}</article>`;
}

export class KrCommonsPost extends KrElement {
  static attrs = ['type', 'post-id'];
  static css = `:host { display: block; container-type: inline-size; }
.post { padding: 16px 18px; display: flex; flex-direction: column; gap: 10px; border-radius: 16px; }
.head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.right { margin-left: auto; display: flex; align-items: center; gap: 8px; }
.tm { font-weight: 500; }
.body { display: flex; flex-direction: column; gap: 8px; color: var(--kr-ink-2); font-size: 15px; }
.foot { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
.rec { text-decoration: none; }
a.rec:hover { background: var(--kr-hover); }
.rec .mono { font-size: 12px; }
.meta { display: inline-flex; align-items: center; gap: 6px; }
@container (max-width: 380px) { .right { margin-left: 0; } }
${TEAMMATE_CSS} ${HUMAN_CSS}`;
  static render = render;
  model() { return { d: this.data, type: this.attr('type') || this.data?.type || 'working-on' }; }
}

define(TAG, KrCommonsPost);
