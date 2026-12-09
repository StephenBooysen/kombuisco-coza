// Strategic themes (K09, R2): the second tab of the Portfolios page, on the list layout. Each theme with its status,
// horizon, how far its measures have come, and the portfolios that support it. A new theme starts Proposed; it is
// Active once it has a measure. Data: GET /v1/themes, /v1/portfolios; POST /v1/themes.
import { mountList } from '/kombuisco/layouts/list.js';
import { esc, enc, BASE, wordsOf, all, write, problemText, tabsHtml, headHtml, button, field, readForm, say, sayHtml, titleIn, percent } from './common.js';

const STATUSES = ['proposed', 'active', 'achieved', 'retired'];

/** A theme's progress: the mean of its measures' progress, as the API's rules count it (baseline to target). */
export function themeProgress(measures = []) {
  const values = measures.map((m) => {
    const [b, t, c] = [Number(m.baseline), Number(m.target), Number(m.current)];
    if (![b, t, c].every(Number.isFinite) || m.current == null || m.current === '') return null;
    if (t === b) return c === t ? 1 : 0;
    return Math.max(0, Math.min(1, (c - b) / (t - b)));
  }).filter((v) => v !== null);
  return values.length ? values.reduce((a, v) => a + v, 0) / values.length : null;
}

export async function render(view, { ctx }) {
  const w = wordsOf(ctx);
  const { signal } = ctx;
  ctx.setTitle(w('themes.title'));
  const canWrite = ctx.can('draft');
  const portfolios = await all('portfolios', { signal }).catch(() => []);

  view.innerHTML = `<div class="pl">
    ${headHtml({ title: w('themes.title'), lead: w('themes.lead'), actions: canWrite ? button(w('themes.new'), 'data-action="new" aria-expanded="false"', 'primary') : '' })}
    ${tabsHtml(w, 'themes')}
    ${canWrite ? `<form class="pl-form pl-panel" data-form="new" hidden aria-label="${esc(w('themes.new'))}">
      <h2 class="pl-h2">${esc(w('themes.new'))}</h2>
      <div class="pl-grid">
        ${field({ name: 'title', label: w('fields.name'), required: true })}
        ${field({ name: 'horizon', label: w('fields.horizon'), hint: w('hints.horizon') })}
        ${field({ name: 'executive_owner', label: w('fields.executive_owner'), hint: w('hints.person') })}
      </div>
      ${field({ name: 'success', label: w('fields.success'), type: 'textarea', rows: 2 })}
      ${field({ name: 'supports', label: w('fields.supported_by'), type: 'checks', options: portfolios.map((p) => ({ value: p.id, label: p.title })), hint: w('hints.no_portfolios') })}
      <div class="pl-buttons"><button class="kr-btn kr-btn--primary" type="submit">${esc(w('themes.create'))}</button>${button(w('cancel'), 'data-action="cancel"')}</div>
      ${sayHtml()}
    </form>` : ''}
    <div data-list></div>
  </div>`;

  mountList(view.querySelector('[data-list]'), {
    id: 'product.themes',
    t: ctx.t,
    signal,
    personId: ctx.person?.id,
    density: ctx.density,
    load: () => all('themes', { signal }),
    filters: STATUSES.map((s) => ({ id: s, label: w(`theme_status.${s}`), group: 'status', test: (r) => r.status === s })),
    table: {
      caption: w('themes.title'),
      columns: [
        { key: 'title', label: w('columns.theme'), kind: 'link' },
        { key: 'status', label: w('columns.status') },
        { key: 'horizon', label: w('columns.horizon') },
        { key: 'progress', label: w('columns.progress'), align: 'end' },
        { key: 'supports', label: w('columns.supported_by'), hideNarrow: true },
      ],
      row: (r) => ({
        id: r.id,
        title: { text: r.title, href: `${BASE}/themes/${enc(r.id)}` },
        status: w(`theme_status.${r.status ?? 'proposed'}`),
        horizon: r.horizon ?? '',
        progress: percent(themeProgress(r.measures)),
        supports: (r.supports ?? []).map((id) => titleIn(portfolios, id)).join(', '),
      }),
    },
    empty: { heading: w('themes.empty_heading'), body: w('themes.empty_body') },
  });

  view.addEventListener('click', (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    const form = view.querySelector('[data-form="new"]');
    if (!form || !['new', 'cancel'].includes(action)) return;
    form.hidden = action === 'cancel' ? true : !form.hidden;
    view.querySelector('[data-action="new"]')?.setAttribute('aria-expanded', String(!form.hidden));
    if (!form.hidden) form.querySelector('input')?.focus();
  }, { signal });
  view.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-form="new"]');
    if (!form) return;
    e.preventDefault();
    const values = readForm(form);
    try {
      const { data } = await write('POST', 'themes', { body: { ...values, supports: values.supports ?? [] }, signal });
      ctx.navigate(`/themes/${enc(data.id)}`);
    } catch (err) {
      say(form, problemText(err), 'error');
    }
  }, { signal });
}

