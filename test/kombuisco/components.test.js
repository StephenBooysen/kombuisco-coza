// KombuisCo K01: the tokens, fonts, icons and kr- elements (.claude/specs/kombuisco-01-brand-and-components). Offline, no
// browser: each element's model() and render() run in Node against the gallery's samples. The browser half (axe in
// both themes, 380 px, reduced motion, fonts from the host) is test/e2e/kombuisco.spec.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const KOMBUISCO = path.join(ROOT, 'public', 'kombuisco');
const read = (p) => fs.readFile(path.join(ROOT, p), 'utf8');

const manifest = JSON.parse(await read('public/kombuisco/components/manifest.json'));
const { SAMPLES } = await import('../../public/js/pages/dev/kombuisco-samples.js');
const { STATUS, BRIEF_STATUSES } = await import('../../public/kombuisco/lib/vocab.js');
const { ICONS, icon } = await import('../../public/kombuisco/icons.js');
const { esc, safeUrl, money, ago, initials } = await import('../../public/kombuisco/lib/format.js');
const { SHARED_CSS } = await import('../../public/kombuisco/lib/styles.js');

// The elements brief §7 asks for, with the KombuisCo prefix (D2).
const BRIEF = ['status-pill', 'severity-badge', 'model-badge', 'teammate-chip', 'human-chip', 'avatar-stack', 'vote', 'record-card',
  'run-card', 'run-stepper', 'flow-breadcrumb', 'approval-gate', 'readiness-checks', 'evidence-pack', 'trace-chain', 'commons-post',
  'cost-meter', 'sync-badge', 'diff-viewer', 'properties', 'markdown-editor', 'list-toolbar', 'data-table', 'kanban', 'state',
  'budget-card', 'kill-switch'].map((n) => `kr-${n}`);

const modules = new Map();
for (const c of manifest.components) modules.set(c.tag, await import(`../../public/kombuisco/components/${c.file}`));

/** Run an element's model() and render() in Node, with the sample's attributes and data standing in for the DOM. */
function renderSample(tag, sample) {
  const mod = modules.get(tag);
  const Cls = Object.values(mod).find((v) => typeof v === 'function' && v.render && v.prototype?.model);
  assert.ok(Cls, `${tag}: no element class`);
  const attrs = sample.attrs ?? {};
  const el = Object.create(Cls.prototype);
  Object.assign(el, {
    _data: sample.data === undefined ? null : structuredClone(sample.data),
    textContent: sample.text ?? '',
    getAttribute: (n) => (n in attrs ? String(attrs[n]) : null),
    hasAttribute: (n) => n in attrs,
    querySelector: () => null,
  });
  return Cls.render(el.model());
}

const textOf = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

test('every element of brief §7 is in the manifest with the kr- prefix, one module each, registered once', async () => {
  const tags = manifest.components.map((c) => c.tag);
  for (const t of BRIEF) assert.ok(tags.includes(t), `${t} is missing from manifest.json`);
  assert.equal(new Set(tags).size, tags.length, 'a tag is listed twice');
  for (const c of manifest.components) {
    assert.ok(c.tag.startsWith('kr-'), `${c.tag} lacks the kr- prefix`);
    assert.equal(modules.get(c.tag).TAG, c.tag, `${c.file} defines ${modules.get(c.tag).TAG}, not ${c.tag}`);
    assert.ok(manifest.groups.includes(c.group), `${c.tag}: unknown group ${c.group}`);
    assert.ok(c.states.length > 0, `${c.tag} lists no states`);
  }
  const index = await read('public/kombuisco/components/index.js');
  for (const c of manifest.components) assert.ok(index.includes(`'./${c.file}'`), `index.js does not import ${c.file}`);
  const files = (await fs.readdir(path.join(KOMBUISCO, 'components'))).filter((f) => f.endsWith('.js') && f !== 'index.js');
  assert.deepEqual(files.sort(), manifest.components.map((c) => c.file).sort(), 'a component file is not in the manifest');
});

test('the gallery has a specimen for every state the manifest lists, and every specimen renders', () => {
  for (const c of manifest.components) {
    const samples = SAMPLES[c.tag];
    assert.ok(samples?.length, `${c.tag} has no gallery samples`);
    const shown = new Set(samples.flatMap((s) => s.state.split(',').map((x) => x.trim())));
    for (const st of c.states) assert.ok(shown.has(st), `${c.tag}: no specimen shows "${st}"`);
    for (const s of samples) {
      if (s.icons) continue;
      const html = renderSample(c.tag, s);
      assert.ok(html.length > 20, `${c.tag} (${s.state}) rendered nothing`);
    }
  }
});

test('every status is a word plus an icon, in the tone brief §7 gives it', () => {
  const tone = { 'needs-you': 'accent', done: 'ok', approved: 'ok', passed: 'ok', waiting: 'warn', blocked: 'bad', failed: 'bad',
    'sent-back': 'bad', 'in-progress': 'info', draft: 'neutral', 'not-started': 'line' };
  const { pill } = modules.get('kr-status-pill');
  for (const s of BRIEF_STATUSES) {
    assert.ok(STATUS[s], `no status "${s}"`);
    const html = pill(s);
    assert.match(html, /<svg[^>]*aria-hidden="true"/, `${s}: no icon`);
    assert.equal(textOf(html), STATUS[s].label, `${s}: the word is missing`);
    if (tone[s]) assert.match(html, new RegExp(`class="pill ${tone[s]}"`), `${s} is not ${tone[s]}`);
  }
  assert.equal(textOf(pill('waiting', 'Your vote')), 'Your vote', 'the label override is ignored');
});

test('severity, model, teammate state, vote and post type always carry a word', () => {
  for (const l of ['critical', 'high', 'medium', 'low']) assert.match(textOf(modules.get('kr-severity-badge').severity(l)), /^(Critical|High|Medium|Low)$/);
  for (const m of ['opus', 'sonnet', 'haiku']) assert.match(textOf(modules.get('kr-model-badge').modelChip(m)), /^(Opus|Sonnet|Haiku)$/);
  for (const s of ['working', 'waiting', 'idle']) assert.match(modules.get('kr-teammate-chip').stateWord(s), /Working|Waiting|Idle/);
  assert.match(modules.get('kr-vote').voteMark({ name: 'Lerato M.', vote: 'approved' }), /aria-label="Lerato M\.: Approved"/);
  for (const t of modules.get('kr-commons-post').TYPES) assert.ok(textOf(modules.get('kr-commons-post').typePill(t)).length > 3, `post type ${t} has no word`);
  const over = modules.get('kr-cost-meter').meter({ label: 'Bo today', spent: 9.4, budget: 8 });
  assert.match(over, /over budget/, 'over budget is colour alone');
  assert.match(over, /role="meter"[^>]*aria-valuemax="8"[^>]*aria-valuenow="8"/, 'the meter value leaves its range');
});

test('no element takes an attribute that HTML or ARIA already owns', () => {
  const owned = ['role', 'id', 'class', 'style', 'title', 'hidden', 'slot', 'part', 'lang', 'dir', 'tabindex'];
  for (const c of manifest.components) {
    for (const a of c.attributes) assert.ok(!owned.includes(a) && !a.startsWith('aria-'), `${c.tag} uses the global attribute "${a}"`);
  }
});

test('icon-only buttons have an accessible name, and every icon used exists', () => {
  for (const c of manifest.components) {
    for (const s of SAMPLES[c.tag]) {
      if (s.icons) continue;
      const html = renderSample(c.tag, s);
      for (const m of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
        if (!textOf(m[2])) assert.match(m[1], /aria-label="[^"]+"/, `${c.tag} (${s.state}) has an icon-only button with no aria-label`);
      }
      for (const m of html.matchAll(/<svg class="icon"[^>]*>/g)) assert.ok(/aria-hidden="true"|aria-label="/.test(m[0]), `${c.tag}: an icon is neither hidden nor named`);
    }
  }
  assert.throws(() => icon('no-such-icon'), /No KombuisCo icon/);
  assert.equal(Object.keys(ICONS).length, 74);
  for (const [n, body] of Object.entries(ICONS)) assert.doesNotMatch(body, /<script|on\w+=/i, `icon ${n} carries script`);
});

test('data is escaped and unsafe links are dropped', () => {
  const evil = '<img src=x onerror=alert(1)>"\'';
  assert.equal(esc(evil), '&lt;img src=x onerror=alert(1)&gt;&quot;&#39;');
  assert.equal(safeUrl('javascript:alert(1)'), '#');
  assert.equal(safeUrl(' JAVASCRIPT:alert(1)'), '#');
  assert.equal(safeUrl('data:text/html,x'), '#');
  assert.equal(safeUrl('/product/epics/PRD-031'), '/product/epics/PRD-031');
  assert.equal(safeUrl('https://example.org/a'), 'https://example.org/a');
  const card = renderSample('kr-record-card', { data: { id: evil, title: evil, href: 'javascript:alert(1)', meta: evil, status: 'done', owner: { name: evil } } });
  assert.doesNotMatch(card, /<img src=x/);
  assert.doesNotMatch(card, /href="javascript:/i);
  const post = renderSample('kr-commons-post', { data: { type: 'question', author: { kind: 'person', name: evil }, body: evil, record: { id: evil, href: 'javascript:x' } } });
  assert.doesNotMatch(post, /<img src=x|href="javascript:/i);
  const table = renderSample('kr-data-table', { data: { columns: [{ key: 'a', label: evil, kind: 'link' }], rows: [{ a: { text: evil, href: 'javascript:1' } }] } });
  assert.doesNotMatch(table, /<img src=x|href="javascript:/i);
});

test('formatting: money, time ago and initials read as the brief writes them', () => {
  assert.equal(money(4.18), '$4.18');
  assert.equal(money(15), '$15');
  assert.equal(money(0.29), '$0.29');
  assert.equal(ago('2026-12-05T13:14:00Z', '2026-12-05T13:18:00Z'), '4m ago');
  assert.equal(ago('2026-12-05T12:18:00Z', '2026-12-05T13:18:00Z'), '1h ago');
  assert.equal(ago('2026-12-05T13:17:40Z', '2026-12-05T13:18:00Z'), 'just now');
  assert.equal(initials('Lerato M.'), 'LM');
  assert.equal(initials('Stevie'), 'ST');
});

test('the approval gate blocks on a failing must-pass check and needs a reason to send back', () => {
  const gate = modules.get('kr-approval-gate');
  const d = SAMPLES['kr-approval-gate'].find((s) => s.state === 'blocked').data;
  const blocked = renderSample('kr-approval-gate', { attrs: { variant: 'full' }, data: { ...d, blockedReason: undefined } });
  assert.match(blocked, /data-action="approve"[^>]*disabled/, 'Approve is enabled while a must-pass check fails');
  assert.match(blocked, /Can&#39;t approve until every must-pass check passes: Architecture decisions accepted/);
  const review = SAMPLES['kr-approval-gate'].find((s) => s.state === 'review');
  assert.doesNotMatch(renderSample('kr-approval-gate', review), /data-action="approve"[^>]*disabled/);
  const sendBack = renderSample('kr-approval-gate', { attrs: { variant: 'compact', state: 'send-back' }, data: review.data });
  assert.match(sendBack, /<label class="lbl" for="reason">Why are you sending it back\?<\/label>/);
  assert.match(sendBack, /type="submit"[^>]*disabled/, 'Send back can be submitted with no reason');
  assert.equal(gate.reasonOk('too short'), false);
  assert.equal(gate.reasonOk('Story 6 has no acceptance criterion.'), true);
  const approved = renderSample('kr-approval-gate', { attrs: { variant: 'compact', state: 'approved' }, data: review.data });
  assert.match(approved, /Approved\. Handed to Design Studio/);
  assert.match(approved, /data-action="undo"/);
  assert.doesNotMatch(approved, /data-action="approve"/, 'an approved gate still offers Approve');
});

test('the flow breadcrumb marks done stages, the current gate and passed gates in words', () => {
  const { render } = modules.get('kr-flow-breadcrumb');
  const html = render({ stage: 'design', atGate: true, compact: true });
  assert.match(html, /Product package gate · passed/);
  assert.match(html, /aria-current="step"[^>]*>.*Design package gate/s);
  assert.equal((html.match(/aria-current="step"/g) ?? []).length, 1, 'more than one current step');
  assert.match(html, /<span class="sr">Design package gate<\/span>/, 'compact shows the gate label instead of hiding it');
});

test('the mark keeps its gap at six o\'clock and teal gate posts (brief §4)', () => {
  const svg = modules.get('kr-mark').markSvg(48);
  const rects = [...svg.matchAll(/<rect [^>]*rotate\((\d+) 24 24\)[^>]*style="fill:([^"]+)"/g)];
  assert.equal(rects.length, 11, 'the ring must have eleven stakes');
  assert.ok(!rects.some((r) => r[1] === '180'), 'the gap at six o\'clock is closed');
  for (const r of rects) assert.equal(r[2], ['150', '210'].includes(r[1]) ? 'var(--kr-teal)' : 'var(--kr-mark-stake)', `stake at ${r[1]}°`);
  assert.doesNotMatch(svg, /gradient|stroke=|filter/, 'the mark has a gradient, outline or shadow');
});

// ---- tokens and fonts ----

const tokens = await read('public/kombuisco/tokens.css');
const block = (selectorStart) => {
  const i = tokens.indexOf(selectorStart);
  assert.ok(i >= 0, `no block starting ${selectorStart}`);
  const open = tokens.indexOf('{', i);
  return tokens.slice(open + 1, tokens.indexOf('}', open));
};
const decls = (b) => Object.fromEntries([...b.matchAll(/(--kr-[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));

test('light and dark declare the same tokens, and the system-setting dark block matches the explicit one', () => {
  const light = decls(block(':root, [data-theme="light"]'));
  const dark = decls(block('[data-theme="dark"], body.vscode-dark'));
  const media = decls(block(':root:not([data-theme="light"])'));
  assert.deepEqual(Object.keys(dark).sort(), Object.keys(light).sort());
  assert.deepEqual(media, dark, 'the prefers-color-scheme block drifted from [data-theme="dark"]');
  assert.equal(light['--kr-bg'], '#F5F1EE');
  assert.doesNotMatch(light['--kr-bg'], /^#fff(fff)?$/i, 'the page ground is pure white');
  assert.equal(light['--kr-accent'], '#C2471F');
  assert.equal(dark['--kr-accent-link'], '#F2A27E');
  assert.equal(light['--kr-muted'], '#6B605A', 'muted must not be lightened (5.6:1)');
});

test('compact density changes only the four values brief §5 lists', () => {
  const comfortable = decls(block(':root, [data-density="comfortable"]'));
  const compact = decls(block('[data-density="compact"]'));
  assert.deepEqual(comfortable, { '--kr-pad-card': '24px', '--kr-row-y': '14px', '--kr-gap': '20px', '--kr-body': '16px' });
  assert.deepEqual(compact, { '--kr-pad-card': '16px', '--kr-row-y': '7px', '--kr-gap': '12px', '--kr-body': '15px' });
});

test('every --kr- token an element reads is declared in tokens.css', async () => {
  const declared = new Set([...tokens.matchAll(/(--kr-[\w-]+)\s*:/g)].map((m) => m[1]));
  const files = ['public/kombuisco/lib/styles.js', 'public/kombuisco/lib/avatars.js', 'public/css/kombuisco-gallery.css', 'public/js/pages/dev/kombuisco.js',
    ...manifest.components.map((c) => `public/kombuisco/components/${c.file}`)];
  const missing = new Set();
  for (const f of files) {
    const src = await read(f);
    for (const m of src.matchAll(/var\((--kr-[\w-]+)/g)) {
      const name = m[1];
      if (/\$\{|-$/.test(name) || name === '--kr-track-') continue;
      if (!declared.has(name)) missing.add(`${name} (${f})`);
    }
  }
  // Built from a template (var(--kr-type-${k}), --kr-av-${g}, --kr-tier-${m}): check those families exist.
  for (const g of ['peach', 'mint', 'lilac', 'butter', 'sky', 'sage', 'rose', 'sand']) {
    assert.ok(declared.has(`--kr-av-${g}`) && declared.has(`--kr-av-${g}-deep`), `avatar ground ${g}`);
  }
  for (const t of ['opus', 'sonnet', 'haiku']) assert.ok(declared.has(`--kr-tier-${t}`), `tier ${t}`);
  assert.deepEqual([...missing], []);
});

test('the fonts are bundled: eight faces from /kombuisco/fonts, nothing from a CDN', async () => {
  const faces = [...tokens.matchAll(/@font-face\s*{([^}]*)}/g)].map((m) => m[1]);
  const got = faces.map((f) => `${f.match(/font-family:\s*"?([^";]+)"?/)[1]} ${f.match(/font-weight:\s*(\d+)/)[1]}`).sort();
  assert.deepEqual(got, ['Bricolage Grotesque 700', 'Bricolage Grotesque 800', 'Figtree 400', 'Figtree 500', 'Figtree 600', 'Figtree 700',
    'JetBrains Mono 400', 'JetBrains Mono 500']);
  for (const f of faces) {
    const url = f.match(/url\("\.\/(fonts\/[^"]+)"\)/)[1];
    await fs.access(path.join(KOMBUISCO, url));
  }
  assert.doesNotMatch(tokens, /https?:\/\//, 'tokens.css loads something from another host');
  for (const lic of ['LICENSE-Bricolage-Grotesque.txt', 'LICENSE-Figtree.txt', 'LICENSE-JetBrains-Mono.txt']) await fs.access(path.join(KOMBUISCO, 'fonts', lic));
});

test('focus ring, targets and reduced motion (R4)', async () => {
  assert.match(SHARED_CSS, /:focus-visible[^{]*\{ outline: 2px solid var\(--kr-focus\); outline-offset: 2px; \}/);
  assert.match(tokens, /--kr-focus: var\(--kr-accent\)/);
  assert.match(SHARED_CSS, /\.btn \{[^}]*min-height: var\(--kr-target-primary\)/);
  assert.match(tokens, /--kr-target-min: 24px; --kr-target-primary: 44px;/);
  assert.match(SHARED_CSS, /@media \(prefers-reduced-motion: reduce\) \{ \.live, \.skel \{ animation: none; \} \}/);
  assert.match(await read('public/kombuisco/components/run-stepper.js'), /prefers-reduced-motion: reduce\) \{ \.current \.mk \.icon \{ animation: none; \}/);
  assert.doesNotMatch(renderSample('kr-state', { attrs: { kind: 'loading' } }), /spin|spinner/, 'loading shows a spinner');
  const err = renderSample('kr-state', { attrs: { kind: 'error', heading: "Couldn't load approvals", body: "The factory API didn't answer." } });
  assert.match(err, /Your work is safe\./);
  assert.match(err, /Try again/);
});

test('the brand assets and favicon set are in place, and nothing in KombuisCo carries an emoji', async () => {
  for (const f of ['kombuisco-mark.svg', 'kombuisco-mark-dark.svg', 'kombuisco-mark-mono.svg', 'kombuisco-lockup.svg', 'favicon/favicon.svg', 'favicon/favicon.ico',
    'favicon/apple-touch-icon.png', 'favicon/icon-192.png', 'favicon/icon-512.png', 'favicon/site.webmanifest']) await fs.access(path.join(KOMBUISCO, 'brand', f));
  const manifestJson = JSON.parse(await fs.readFile(path.join(KOMBUISCO, 'brand', 'favicon', 'site.webmanifest'), 'utf8'));
  for (const i of manifestJson.icons) await fs.access(path.join(ROOT, 'public', i.src));
  const emoji = /\p{Extended_Pictographic}/u;
  const files = ['public/kombuisco/tokens.css', 'public/kombuisco/icons.js', 'public/js/pages/dev/kombuisco.js', 'public/js/pages/dev/kombuisco-samples.js',
    ...['base', 'styles', 'avatars', 'format', 'vocab'].map((f) => `public/kombuisco/lib/${f}.js`),
    ...manifest.components.map((c) => `public/kombuisco/components/${c.file}`)];
  for (const f of files) assert.doesNotMatch(await read(f), emoji, `${f} has an emoji`);
});

test('the reference set\'s sample product and epic are not in the code (R6.2)', async () => {
  const hits = [];
  async function walk(dir) {
    for (const e of await fs.readdir(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { if (!['node_modules', 'seed'].includes(e.name)) await walk(p); continue; }
      if (!/\.(js|mjs|css|html|json|yaml)$/.test(e.name)) continue;
      const s = await fs.readFile(p, 'utf8');
      if (/Warehouse OS|EP-042/.test(s)) hits.push(path.relative(ROOT, p));
    }
  }
  await walk(path.join(ROOT, 'public'));
  await walk(path.join(ROOT, 'src'));
  assert.deepEqual(hits, []);
});
