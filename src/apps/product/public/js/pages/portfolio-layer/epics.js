// Portfolio epics (K09, R6): the Epics tab of the Portfolios page, the portfolio Kanban on the list layout's board
// (Funnel, Reviewing, Analysing, Ready, Implementing, Done), each column with what it means, the WIP note for the
// portfolio chosen in the frame's switcher, and a list view ranked by WSJF. Data: GET /v1/portfolio-epics,
// /v1/portfolios.
import { mountList } from '/kombuisco/layouts/list.js';
import { esc, enc, BASE, wordsOf, all, tabsHtml, headHtml, titleIn } from './common.js';

export const STAGES = ['captured', 'reviewing', 'analysing', 'ready', 'implementing', 'done'];

export async function render(view, { ctx }) {
  const w = wordsOf(ctx);
  const { signal } = ctx;
  ctx.setTitle(w('epics.title'));
  const canWrite = ctx.can('draft');
  const portfolios = await all('portfolios', { signal }).catch(() => []);

  const wipNote = () => {
    const chosen = portfolios.find((p) => p.id === ctx.portfolio?.id);
    if (!chosen) return w('epics.wip_all');
    return w('epics.wip', { portfolio: chosen.title, limit: chosen.wip_limit_in_force, n: chosen.implementing ?? 0 });
  };

  view.innerHTML = `<div class="pl">
    ${headHtml({ title: w('epics.title'), lead: w('epics.lead'), actions: canWrite && portfolios.length ? `<a class="kr-btn kr-btn--primary" href="${BASE}/portfolio-epics/new">${esc(w('epics.new'))}</a>` : '' })}
    ${tabsHtml(w, 'epics')}
    <p class="pl-note" data-wip>${esc(wipNote())}</p>
    <details class="pl-stages"><summary>${esc(w('epics.what_stages_mean'))}</summary>
      <dl>${STAGES.map((s) => `<div><dt>${esc(w(`stages.${s}`))}</dt><dd>${esc(w(`stage_help.${s}`))}</dd></div>`).join('')}</dl>
    </details>
    <div data-list></div>
  </div>`;

  const inScope = (r) => !ctx.portfolio?.id || r.portfolio === ctx.portfolio.id;
  const list = mountList(view.querySelector('[data-list]'), {
    id: 'product.portfolio-epics',
    t: ctx.t,
    signal,
    personId: ctx.person?.id,
    density: ctx.density,
    modes: ['board', 'list'],
    load: async () => (await all('portfolio-epics', { signal })).filter(inScope),
    filters: portfolios.map((p) => ({ id: p.id, label: p.title, group: 'portfolio', test: (r) => r.portfolio === p.id })),
    board: {
      label: w('epics.board'),
      columns: STAGES.map((s) => ({ id: s, name: w(`stages.${s}`) })),
      columnOf: (r) => r.stage ?? 'captured',
      card: (r) => ({
        id: r.id,
        title: r.title,
        href: `${BASE}/portfolio-epics/${enc(r.id)}`,
        meta: [titleIn(portfolios, r.portfolio), r.wsjf != null ? w('epics.wsjf', { n: r.wsjf }) : '', r.size ?? ''].filter(Boolean).join(' · '),
        ...((r.gonogo ?? []).some((d) => d.status === 'open') ? { status: 'waiting-for-approval', statusLabel: w('epics.decision_open') } : {}),
      }),
    },
    table: {
      caption: w('epics.title'),
      columns: [
        { key: 'id', label: w('columns.id'), kind: 'mono' },
        { key: 'title', label: w('columns.epic'), kind: 'link' },
        { key: 'stage', label: w('columns.stage') },
        { key: 'portfolio', label: w('columns.portfolio'), hideNarrow: true },
        { key: 'wsjf', label: w('columns.wsjf'), align: 'end' },
        { key: 'size', label: w('columns.size'), align: 'end', hideNarrow: true },
      ],
      row: (r) => ({
        id: r.id,
        title: { text: r.title, href: `${BASE}/portfolio-epics/${enc(r.id)}` },
        stage: w(`stages.${r.stage ?? 'captured'}`),
        portfolio: titleIn(portfolios, r.portfolio),
        wsjf: r.wsjf ?? '',
        size: r.size ?? '',
      }),
    },
    empty: { heading: w('epics.empty_heading'), body: w(portfolios.length ? 'epics.empty_body' : 'epics.no_portfolio') },
  });

  ctx.onPortfolio(() => {
    view.querySelector('[data-wip]').textContent = wipNote();
    list.reload();
  });
}
