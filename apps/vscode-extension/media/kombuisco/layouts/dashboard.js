// The dashboard layout (K08, R3.1, R3.4): a grid of panels, each loading on its own, so one slow or failing source
// never blanks the page. Each panel shows <kr-state> while it loads, on error (with Try again) and when it has nothing
// to show; otherwise the panel's own draw(). Words from copy.yaml through `t` (layouts.dashboard.*).
import { esc } from '../lib/format.js';
import '../components/state.js';

/**
 * Mounts a dashboard into `host`.
 * @param {HTMLElement} host
 * @param {object} o
 * @param {Function} o.t
 * @param {{ id, title, wide?, load(o: { signal }), draw(el, data), isEmpty?(data), empty?: { heading, body } }[]} o.panels
 * @param {AbortSignal} [o.signal]
 */
export function mountDashboard(host, { t, panels, signal }) {
  host.innerHTML = `<div class="kr-dash">${panels.map((p) => `<section class="kr-dash__panel${p.wide ? ' kr-dash__panel--wide' : ''}" data-panel="${esc(p.id)}" aria-labelledby="kr-dash-${esc(p.id)}">`
    + `<h2 class="kr-dash__title" id="kr-dash-${esc(p.id)}">${esc(p.title)}</h2><div class="kr-dash__body"></div></section>`).join('')}</div>`;

  const bodyOf = (p) => host.querySelector(`[data-panel="${CSS.escape(p.id)}"] .kr-dash__body`);
  const state = (kind, heading, body) => `<kr-state kind="${kind}"${heading ? ` heading="${esc(heading)}"` : ''}${body ? ` body="${esc(body)}"` : ''}`
    + `${kind === 'loading' ? ` label="${esc(t('layouts.dashboard.loading'))}"` : ''}${kind === 'error' ? ` action="${esc(t('layouts.list.retry'))}"` : ''}></kr-state>`;

  async function load(p) {
    const el = bodyOf(p);
    el.innerHTML = state('loading');
    try {
      const data = await p.load({ signal });
      if (signal?.aborted) return;
      if (p.isEmpty?.(data)) { el.innerHTML = state('empty', p.empty?.heading ?? t('layouts.list.empty_heading'), p.empty?.body); return; }
      el.replaceChildren();
      p.draw(el, data);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      el.innerHTML = state('error', t('layouts.dashboard.error_heading'), err.message);
    }
  }

  host.addEventListener('kr-retry', (e) => {
    const id = e.target.closest('[data-panel]')?.dataset.panel;
    const p = panels.find((x) => x.id === id);
    if (p) load(p);
  }, { signal });
  for (const p of panels) load(p);
  return { reload: () => panels.forEach(load) };
}
