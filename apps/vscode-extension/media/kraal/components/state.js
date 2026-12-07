// <kr-state kind="empty|loading|error" heading="…" body="…">: every list's empty, loading and error state (brief §12).
// Empty says what appears here and who fills it. Loading is a skeleton, never a spinner. Error says what failed, that
// work is safe, and offers Try again (fires kr-retry).
import { KrElement, define } from '../lib/base.js';
import { esc } from '../lib/format.js';
import { icon } from '../icons.js';

export const TAG = 'kr-state';
export const KINDS = ['empty', 'loading', 'error'];

export function render({ kind, heading, body, action, iconName, label }) {
  if (kind === 'loading') {
    return `<div class="tile load" part="state" role="status" aria-busy="true"><span class="sr">${esc(label || 'Loading')}</span>`
      + '<span class="skel" style="height:14px;width:40%"></span><span class="skel" style="height:18px;width:85%"></span>'
      + '<span class="skel" style="height:14px;width:65%"></span><span class="skel" style="height:28px;width:50%;margin-top:6px"></span></div>';
  }
  if (kind === 'error') {
    const text = body || 'Something went wrong.';
    const safe = /work is safe/i.test(text) ? text : `${text} Your work is safe.`;
    return `<div class="tile mid" part="state" role="alert"><span class="disc bad">${icon(iconName || 'warning', { size: 20 })}</span>`
      + `<strong class="h">${esc(heading || "Couldn't load this")}</strong><span class="b">${esc(safe)}</span>`
      + `<button class="btn btn-sm" type="button" data-action="retry" part="action">${icon('retry')}${esc(action || 'Try again')}</button></div>`;
  }
  return `<div class="tile mid" part="state"><span class="disc ok">${icon(iconName || 'check-circle', { size: 20 })}</span>`
    + `<strong class="h">${esc(heading || 'Nothing here yet')}</strong>${body ? `<span class="b">${esc(body)}</span>` : ''}<slot name="action"></slot></div>`;
}

export class KrState extends KrElement {
  static attrs = ['kind', 'heading', 'body', 'action', 'icon', 'label'];
  static css = `:host { display: block; }
.mid { align-items: center; text-align: center; padding: 24px 18px; }
.load { gap: 10px; padding: 20px 18px; }
.disc { width: 44px; height: 44px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; }
.disc.ok { background: var(--kr-tone-ok-bg); color: var(--kr-tone-ok-fg); }
.disc.bad { background: var(--kr-tone-bad-bg); color: var(--kr-tone-bad-fg); }
.h { font-weight: 700; }
.b { font-size: 14px; color: var(--kr-ink-2); max-width: 46ch; }`;
  static render = render;
  model() {
    return { kind: KINDS.includes(this.attr('kind')) ? this.attr('kind') : 'empty', heading: this.attr('heading'), body: this.attr('body'),
      action: this.attr('action'), iconName: this.attr('icon'), label: this.attr('label') };
  }
  onAction(action) { if (action === 'retry') this.emit('kr-retry'); }
}

define(TAG, KrState);
