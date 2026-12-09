// The products register (K09, R5.1): the Products tab of the Portfolios page, on the list layout. Each product with its
// key, portfolio, owner, stage, the value streams it delivers a step of, the systems it syncs with, its teammates and
// its budget; filters by stage. A sunset product takes no new epics; a retired one is read-only.
// Data: GET /v1/products, /v1/portfolios.
import { mountList } from '/kombuisco/layouts/list.js';
import { esc, enc, BASE, wordsOf, all, tabsHtml, headHtml, titleIn, money } from './common.js';

export const PRODUCT_STAGES = ['discovery', 'in-build', 'live', 'sunset', 'retired'];
const PILL = { discovery: 'draft', 'in-build': 'in-progress', live: 'live', sunset: 'waiting', retired: 'rejected' };
export const stagePill = (w, stage) => ({ status: PILL[stage] ?? 'draft', label: w(`product_stages.${stage ?? 'discovery'}`) });

export async function render(view, { ctx }) {
  const w = wordsOf(ctx);
  const { signal } = ctx;
  ctx.setTitle(w('products.title'));
  const canWrite = ctx.can('draft');
  const portfolios = await all('portfolios', { signal }).catch(() => []);

  view.innerHTML = `<div class="pl">
    ${headHtml({ title: w('products.title'), lead: w('products.lead'), actions: canWrite ? `<a class="kr-btn kr-btn--primary" href="${BASE}/products/new">${esc(w('products.new'))}</a>` : '' })}
    ${tabsHtml(w, 'products')}
    <p class="pl-note">${esc(w('products.sunset_note'))}</p>
    <div data-list></div>
  </div>`;

  const inScope = (r) => !ctx.portfolio?.id || r.portfolio === ctx.portfolio.id;
  const list = mountList(view.querySelector('[data-list]'), {
    id: 'product.products',
    t: ctx.t,
    signal,
    personId: ctx.person?.id,
    density: ctx.density,
    load: async () => (await all('products', { signal })).filter(inScope),
    filters: PRODUCT_STAGES.map((s) => ({ id: s, label: w(`product_stages.${s}`), group: 'stage', test: (r) => (r.stage ?? 'discovery') === s })),
    table: {
      caption: w('products.title'),
      columns: [
        { key: 'title', label: w('columns.product'), kind: 'link' },
        { key: 'key', label: w('columns.key'), kind: 'mono' },
        { key: 'portfolio', label: w('columns.portfolio'), hideNarrow: true },
        { key: 'owner', label: w('columns.owner'), hideNarrow: true },
        { key: 'stage', label: w('columns.stage'), kind: 'status' },
        { key: 'streams', label: w('columns.value_streams'), align: 'end', hideNarrow: true },
        { key: 'syncs', label: w('columns.syncs_with'), hideNarrow: true },
        { key: 'teammates', label: w('columns.teammates'), align: 'end' },
        { key: 'budget', label: w('columns.budget'), align: 'end', hideNarrow: true },
      ],
      row: (r) => ({
        id: r.id,
        title: { text: r.title, href: `${BASE}/products/${enc(r.id)}` },
        key: r.key ?? '',
        portfolio: r.portfolio ? titleIn(portfolios, r.portfolio) : w('none'),
        owner: r.owner ?? '',
        stage: stagePill(w, r.stage),
        streams: (r.value_streams ?? []).length,
        syncs: Object.keys(r.integrations ?? {}).map((k) => w(`integrations.${k}`)).join(', '),
        teammates: (r.teammates ?? []).length,
        budget: money(r.budget_year),
      }),
    },
    empty: { heading: w('products.empty_heading'), body: w('products.empty_body') },
  });
  ctx.onPortfolio(() => list.reload());
}
