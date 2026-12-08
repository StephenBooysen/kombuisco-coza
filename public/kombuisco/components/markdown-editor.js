// <kr-markdown-editor record-id="PRD-031" revision="14" state="clean|dirty|stale">: a record's markdown body with its
// revision label and save state (brief §7). Slot "properties" holds a <kr-properties> form above the body.
//   clean  saved at this revision.
//   dirty  edited since; Save is enabled. Typing moves a clean editor to dirty.
//   stale  someone saved a newer revision: "Someone changed this; review their changes", with Compare and
//          Take theirs and reapply mine.
// Fires kr-save { recordId, revision, body }, kr-compare and kr-take-theirs. The server checks the revision (K02, If-Match).
// .data = { body }
import { KrElement, define } from '../lib/base.js';
import { esc } from '../lib/format.js';
import { icon } from '../icons.js';

export const TAG = 'kr-markdown-editor';
export const STATES = { clean: { label: 'Saved', icon: 'check', tone: 'ok' }, dirty: { label: 'Unsaved changes', icon: 'edit', tone: 'warn' },
  stale: { label: 'Someone changed this', icon: 'warning', tone: 'bad' } };

export function statusBar({ state, revision }) {
  const s = STATES[state] ?? STATES.clean;
  return `<span class="cap rev">Revision ${esc(revision)}</span><span class="pill ${s.tone}">${icon(s.icon, { size: 14 })}${s.label}</span>`;
}

export function render({ recordId, revision, state, body }) {
  return `<div class="ed" part="editor"><slot name="properties"></slot>`
    + `<div class="stale" role="alert"${state === 'stale' ? '' : ' hidden'}>${icon('warning')}<span class="msg">Someone changed this; review their changes.</span>`
    + '<span class="btns"><button class="btn btn-sm" type="button" data-action="compare">Compare</button>'
    + '<button class="btn btn-sm" type="button" data-action="take-theirs">Take theirs and reapply mine</button></span></div>'
    + `<label class="lbl" for="body">Body<span class="cap"> · markdown${recordId ? ` · ${esc(recordId)}` : ''}</span></label>`
    + `<textarea id="body" class="in body mono" spellcheck="true" data-key="body">${esc(body)}</textarea>`
    + `<div class="bar"><span class="status" aria-live="polite">${statusBar({ state, revision })}</span>`
    + `<button class="btn btn-primary btn-sm" type="button" data-action="save" data-key="save"${state === 'dirty' ? '' : ' disabled'}>Save</button></div></div>`;
}

export class KrMarkdownEditor extends KrElement {
  static attrs = ['record-id', 'revision', 'state'];
  static css = `:host { display: block; }
.ed { display: flex; flex-direction: column; gap: 10px; }
.lbl { font: var(--kr-type-label); }
.body { min-height: 240px; font-size: 14px; line-height: 1.6; }
.bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.status { display: inline-flex; align-items: center; gap: 10px; }
.stale { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 12px 14px; border-radius: 12px; background: var(--kr-tone-bad-bg); color: var(--kr-tone-bad-fg); font-weight: 600; font-size: 14px; }
.stale .msg { flex: 1; min-width: 12ch; }
.btns { display: inline-flex; gap: 8px; flex-wrap: wrap; }`;
  static render = render;

  model() {
    return { recordId: this.attr('record-id'), revision: this.attr('revision', '1'), state: STATES[this.attr('state')] ? this.attr('state') : 'clean',
      body: this._body ?? this.data?.body ?? '' };
  }

  set data(v) { this._body = undefined; super.data = v; }
  get data() { return super.data; }

  // Patch the status, banner and Save button in place, so the textarea keeps its text, caret and undo history.
  update() {
    if (!this._rendered) { this._rendered = true; super.update(); return; }
    const m = this.model();
    const root = this.shadowRoot;
    root.querySelector('.status').innerHTML = statusBar(m);
    root.querySelector('.stale').hidden = m.state !== 'stale';
    root.querySelector('[data-action="save"]').disabled = m.state !== 'dirty';
    const ta = root.getElementById('body');
    if (this._body === undefined && ta.value !== m.body) ta.value = m.body;
  }

  onInput(e) {
    if (e.target.id !== 'body') return;
    this._body = e.target.value;
    if (this.attr('state', 'clean') === 'clean') this.setAttribute('state', 'dirty');
  }

  onAction(action) {
    const detail = { recordId: this.attr('record-id'), revision: this.attr('revision'), body: this.shadowRoot.getElementById('body').value };
    if (action === 'save') this.emit('kr-save', detail);
    if (action === 'compare') this.emit('kr-compare', detail);
    if (action === 'take-theirs') this.emit('kr-take-theirs', detail);
  }
}

define(TAG, KrMarkdownEditor);
