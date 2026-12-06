// <kr-properties mode="read|edit">: a record's front-matter fields as label and value rows (brief §3: screens show front
// matter as structured properties). Edit turns them into a form; fires kr-properties-save { values } and
// kr-properties-cancel. Fields marked readOnly stay text in edit mode.
// .data = { fields: [{ key, label, value, type: 'text'|'select'|'status'|'link'|'list'|'date', options, readOnly }] }
import { KrElement, define } from '../lib/base.js';
import { esc, safeUrl } from '../lib/format.js';
import { pill } from './status-pill.js';

export const TAG = 'kr-properties';
export const MODES = ['read', 'edit'];

function readValue(f) {
  const v = f.value;
  if (v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length)) return '<span class="cap">Not set</span>';
  if (f.type === 'status') return pill(v);
  if (f.type === 'link') return `<a class="lnk" href="${esc(safeUrl(v.href ?? v))}">${esc(v.text ?? v)}</a>`;
  if (Array.isArray(v)) return `<span class="chips">${v.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</span>`;
  return esc(v);
}

function editValue(f, i) {
  const id = `p-${i}`;
  const v = Array.isArray(f.value) ? f.value.join(', ') : (f.value?.text ?? f.value ?? '');
  if (f.readOnly) return readValue(f);
  if ((f.type === 'select' || f.type === 'status') && f.options) {
    return `<select class="in" id="${id}" name="${esc(f.key)}">${f.options.map((o) => `<option value="${esc(o.value ?? o)}"${(o.value ?? o) === f.value ? ' selected' : ''}>${esc(o.label ?? o)}</option>`).join('')}</select>`;
  }
  return `<input class="in" id="${id}" name="${esc(f.key)}" type="${f.type === 'date' ? 'date' : 'text'}" value="${esc(v)}">`;
}

export function render({ fields, mode, label }) {
  if (mode === 'edit') {
    const rows = fields.map((f, i) => `<div class="prop">${f.readOnly ? `<span class="lb">${esc(f.label)}</span>` : `<label class="lb" for="p-${i}">${esc(f.label)}</label>`}<span>${editValue(f, i)}</span></div>`).join('');
    return `<form class="props edit" part="properties" aria-label="${esc(label)}">${rows}<div class="btns">`
      + '<button class="btn btn-primary btn-sm" type="submit">Save</button><button class="btn btn-sm" type="button" data-action="cancel">Cancel</button></div></form>';
  }
  const rows = fields.map((f) => `<div class="prop"><dt class="lb">${esc(f.label)}</dt><dd>${readValue(f)}</dd></div>`).join('');
  return `<dl class="props" part="properties">${rows}</dl>`;
}

export class KrProperties extends KrElement {
  static attrs = ['mode', 'label'];
  static css = `:host { display: block; }
.props { margin: 0; }
.prop { display: grid; grid-template-columns: 112px minmax(0, 1fr); gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--kr-divider); font-size: 14.5px; }
.prop:last-of-type { border-bottom: 0; }
.lb { color: var(--kr-muted); font-weight: 600; font-size: 13px; }
dd { margin: 0; min-width: 0; }
.chips { display: inline-flex; gap: 6px; flex-wrap: wrap; }
.edit .in { min-height: 40px; padding: 8px 10px; font-size: 14.5px; }
.btns { display: flex; gap: 8px; padding-top: 12px; }`;
  static render = render;
  model() { return { fields: this.data?.fields ?? [], mode: MODES.includes(this.attr('mode')) ? this.attr('mode') : 'read', label: this.attr('label', 'Properties') }; }

  onSubmit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.target).entries());
    this.emit('kr-properties-save', { values });
  }

  onAction(action) { if (action === 'cancel') this.emit('kr-properties-cancel'); }
}

define(TAG, KrProperties);
