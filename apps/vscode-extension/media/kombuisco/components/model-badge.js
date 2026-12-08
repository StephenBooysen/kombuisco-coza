// <kr-model-badge model="sonnet">: the tier swatch and the model name. The tiers differ in lightness; the name is the meaning.
import { KrElement, define } from '../lib/base.js';
import { esc } from '../lib/format.js';
import { MODELS } from '../lib/vocab.js';

export const TAG = 'kr-model-badge';

export function modelChip(model) {
  const key = model in MODELS ? model : null;
  const label = key ? MODELS[key].label : String(model ?? '');
  const swatch = key ? `var(--kr-tier-${key})` : 'var(--kr-muted)';
  return `<span class="chip" part="badge" data-model="${esc(key ?? 'other')}"><span class="sw" style="background:${swatch}" aria-hidden="true"></span>${esc(label)}</span>`;
}

export const render = ({ model }) => modelChip(model);

export class KrModelBadge extends KrElement {
  static attrs = ['model'];
  static css = ':host { display: inline-flex; vertical-align: middle; }';
  static render = render;
  model() { return { model: this.attr('model', 'sonnet') }; }
}

define(TAG, KrModelBadge);
