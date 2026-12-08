// <kr-vote name="Priya Naidoo" vote="approved|waiting">: a person's avatar with a small vote badge: a teal check for
// approved, an amber hourglass for waiting. The accessible name says both: "Priya Naidoo: Approved".
import { KrElement, define } from '../lib/base.js';
import { esc } from '../lib/format.js';
import { icon } from '../icons.js';
import { humanAvatar } from '../lib/avatars.js';

export const TAG = 'kr-vote';
export const VOTES = { approved: { label: 'Approved', icon: 'check' }, waiting: { label: 'Waiting', icon: 'hourglass' } };

export function voteMark({ name, vote, photo, size = 28 }) {
  const v = VOTES[vote] ?? VOTES.waiting;
  const key = vote in VOTES ? vote : 'waiting';
  return `<span class="vote" part="vote" role="img" aria-label="${esc(name)}: ${v.label}" data-vote="${key}">`
    + `${humanAvatar({ name, photo, size, decorative: true })}<span class="badge ${key}" aria-hidden="true">${icon(v.icon, { size: 10 })}</span></span>`;
}

export const VOTE_CSS = `.vote { position: relative; display: inline-flex; }
.vote .badge { position: absolute; right: -3px; bottom: -3px; width: 16px; height: 16px; border-radius: 50%; display: inline-flex;
  align-items: center; justify-content: center; box-shadow: 0 0 0 2px var(--kr-surface); }
.vote .badge.approved { background: var(--kr-teal); color: var(--kr-on-accent); }
.vote .badge.waiting { background: var(--kr-warning); color: var(--kr-on-accent); }
.vote .badge .icon { stroke-width: 2.6; }`;

export const render = (m) => voteMark(m);

export class KrVote extends KrElement {
  static attrs = ['name', 'vote', 'photo', 'size', 'person-id'];
  static css = `:host { display: inline-flex; } ${VOTE_CSS}`;
  static render = render;
  model() { return { name: this.attr('name', this.attr('person-id', 'Someone')), vote: this.attr('vote', 'waiting'), photo: this.attr('photo'), size: this.num('size', 28) }; }
}

define(TAG, KrVote);
