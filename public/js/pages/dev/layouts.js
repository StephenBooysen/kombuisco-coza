// /dev/layouts (development sign-in only, K08): the list layout over this factory's own work items (GET /v1/work-items),
// so the toolbar, the filters, saved views, the list, board and timeline views, compact density and the empty state can
// be tried on real records. Nothing here is sample content: an empty factory shows the empty state.
import { html } from '/ui/js/html.js';
import { pageHead } from '/ui/js/components/index.js';
import { mountList } from '/kombuisco/layouts/list.js';
import { STATUS } from '/kombuisco/lib/vocab.js';
import { v1get } from '/js/frame/v1.js';
import { recordHref } from '../home/record.js';

const TYPES = ['idea', 'epic', 'feature', 'story', 'task', 'defect'];
const COLUMNS = ['draft', 'in-progress', 'waiting-for-approval', 'approved', 'done'];
const label = (s) => STATUS[s]?.label ?? s;

export async function render(view, { ctx }) {
  const { t, signal } = ctx;
  view.innerHTML = String(html`${pageHead({ eyebrow: `${ctx.brand.name} · Development`, title: 'Kombuis layouts', lead: 'The list layout over this factory’s work items.' })}<div data-list-host></div>`);
  const list = mountList(view.querySelector('[data-list-host]'), {
    id: 'dev-work-items',
    t,
    signal,
    personId: ctx.person?.id,
    density: ctx.density,
    modes: ['list', 'board', 'timeline'],
    // The portfolio chosen in the frame narrows the list to its products' work items.
    load: async () => {
      const items = (await v1get('work-items', { query: { limit: 200 }, signal })).items ?? [];
      const inIt = new Set((ctx.portfolio?.products ?? []).map((p) => String(p).toLowerCase()));
      return ctx.portfolio ? items.filter((r) => inIt.has(String(r.product ?? '').toLowerCase())) : items;
    },
    filters: [
      ...TYPES.map((type) => ({ id: type, label: type[0].toUpperCase() + type.slice(1), group: 'type', test: (r) => r.type === type })),
      { id: 'open', label: 'Open', test: (r) => !['done', 'approved'].includes(r.status) },
    ],
    table: {
      caption: 'Work items',
      columns: [{ key: 'id', label: 'ID', kind: 'mono' }, { key: 'title', label: 'Title', kind: 'link' }, { key: 'type', label: 'Type' }, { key: 'status', label: 'Status', kind: 'status' }, { key: 'product', label: 'Product', hideNarrow: true }],
      row: (r) => ({ id: r.id, title: { text: r.title ?? r.id, href: recordHref(r.id) }, type: r.type, status: r.status ? { status: r.status, label: label(r.status) } : '', product: r.product ?? '' }),
    },
    board: {
      label: 'Work items by status',
      columns: COLUMNS.map((s) => ({ id: s, name: label(s) })),
      columnOf: (r) => (COLUMNS.includes(r.status) ? r.status : 'draft'),
      card: (r) => ({ id: r.id, title: r.title ?? r.id, href: recordHref(r.id), meta: `${r.id} · ${r.type}`, status: r.status }),
    },
    timeline: { dateOf: (r) => r.created_at, item: (r) => ({ id: r.id, title: r.title ?? r.id, href: recordHref(r.id), meta: r.type, status: r.status }) },
    empty: { heading: 'No work items yet', body: 'Ideas, epics, stories and tasks appear here as people and teammates create them.' },
  });
  ctx.onPortfolio(() => list.reload());
}
