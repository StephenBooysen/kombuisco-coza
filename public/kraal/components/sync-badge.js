// <kr-sync-badge key="ACME-311" synced-at="2026-12-05T13:18:00Z" now="…" conflict>: the sync icon, the outside key and
// "synced 4m ago", or "conflict" on danger-soft. `now` is business time from the page (host.clock); without it the
// browser clock is used.
import { KrElement, define } from '../lib/base.js';
import { esc, ago, safeUrl } from '../lib/format.js';
import { icon } from '../icons.js';

export const TAG = 'kr-sync-badge';
export const STATES = ['synced', 'conflict'];

export function render({ key, syncedAt, now, conflict, href, system }) {
  const when = conflict ? 'conflict' : (syncedAt ? `synced ${ago(syncedAt, now)}` : 'not synced yet');
  const label = `${system ? `${system} ` : ''}${key}, ${when}`;
  const inner = `${icon('sync', { size: 14 })}<span class="mono">${esc(key)}</span><span class="w">· ${esc(when)}</span>`;
  const cls = `chip sync${conflict ? ' conflict' : ''}`;
  return href
    ? `<a class="${cls}" part="badge" href="${esc(safeUrl(href))}" aria-label="${esc(label)}">${inner}</a>`
    : `<span class="${cls}" part="badge" role="img" aria-label="${esc(label)}">${inner}</span>`;
}

export class KrSyncBadge extends KrElement {
  static attrs = ['key', 'synced-at', 'now', 'conflict', 'href', 'system'];
  static css = `:host { display: inline-flex; vertical-align: middle; }
.sync { text-decoration: none; }
.sync .mono { font-size: 12px; }
.sync .w { font-weight: 500; }
.conflict { background: var(--kr-tone-bad-bg); color: var(--kr-tone-bad-fg); }
.conflict .w { font-weight: 600; }`;
  static render = render;
  model() {
    return { key: this.attr('key'), syncedAt: this.attr('synced-at'), now: this.attr('now') || undefined, conflict: this.flag('conflict'),
      href: this.attr('href'), system: this.attr('system') };
  }
}

define(TAG, KrSyncBadge);
