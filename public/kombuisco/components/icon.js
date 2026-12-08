// <kr-icon name="gate" label="…">: one icon of the KombuisCo set. Decorative unless it has a label.
import { KrElement, define } from '../lib/base.js';
import { icon, ICONS } from '../icons.js';

export const TAG = 'kr-icon';

export const render = ({ name, label, size }) => icon(ICONS[name] ? name : 'more', { label, size });

export class KrIcon extends KrElement {
  static attrs = ['name', 'label', 'size'];
  static css = ':host { display: inline-flex; vertical-align: middle; color: inherit; }';
  static render = render;
  model() { return { name: this.attr('name', 'more'), label: this.attr('label') || undefined, size: this.num('size', 18) }; }
}

define(TAG, KrIcon);
