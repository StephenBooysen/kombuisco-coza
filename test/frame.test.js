// K08: the frame's pure parts, without a server: the rail from shell.yaml (parse, check, one person's rail), the
// browser's model (which studio and item are current, the badges, the words), and the layouts' functions (a list's
// view, the timeline, a record's properties, links and delivery flow, the markdown body).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import yaml from 'js-yaml';
import { parseShell, checkRail, railFor, appFor } from '../src/shell/rail.js';
import { mergeCopy } from '../src/shell/index.js';
import { groupOf, currentItem, itemBadge, groupBadge, words, wordsFor, sectionsOf, themeOf } from '../public/js/frame/model.js';
import { applyView, renderTimeline, readViews, writeViews, COMPACT_AT } from '../public/kombuisco/layouts/list.js';
import { propertiesOf, linksOf, flowOf, renderHead, renderTab } from '../public/kombuisco/layouts/record.js';
import { stageOfGate } from '../public/kombuisco/layouts/gate.js';
import { renderMarkdown } from '../public/kombuisco/lib/markdown.js';
import { readPrefs, writePrefs } from '../public/js/frame/prefs.js';

const seedYaml = async (name) => yaml.load(await fs.readFile(new URL(`../src/seed/data/system/config/${name}`, import.meta.url), 'utf8'));

test('shell.yaml: the nine studio groups in order, Home with four items, nothing it should leave off, and no problems', async () => {
  const { groups, problems } = parseShell(await seedYaml('shell.yaml'));
  assert.deepEqual(problems, []);
  assert.deepEqual(groups.map((g) => g.key), ['home', 'product', 'design', 'build', 'ops', 'security', 'commons', 'teammates', 'console']);
  assert.deepEqual(groups.find((g) => g.key === 'home').items.map((i) => i.route), ['/', '/home/approvals', '/home/activity', '/home/metrics']);
  const routes = groups.flatMap((g) => g.items.map((i) => i.route));
  for (const off of ['/home/overview', '/home/lifecycle', '/home/teams', '/factory/campaigns']) assert.ok(!routes.includes(off), `${off} is off the rail`);
  assert.equal(groups.find((g) => g.key === 'commons').divider, true);
  assert.deepEqual(groups.find((g) => g.key === 'console').roles, ['Owner']);
});

test('shell.yaml problems are named and the rest of the rail still draws', () => {
  const { groups, problems } = parseShell({
    groups: [
      { key: 'home', label: 'Home', items: [{ label: 'For you', route: '/' }, { label: 'Again', route: '/' }] },
      { key: 'home', label: 'Twice', items: [{ label: 'x', route: '/x' }] },
      { label: 'No key', items: [] },
      { key: 'odd', label: 'Odd', roles: ['Wizard'], items: [{ label: 'No route' }, { label: 'Fine', route: '/fine/' }] },
    ],
  });
  assert.deepEqual(groups.map((g) => g.key), ['home', 'odd']);
  assert.deepEqual(groups[1].items.map((i) => i.route), ['/fine'], 'a trailing slash is trimmed');
  for (const words of ['listed twice in home', 'group home is listed twice', 'group 3 has no key', 'item 1 of odd has no route', 'Wizard is not an access role']) {
    assert.ok(problems.some((p) => p.includes(words)), `problems name "${words}": ${problems.join('; ')}`);
  }
  assert.deepEqual(parseShell(null).problems, ['shell.yaml has no groups: list']);
});

const APPS = [
  { name: 'home', mountPath: '/', state: 'ready', icon: 'home', nav: [{ key: 'for-you', path: '/' }, { key: 'approvals', path: '/home/approvals', badge: 'approvals' }, { key: 'overview', path: '/home/overview' }] },
  { name: 'product', mountPath: '/product', state: 'ready', nav: [{ key: 'overview', path: '/' }, { key: 'board', path: '/board', icon: 'board' }] },
  { name: 'factory', mountPath: '/factory', state: 'unavailable', nav: [] },
  { name: 'platform', mountPath: '/platform', state: 'ready', nav: [{ key: 'settings', path: '/settings' }] },
];
const GROUPS = parseShell({
  groups: [
    { key: 'home', label: 'Home', items: [{ label: 'For you', route: '/' }, { label: 'Approvals inbox', route: '/home/approvals' }] },
    { key: 'product', label: 'Product', items: [{ label: 'Overview', route: '/product' }, { label: 'Board', route: '/product/board', section: 'Delivery' }, { label: 'Gone', route: '/product/gone' }] },
    { key: 'build', label: 'Build', items: [{ label: 'The line', route: '/factory/line' }] },
    { key: 'console', label: 'Console', roles: ['Owner'], items: [{ label: 'Settings', route: '/platform/settings' }] },
    { key: 'nowhere', label: 'Nowhere', items: [{ label: 'x', route: '/nope/x' }] },
  ],
}).groups;

test('appFor takes the longest mount path, as the frame routes', () => {
  assert.equal(appFor(APPS, '/product/board').name, 'product');
  assert.equal(appFor(APPS, '/home/approvals').name, 'home');
  assert.equal(appFor(APPS, '/productish').name, 'home');
});

test('checkRail names a page no app serves and app pages on no studio', () => {
  const { missing, unlisted } = checkRail(GROUPS, APPS);
  assert.deepEqual(missing.map((m) => m.route).sort(), ['/nope/x', '/product/gone']);
  assert.deepEqual(unlisted.map((u) => u.route), ['/home/overview'], 'Overview is routable but on no group');
});

test('railFor: one person\'s rail resolves each item to its app, keeps an unavailable app\'s items, and drops what they may not see', () => {
  const owner = railFor(GROUPS, { apps: APPS, accessRole: 'Owner' });
  assert.deepEqual(owner.map((g) => g.key), ['home', 'product', 'build', 'console']);
  const product = owner.find((g) => g.key === 'product');
  assert.deepEqual(product.items.map((i) => [i.key, i.href, i.icon, i.section]), [['product:overview', '/product', 'dot', null], ['product:board', '/product/board', 'board', 'Delivery']]);
  assert.equal(product.href, '/product');
  assert.equal(owner.find((g) => g.key === 'home').items[1].badge, 'approvals');
  assert.deepEqual(owner.find((g) => g.key === 'build').items.map((i) => [i.state, i.nav]), [['unavailable', null]]);
  const viewer = railFor(GROUPS, { apps: APPS.map((a) => (a.name === 'home' ? { ...a, nav: a.nav.filter((r) => r.key !== 'approvals') } : a)), accessRole: 'Viewer' });
  assert.deepEqual(viewer.map((g) => g.key), ['home', 'product', 'build'], 'the Console is the Owner\'s');
  assert.deepEqual(viewer[0].items.map((i) => i.label), ['For you'], 'a nav row this person lacks the permission for is left off');
});

test('the frame model: the current studio and item, badges, sections, theme', () => {
  const rail = railFor(GROUPS, { apps: APPS, accessRole: 'Owner' });
  assert.equal(groupOf(rail, { app: 'product', nav: 'board', pathname: '/product/board' }).key, 'product');
  assert.equal(groupOf(rail, { app: 'home', nav: null, pathname: '/home/records/EP-031' }).key, 'home', 'a page on no item falls to its app\'s group');
  assert.equal(groupOf(rail, { app: 'dev', nav: null, pathname: '/dev/styleguide' }), null);
  const product = rail.find((g) => g.key === 'product');
  assert.equal(currentItem(product, { app: 'product', nav: null, pathname: '/product/board/x' }).key, 'product:board');
  const status = { home: { badges: { approvals: 3 } } };
  const home = rail.find((g) => g.key === 'home');
  assert.equal(itemBadge(home.items[1], status), 3);
  assert.equal(itemBadge(home.items[0], status), 0);
  assert.equal(groupBadge(home, status), 3);
  assert.deepEqual(sectionsOf(product.items).map((s) => [s.name, s.items.length]), [[null, 1], ['Delivery', 1]]);
  assert.equal(themeOf('system', true), 'dark');
  assert.equal(themeOf('light', true), 'light');
  assert.equal(themeOf(undefined, false), 'light');
});

test('copy.yaml: words by key with their blanks filled; a missing line shows its key; the data folder\'s file wins line by line', async () => {
  const copy = await seedYaml('copy.yaml');
  const t = wordsFor(copy, { name: 'Kombuis' });
  assert.equal(t('frame.rail_label'), 'Kombuis studios');
  assert.equal(t('frame.search.none', { q: 'slots' }), 'Nothing matches “slots”.');
  assert.equal(t('frame.no.such.line'), 'frame.no.such.line');
  assert.equal(words({ a: { b: 'Hi {who}' } }, 'a.b'), 'Hi {who}', 'a blank with no value stays visible');
  const merged = mergeCopy(copy, { frame: { search: { placeholder: 'Find anything' } } });
  assert.equal(merged.frame.search.placeholder, 'Find anything');
  assert.equal(merged.frame.search.shortcut, copy.frame.search.shortcut);
  for (const key of ['layouts.list.retry', 'layouts.record.tabs.activity', 'layouts.gate.decided', 'layouts.flow.label', 'home.person.access_role']) {
    assert.notEqual(t(key), key, `copy.yaml has ${key}`);
  }
});

const ROWS = [
  { id: 'TK-1', title: 'Slot picker', status: 'in-progress', team: 'web', at: '2026-11-02T09:00:00Z' },
  { id: 'TK-2', title: 'Slot hold', status: 'draft', team: 'api', at: '2026-12-01T09:00:00Z' },
  { id: 'TK-3', title: 'Tests from the criteria', status: 'done', team: 'web', at: null },
];
const FILTERS = [
  { id: 'web', label: 'Web', test: (r) => r.team === 'web', group: 'team' },
  { id: 'api', label: 'API', test: (r) => r.team === 'api', group: 'team' },
  { id: 'open', label: 'Open', test: (r) => r.status !== 'done' },
];

test('the list layout: filters in one group are alternatives, groups narrow, then the search', () => {
  assert.deepEqual(applyView(ROWS, { filters: FILTERS, pressed: ['web'] }).map((r) => r.id), ['TK-1', 'TK-3']);
  assert.deepEqual(applyView(ROWS, { filters: FILTERS, pressed: ['web', 'api'] }).map((r) => r.id), ['TK-1', 'TK-2', 'TK-3']);
  assert.deepEqual(applyView(ROWS, { filters: FILTERS, pressed: ['web', 'open'] }).map((r) => r.id), ['TK-1']);
  assert.deepEqual(applyView(ROWS, { q: 'slot HOLD' }).map((r) => r.id), ['TK-2']);
  assert.equal(COMPACT_AT, 50);
});

test('the list layout: the timeline groups rows by month, oldest first, undated last; saved views keep per person and list', () => {
  const t = (k) => ({ 'layouts.list.no_date': 'No date yet' })[k] ?? k;
  const html = renderTimeline(ROWS, { dateOf: (r) => r.at, item: (r) => ({ id: r.id, title: r.title, href: `/home/records/${r.id}` }), t });
  const order = ['November 2026', 'December 2026', 'No date yet'].map((label) => html.indexOf(label));
  assert.ok(order.every((i) => i >= 0) && order[0] < order[1] && order[1] < order[2], html);
  assert.match(html, /<a href="\/home\/records\/TK-1">Slot picker<\/a>/);
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  writeViews('lerato-m', 'tasks', [{ id: 'v1', label: 'Web work', pressed: ['web'], q: '', mode: 'list' }], storage);
  assert.deepEqual(readViews('lerato-m', 'tasks', storage).map((v) => v.label), ['Web work']);
  assert.deepEqual(readViews('priya-s', 'tasks', storage), []);
  store.set('kombuis.views.lerato-m.tasks', 'not json');
  assert.deepEqual(readViews('lerato-m', 'tasks', storage), []);
});

const EPIC = {
  id: 'EP-031', type: 'epic', title: 'Same-day delivery slots', status: 'waiting-for-approval', revision: 3, product: 'delivery', gate: 'product-package',
  approvers: ['lerato-m', 'stevie'], cost: { spent: 4.18, budget: 15 }, links: { from: ['ID-077'], to: [] }, feature: 'FT-118', created_at: '2026-12-11T10:00:03.656Z',
  path: 'products/delivery/epics/EP-031/epic.md', body: '# Goal\n\nA shopper picks a slot. <script>alert(1)</script>',
};

test('the record layout: front matter as properties, the records it names as links', () => {
  const fields = Object.fromEntries(propertiesOf(EPIC).map((f) => [f.key, f]));
  for (const hidden of ['id', 'type', 'title', 'body', 'path', 'revision', 'links']) assert.equal(fields[hidden], undefined, hidden);
  assert.equal(fields.status.type, 'status');
  assert.deepEqual(fields.feature.value, { text: 'FT-118', href: '/home/records/FT-118' });
  assert.deepEqual(fields.approvers.value, ['lerato-m', 'stevie']);
  assert.match(fields.cost.value, /Spent: 4\.18 · Budget: 15/);
  assert.equal(fields.created_at.value, '11 Dec 2026, 10:00');
  assert.deepEqual(linksOf(EPIC), [{ id: 'ID-077', why: 'from' }, { id: 'FT-118', why: 'feature' }]);
});

test('the record layout: a work item\'s place in the delivery flow comes from its gates', () => {
  assert.equal(flowOf({ type: 'artifact' }, []), null, 'not a work item');
  assert.deepEqual(flowOf(EPIC, []), { stage: 'product', atGate: false, gate: null });
  assert.deepEqual(flowOf(EPIC, [{ gate: 'product-package', status: 'waiting-for-approval' }]), { stage: 'product', atGate: true, gate: 'product-package' });
  assert.deepEqual(flowOf(EPIC, [{ gate: 'product-package', status: 'approved' }]), { stage: 'design', atGate: false, gate: null });
  assert.deepEqual(flowOf(EPIC, [{ gate: 'product-package', status: 'approved' }, { gate: 'design-package', status: 'approved' }, { gate: 'build-package', status: 'approved' }, { gate: 'go-live', status: 'approved' }]).stage, 'production');
  assert.equal(stageOfGate('build-package'), 'build');
});

test('the record layout draws its head and tabs from the words it is given, and escapes what it shows', () => {
  const t = (k, v = {}) => `${k}${v.n ? `:${v.n}` : ''}`;
  const head = renderHead({ ...EPIC, title: '<b>Slots</b>' }, { t, flow: flowOf(EPIC, [{ gate: 'product-package', status: 'waiting-for-approval' }]) });
  assert.match(head, /&lt;b&gt;Slots&lt;\/b&gt;/);
  assert.match(head, /layouts\.record\.revision:3/);
  assert.match(head, /<kr-flow-breadcrumb stage="product" at-gate>/);
  assert.match(renderTab('links', [], { t }), /<kr-state kind="empty" heading="layouts\.record\.tabs\.links" body="layouts\.record\.links_empty">/);
  assert.match(renderTab('activity', [{ at: '2026-12-11T10:00:00Z', type: 'record.created', actor: 'lerato-m', revision: 1 }], { t }), /record\.created/);
});

test('the markdown body: escaped first, only safe links, headings kept below the page\'s own', () => {
  const html = renderMarkdown(EPIC.body);
  assert.match(html, /<h3>Goal<\/h3>/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(renderMarkdown('[PRD](/home/records/AR-001)'), /<a href="\/home\/records\/AR-001">PRD<\/a>/);
  assert.match(renderMarkdown('[out](https://example.com)'), /target="_blank" rel="noopener noreferrer"/);
  assert.doesNotMatch(renderMarkdown('[x](javascript:alert(1))'), /href/);
});

test('a person\'s frame settings: theme, density and the portfolio chosen in the switcher, per person; anything else is dropped', () => {
  const box = new Map();
  const storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
  assert.deepEqual(readPrefs('stevie', storage), { theme: 'light', density: 'comfortable', portfolio: null });
  writePrefs('stevie', { theme: 'dark', density: 'compact', portfolio: 'pfl_digital' }, storage);
  assert.deepEqual(readPrefs('stevie', storage), { theme: 'dark', density: 'compact', portfolio: 'pfl_digital' });
  assert.equal(readPrefs('lerato-m', storage).portfolio, null, 'each person keeps their own');
  // A choice saved before the switcher picked portfolios (a product) is not carried over.
  box.set('kombuis.prefs.priya-s', JSON.stringify({ theme: 'neon', product: 'delivery' }));
  assert.deepEqual(readPrefs('priya-s', storage), { theme: 'light', density: 'comfortable', portfolio: null });
});
