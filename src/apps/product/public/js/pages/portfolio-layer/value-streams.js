// Value streams (K09, R3): the third tab of the Portfolios page, on the list layout. Each stream with its portfolio,
// who it serves, its steps and the products that deliver them, and its target flow time. A stream belongs to one
// portfolio. Data: GET /v1/value-streams, /v1/portfolios; POST /v1/value-streams.
import { mountList } from '/kombuisco/layouts/list.js';
import { esc, enc, BASE, wordsOf, all, write, problemText, tabsHtml, headHtml, button, field, readForm, say, sayHtml, titleIn, optionsOf } from './common.js';

export async function render(view, { ctx }) {
  const w = wordsOf(ctx);
  const { signal } = ctx;
  ctx.setTitle(w('value_streams.title'));
  const canWrite = ctx.can('draft');
  const portfolios = await all('portfolios', { signal }).catch(() => []);
  const chosen = ctx.portfolio?.id ?? '';

  view.innerHTML = `<div class="pl">
    ${headHtml({ title: w('value_streams.title'), lead: w('value_streams.lead'), actions: canWrite && portfolios.length ? button(w('value_streams.new'), 'data-action="new" aria-expanded="false"', 'primary') : '' })}
    ${tabsHtml(w, 'value-streams')}
    ${canWrite ? `<form class="pl-form pl-panel" data-form="new" hidden aria-label="${esc(w('value_streams.new'))}">
      <h2 class="pl-h2">${esc(w('value_streams.new'))}</h2>
      <div class="pl-grid">
        ${field({ name: 'title', label: w('fields.name'), required: true })}
        ${field({ name: 'portfolio', label: w('fields.portfolio'), type: 'select', value: chosen, options: optionsOf(portfolios), required: true })}
        ${field({ name: 'serves', label: w('fields.serves') })}
        ${field({ name: 'target_flow_h', label: w('fields.target_flow_h'), type: 'number', min: 0, step: 1 })}
      </div>
      <div class="pl-buttons"><button class="kr-btn kr-btn--primary" type="submit">${esc(w('value_streams.create'))}</button>${button(w('cancel'), 'data-action="cancel"')}</div>
      ${sayHtml()}
    </form>` : ''}
    <div data-list></div>
  </div>`;

  mountList(view.querySelector('[data-list]'), {
    id: 'product.value-streams',
    t: ctx.t,
    signal,
    personId: ctx.person?.id,
    density: ctx.density,
    load: () => all('value-streams', { signal }),
    filters: portfolios.map((p) => ({ id: p.id, label: p.title, group: 'portfolio', test: (r) => r.portfolio === p.id })),
    table: {
      caption: w('value_streams.title'),
      columns: [
        { key: 'title', label: w('columns.value_stream'), kind: 'link' },
        { key: 'portfolio', label: w('columns.portfolio') },
        { key: 'serves', label: w('columns.serves'), hideNarrow: true },
        { key: 'steps', label: w('columns.steps'), align: 'end' },
        { key: 'products', label: w('columns.products'), align: 'end' },
        { key: 'target', label: w('columns.target_flow'), align: 'end', hideNarrow: true },
      ],
      row: (r) => ({
        id: r.id,
        title: { text: r.title, href: `${BASE}/value-streams/${enc(r.id)}` },
        portfolio: titleIn(portfolios, r.portfolio),
        serves: r.serves ?? '',
        steps: (r.steps ?? []).length,
        products: new Set((r.steps ?? []).flatMap((s) => s.products ?? [])).size,
        target: r.target_flow_h != null ? w('hours', { n: r.target_flow_h }) : '',
      }),
    },
    empty: { heading: w('value_streams.empty_heading'), body: w(portfolios.length ? 'value_streams.empty_body' : 'value_streams.no_portfolio') },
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
    try {
      const { data } = await write('POST', 'value-streams', { body: readForm(form), signal });
      ctx.navigate(`/value-streams/${enc(data.id)}`);
    } catch (err) {
      say(form, problemText(err), 'error');
    }
  }, { signal });
}
