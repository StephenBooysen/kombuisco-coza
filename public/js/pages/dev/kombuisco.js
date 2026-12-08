// /dev/kombuisco (development sign-in only): the KombuisCo component gallery (K01, R6.1). Every element of
// /kombuisco/components/manifest.json in every state it lists, from the samples in kombuisco-samples.js, in light or dark,
// comfortable or compact, at full width or side-panel width. /dev/styleguide stays the NooblyJS kit's page until the
// frame moves to KombuisCo (K17). Actions fired by the elements are written to the event log; the approval gate's are
// played back so its states can be walked through.
import { pageHead } from '/ui/js/components/index.js';
import { esc } from '/kombuisco/lib/format.js';
import { ICONS, icon } from '/kombuisco/icons.js';
import { SAMPLES } from './kombuisco-samples.js';

const THEME_TOKENS = ['bg', 'surface', 'sunken', 'chip', 'hover', 'border', 'border-strong', 'divider', 'ink', 'ink-2', 'muted', 'on-ink',
  'accent', 'accent-hover', 'accent-link', 'accent-soft', 'accent-tint', 'teal', 'teal-soft', 'warning', 'warning-soft', 'danger',
  'danger-soft', 'info-soft', 'neutral-soft', 'term', 'tier-opus', 'tier-sonnet', 'tier-haiku'];

const TYPE = [
  ['page', 'Page title · Bricolage 800 44'], ['page-2', 'Gate title · Bricolage 800 34'], ['card', 'Card title · Bricolage 700 22'],
  ['card-sm', 'Small card title · Bricolage 700 18'], ['lead', 'Lead · Figtree 400 17'], ['label', 'Label · Figtree 600 14.5'],
  ['caption', 'Caption · Figtree 600 12.5'], ['mono', 'PRD-031 · $0.41 · JetBrains Mono 400 13'],
];

const TOGGLES = [
  { key: 'theme', label: 'Theme', options: [['light', 'Light'], ['dark', 'Dark']] },
  { key: 'density', label: 'Density', options: [['comfortable', 'Comfortable'], ['compact', 'Compact']] },
  { key: 'width', label: 'Width', options: [['full', 'Full tab'], ['panel', 'Side panel 380 px']] },
];

function ensureTokens() {
  if (document.querySelector('link[data-kombuisco-tokens]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/kombuisco/tokens.css';
  link.dataset.kombuiscoTokens = '';
  document.head.append(link);
}

const toggles = (state) => TOGGLES.map((t) => `<div class="krg-toggle"><span class="krg-tl" id="krg-${t.key}">${t.label}</span>`
  + `<div class="krg-seg" role="group" aria-labelledby="krg-${t.key}">${t.options.map(([v, l]) => `<button type="button" data-set="${t.key}" data-value="${v}" aria-pressed="${state[t.key] === v}">${l}</button>`).join('')}</div></div>`).join('');

const tokensSection = () => `<section class="krg-comp" aria-labelledby="krg-tokens"><h3 id="krg-tokens" class="krg-h3">Tokens</h3>`
  + `<p class="krg-meta">Theme colours (<code>--kr-*</code>), switched by <code>data-theme</code>; density by <code>data-density</code>.</p>`
  + `<div class="krg-swatches">${THEME_TOKENS.map((t) => `<div class="krg-swatch"><span class="krg-chip" style="background:var(--kr-${t})"></span><code>--kr-${t}</code></div>`).join('')}</div>`
  + `<div class="krg-type">${TYPE.map(([k, l]) => `<p style="font:var(--kr-type-${k});letter-spacing:var(--kr-track-${k}, normal);margin:0">${esc(l)}</p>`).join('')}</div></section>`;

const iconsSpecimen = () => `<div class="krg-icons">${Object.keys(ICONS).map((n) => `<span class="krg-icon">${icon(n, { size: 20 })}<code>${n}</code></span>`).join('')}</div>`;

function specimen(tag, s, i) {
  const attrs = Object.entries(s.attrs ?? {}).map(([k, v]) => ` ${k}="${esc(v)}"`).join('');
  const body = s.icons ? iconsSpecimen() : `<${tag}${attrs} data-sample="${i}"></${tag}>`;
  const width = s.width ? ` style="max-width:${s.width}px"` : '';
  return `<figure class="krg-spec${s.inline ? ' krg-inline' : ''}"><div class="krg-stage"${width}>${body}</div><figcaption class="krg-cap">${esc(s.label ?? s.state)}</figcaption></figure>`;
}

function componentSection(c) {
  const samples = SAMPLES[c.tag] ?? [];
  const inline = samples.every((s) => s.inline);
  const facts = [
    c.attributes?.length ? `Attributes: ${c.attributes.map((a) => `<code>${a}</code>`).join(' ')}` : '',
    c.slots?.length ? `Slots: ${c.slots.map((a) => `<code>${a}</code>`).join(' ')}` : '',
    c.data ? `Data: <code>${esc(c.data)}</code>` : '',
    c.events?.length ? `Events: ${c.events.map((a) => `<code>${a}</code>`).join(' ')}` : '',
  ].filter(Boolean).join(' · ');
  return `<section class="krg-comp" id="${c.tag}" aria-labelledby="h-${c.tag}"><h3 class="krg-h3" id="h-${c.tag}"><code>&lt;${c.tag}&gt;</code></h3>`
    + `<p class="krg-meta">States: ${c.states.join(', ')}${facts ? ` · ${facts}` : ''}</p>`
    + `<div class="krg-specs${inline ? ' krg-row' : ''}">${samples.map((s, i) => specimen(c.tag, s, i)).join('')}</div></section>`;
}

export async function render(view, { ctx }) {
  // No chat dock here: the gallery needs the full content width to show the full-tab layouts.
  ensureTokens();
  const [manifest] = await Promise.all([
    fetch('/kombuisco/components/manifest.json').then((r) => r.json()),
    import('/kombuisco/components/index.js'),
  ]);
  if (ctx.isCurrent && !ctx.isCurrent()) return;
  const state = { theme: 'light', density: 'comfortable', width: 'full' };
  const groups = manifest.groups.map((g) => {
    const comps = manifest.components.filter((c) => c.group === g);
    return `<section class="krg-group" aria-labelledby="g-${esc(g.replace(/\W+/g, '-'))}"><h2 class="krg-h2" id="g-${esc(g.replace(/\W+/g, '-'))}">${esc(g)}</h2>${comps.map(componentSection).join('')}</section>`;
  }).join('');

  view.innerHTML = `${pageHead({ eyebrow: 'KombuisCo · Development', title: 'KombuisCo components',
    lead: `Every kr- element in every state of Components.html: ${manifest.components.length} elements. Switch theme, density and width to check each.` })}`
    + `<div class="krg kr-surface" data-theme="light" data-density="comfortable" data-width="full">`
    + `<div class="krg-bar">${toggles(state)}<p class="krg-log" role="status" aria-live="polite">Actions you take appear here.</p></div>`
    + `<div class="krg-main">${tokensSection()}${groups}</div></div>`;

  const root = view.querySelector('.krg');
  for (const el of root.querySelectorAll('[data-sample]')) {
    const s = SAMPLES[el.localName][Number(el.dataset.sample)];
    if (s.data !== undefined) el.data = structuredClone(s.data);
  }

  root.querySelector('.krg-bar').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-set]');
    if (!b) return;
    state[b.dataset.set] = b.dataset.value;
    root.dataset[b.dataset.set] = b.dataset.value;
    for (const x of root.querySelectorAll(`button[data-set="${b.dataset.set}"]`)) x.setAttribute('aria-pressed', String(x === b));
  });

  // Play the actions back, so states can be walked through without a server.
  const log = root.querySelector('.krg-log');
  const events = new Set(manifest.components.flatMap((c) => c.events ?? []));
  for (const type of events) {
    root.addEventListener(type, (e) => {
      const from = e.composedPath().find((n) => n.localName?.startsWith('kr-'))?.localName ?? 'an element';
      log.textContent = `${type} from <${from}> ${JSON.stringify(e.detail ?? {})}`;
      const gate = e.target.closest?.('kr-approval-gate') ?? (e.target.localName === 'kr-approval-gate' ? e.target : null);
      if (!gate) return;
      if (type === 'kr-approve') gate.setAttribute('state', 'approved');
      if (type === 'kr-send-back') { gate.data = { ...gate.data, reason: e.detail.reason }; gate.setAttribute('state', 'sent-back'); }
      if (type === 'kr-undo') gate.setAttribute('state', 'review');
    });
  }
}
