// <kr-human-chip name="Lerato M." job="Product Lead" mark="Owner">: initials or a photo (never an illustration), name,
// job and an optional mark (Owner, Approver, Approved, Waiting). Brief §7 calls the job attribute `role`; that name is
// ARIA's, so on the element it is `job`.
import { KrElement, define } from '../lib/base.js';
import { esc } from '../lib/format.js';
import { humanAvatar } from '../lib/avatars.js';

export const TAG = 'kr-human-chip';

/** The chip markup, also used by the record card, approval gate and commons post. */
export function humanChip({ name, role, mark, photo, size = 36, you = false }) {
  const sub = [role, you ? 'you' : ''].filter(Boolean).join(' · ');
  return `<span class="tchip" part="chip">${humanAvatar({ name, photo, size, decorative: true })}`
    + `<span class="who"><span class="line1"><span class="nm">${esc(name)}</span>${mark ? `<span class="chip mk">${esc(mark)}</span>` : ''}</span>`
    + `${sub ? `<span class="jt">${esc(sub)}</span>` : ''}</span></span>`;
}

export const HUMAN_CSS = '.mk { height: 20px; font-size: 11.5px; }';

export const render = (m) => humanChip(m);

export class KrHumanChip extends KrElement {
  static attrs = ['name', 'job', 'mark', 'photo', 'size', 'person-id', 'you'];
  static css = `:host { display: inline-flex; min-width: 0; } ${HUMAN_CSS}`;
  static render = render;
  model() {
    return { name: this.attr('name', this.attr('person-id', 'Someone')), role: this.attr('job'), mark: this.attr('mark'),
      photo: this.attr('photo'), size: this.num('size', 36), you: this.flag('you') };
  }
}

define(TAG, KrHumanChip);
