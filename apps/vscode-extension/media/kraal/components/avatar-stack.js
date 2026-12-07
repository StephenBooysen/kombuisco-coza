// <kr-avatar-stack label="Approvers" max="4">: overlapping avatars of people and teammates.
// .data = [{ kind: 'person' | 'teammate', name, photo?, ground?, hair? }]
import { KrElement, define } from '../lib/base.js';
import { esc } from '../lib/format.js';
import { avatarFor } from '../lib/avatars.js';

export const TAG = 'kr-avatar-stack';

export function stack(list = [], { size = 24, max = 4, label = '' } = {}) {
  const shown = list.slice(0, max);
  const more = list.length - shown.length;
  const items = shown.map((who) => `<span>${avatarFor(who, size, false)}</span>`).join('');
  const extra = more > 0
    ? `<span class="more" style="width:${size}px;height:${size}px" role="img" aria-label="and ${more} more">+${more}</span>` : '';
  const names = list.map((w) => w.name).join(', ');
  return `<span class="stack" part="stack" role="group" aria-label="${esc(label ? `${label}: ${names}` : names)}">${items}${extra}</span>`;
}

export const STACK_CSS = `.more { border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; background: var(--kr-neutral-soft);
  color: var(--kr-neutral-soft-text); font: 700 11px/1 var(--kr-font-body); }`;

export const render = ({ list, size, max, label }) => stack(list, { size, max, label });

export class KrAvatarStack extends KrElement {
  static attrs = ['size', 'max', 'label'];
  static css = `:host { display: inline-flex; } ${STACK_CSS}`;
  static render = render;
  model() { return { list: Array.isArray(this.data) ? this.data : [], size: this.num('size', 24), max: this.num('max', 4), label: this.attr('label') }; }
}

define(TAG, KrAvatarStack);
