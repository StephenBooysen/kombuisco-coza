// Portfolios and products: the Product board's filter labels (portfolio, then its value streams, then its products)
// and the label pickers in a form (no drop-downs: a label is chosen by pressing it, or typed and added); and, for the
// Portfolios page (strategy.js), the product labels, their adders and the form that changes a label. Since CHG-010
// products are set up on the Portfolios page with the themes and value streams, not in a panel on the board. Data: the
// `catalogue` (GET /catalogue, or the board's). Writes: POST /catalogue/portfolios and /catalogue/products (draft);
// PATCH and DELETE (approve), including a product's value stream and a portfolio's or product's description (CHG-004).
// A product also says where it is built (NooblyJS Phase 11): its repositories, chosen from Platform's list, and its Jira
// project, from the ones NooblyJS reads. Anyone who may draft sets them: PUT /catalogue/products/:name/tools.
import { html } from '/ui/js/html.js';
import { button } from '/ui/js/components/index.js';
import { hrefFor, isAbort, say } from '../lib.js';

const enc = encodeURIComponent;

/**
 * The board's filters: All and Mine, a label per portfolio; under a chosen portfolio a label per value stream (when it
 * has any), then a label per product (of the chosen value stream, when one is chosen).
 */
export function filtersView(board, ctx) {
  const chip = (label, count, active, query) => html`<a class="pf-chip${active ? ' pf-chip--on' : ''}" href="${hrefFor(ctx, `/board${query}`)}"${active ? html` aria-current="true"` : ''}>${label} <span class="pf-chip__count">${count}</span></a>`;
  const chosen = board.filter.portfolio;
  const stream = board.filter.valueStream;
  const streams = board.valueStreams ?? [];
  return html`<nav class="pf-chips" aria-label="Filter the board">
    ${board.filters.map((f) => chip(f.label, f.count, f.active, f.key === 'mine' ? '?mine=1' : ''))}
    ${board.portfolios.length ? html`<span class="pf-chips__divider" aria-hidden="true"></span>` : ''}
    ${board.portfolios.map((p) => chip(p.name, p.count, p.active && !stream && !board.filter.product, `?portfolio=${enc(p.name)}`))}
  </nav>
  ${chosen && streams.length ? html`<nav class="pf-chips pf-chips--sub" aria-label="Value streams in ${chosen}">
    <span class="pf-chips__label">Value streams in ${chosen}</span>
    ${streams.map((v) => chip(v.name, v.count, v.active && !board.filter.product, `?valueStream=${enc(v.name)}`))}
  </nav>` : ''}
  ${chosen && board.products.length ? html`<nav class="pf-chips pf-chips--sub" aria-label="Products in ${stream ?? chosen}">
    <span class="pf-chips__label">Products in ${stream ?? chosen}</span>
    ${board.products.map((p) => chip(p.name, p.count, p.active, `?product=${enc(p.name)}`))}
  </nav>` : ''}`;
}

/** A label that is pressed to choose it (a real button with aria-pressed), for a form's portfolio or product. */
const pick = (kind, name, { pressed = false, portfolio = null, hidden = false } = {}) => html`<button type="button" class="pf-chip pf-label${pressed ? ' pf-chip--on' : ''}" data-pick="${kind}" data-value="${name}"${portfolio ? html` data-portfolio="${portfolio}"` : ''} aria-pressed="${pressed ? 'true' : 'false'}"${hidden ? html` hidden` : ''}>${name}</button>`;

const adder = (kind, placeholder) => html`<span class="pf-label-add"><input data-new="${kind}" maxlength="40" autocomplete="off" placeholder="${placeholder}" aria-label="${placeholder}">${button({ label: 'Add', kind: 'secondary', small: true, attrs: { 'data-add': kind } })}</span>`;

/**
 * The portfolio and product of a form, as labels: press one, or type a new one and Add. Choosing a portfolio shows
 * its products. The choice is kept in hidden inputs `portfolio` and `product`.
 */
export function labelFields(board, { product = null } = {}) {
  const c = board.catalogue;
  const all = [...c.portfolios.flatMap((p) => p.products), ...c.unfiled];
  const current = product ? all.find((p) => p.name === product) ?? null : null;
  const portfolio = current?.portfolio ?? null;
  return html`<div data-labels>
    <fieldset class="pf-labels">
      <legend>Portfolio</legend>
      <div class="pf-labels__row" data-list="portfolio">${c.portfolios.map((p) => pick('portfolio', p.name, { pressed: p.name === portfolio }))}${adder('portfolio', 'Add a portfolio')}</div>
      <input type="hidden" name="portfolio" value="${portfolio ?? ''}">
    </fieldset>
    <fieldset class="pf-labels">
      <legend>Product <span class="muted" data-product-hint>${portfolio ? `in ${portfolio}` : 'choose a portfolio first, or add a product on its own'}</span></legend>
      <div class="pf-labels__row" data-list="product">${all.map((p) => pick('product', p.name, { pressed: p.name === product, portfolio: p.portfolio, hidden: Boolean(portfolio) ? p.portfolio !== portfolio : Boolean(p.portfolio) }))}${adder('product', 'Add a product')}</div>
      <input type="hidden" name="product" value="${product ?? ''}">
    </fieldset>
  </div>`;
}

/** What a product's label says about where it is built: its repositories' short names and its Jira project. */
const where = (item) => [...(item.repositories ?? []).map((r) => r.split('/').pop()), ...(item.jiraProject ? [`Jira ${item.jiraProject}`] : [])].join(' · ');

/**
 * A portfolio's or product's label on the Portfolios page (CHG-010): pressed, it opens the form that renames, moves or
 * removes it (an Approver) or says where a product is built (anyone who may draft). `editing` is { kind, name } or null.
 */
export function catalogueLabel(kind, item, ctx, editing) {
  const canChange = ctx.can('approve');
  const editable = canChange || (ctx.can('draft') && kind === 'product');
  const count = item.count == null ? '' : html` <span class="pf-chip__count">${item.count}</span>`;
  const built = kind === 'product' && where(item) ? html`<span class="pf-label__where">${where(item)}</span>` : '';
  const about = item.description ? html` title="${item.description}"` : '';
  return editable
    ? html`<button type="button" class="pf-chip pf-label" data-edit="${kind}" data-value="${item.name}"${about} aria-expanded="${editing?.kind === kind && editing.name === item.name ? 'true' : 'false'}">${item.name}${count}${built}<span class="visually-hidden">${item.description ? `: ${item.description}` : ''}: ${canChange ? 'rename, describe, move, remove or say where it is built' : 'say where it is built'}</span></button>`
    : html`<span class="pf-chip pf-label"${about}>${item.name}${count}${built}</span>`;
}

/**
 * A box that adds a product to a portfolio, and, when the portfolio has value streams, their pills: press one to add the
 * product to it (2026-12-08; pressed again, it is let go). Nothing is saved until Add.
 */
export function productAdder(portfolio, streams = []) {
  const placeholder = `Add a product to ${portfolio}`;
  const pills = streams.length ? html`<div class="pf-labels__row pf-stream-pills" role="group" aria-label="Value stream for the new product in ${portfolio}">
      <span class="pf-stream-pills__label" aria-hidden="true">In value stream</span>${streams.map((v) => html`<button type="button" class="pf-chip pf-label pf-chip--small" data-new-product-pick="${portfolio}" data-value="${v.name}" aria-pressed="false">${v.name}</button>`)}</div>` : '';
  return html`<div class="pf-stack pf-product-add"><div class="pf-adder"><span class="pf-label-add"><input data-new-product-in="${portfolio}" maxlength="40" autocomplete="off" placeholder="${placeholder}" aria-label="${placeholder}">${button({ label: 'Add', kind: 'secondary', small: true, attrs: { 'data-add-product-in': portfolio } })}</span></div>${pills}</div>`;
}

/** A product's name in its row: pressed, it opens the form that changes it (as its label did, CHG-010). */
function productName(x, ctx, editing) {
  const built = where(x) ? html`<span class="pf-label__where">${where(x)}</span>` : '';
  return ctx.can('approve') || ctx.can('draft')
    ? html`<button type="button" class="row__title pf-product__name" data-edit="product" data-value="${x.name}" aria-expanded="${editing?.kind === 'product' && editing.name === x.name ? 'true' : 'false'}"><span class="pf-product__label">${x.name}</span>${built}</button>`
    : html`<span class="row__title">${x.name}${built}</span>`;
}

/**
 * The portfolio's value streams as pills in a product's row (2026-12-08, owner's request): an Approver presses one to
 * put the product in it, or the pressed one to take it out, saved at once. A product is in one value stream at most.
 */
function streamPills(p, x, inStream) {
  return html`<div class="pf-labels__row pf-stream-pills" role="group" aria-label="Value stream for ${x.name}">${p.valueStreams.map((v) => html`<button type="button" class="pf-chip pf-label pf-chip--small${v.name === inStream ? ' pf-chip--on' : ''}" data-stream-pick="${v.name}" data-product="${x.name}" aria-pressed="${v.name === inStream ? 'true' : 'false'}">${v.name}</button>`)}</div>`;
}

/**
 * A portfolio's products as rows, like its epics (2026-12-08, owner's request): each with its value stream, and for an
 * Approver the choice of another one or a new one; the product being changed has its form under its row; and the box
 * that adds one. Rows follow the value streams' order, then those in none.
 */
export function productsSection(p, c, ctx, editing) {
  const order = new Map(p.valueStreams.map((v, i) => [v.name, i]));
  const rank = (x) => (order.has(x.valueStream) ? order.get(x.valueStream) : order.size);
  const list = [...p.products].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  const row = (x) => {
    const inStream = order.has(x.valueStream) ? x.valueStream : null;
    // An Approver sees the value stream as the pressed pill; anyone else reads it.
    const pills = ctx.can('approve') && p.valueStreams.length;
    const meta = [pills ? null : inStream ? `Value stream: ${inStream}` : 'In no value stream', x.description].filter(Boolean).join(' · ');
    return html`<div class="row pf-product"><div class="row__main">${productName(x, ctx, editing)}${meta ? html`<span class="row__meta">${meta}</span>` : ''}${pills ? streamPills(p, x, inStream) : ''}</div></div>
      ${editing?.kind === 'product' && editing.name === x.name ? labelEditForm(c, ctx, editing) : ''}`;
  };
  const hint = ctx.can('approve')
    ? `Press a product's name to rename it, move it to another portfolio, remove it, or say where it is built.${p.valueStreams.length ? ' Press a value stream to put the product in it, or press it again to take it out.' : ' Add a value stream above to put products in it.'}`
    : ctx.can('draft') ? 'Press a product\'s name to say where it is built.' : '';
  return html`<div class="pf-stack" aria-label="${p.name}'s products">
    <h3 class="card__title card__title--small pf-section-head">Products${list.length ? html` <span class="pf-count" aria-label="${list.length} ${list.length === 1 ? 'product' : 'products'}">${list.length}</span>` : ''}</h3>
    ${hint && list.length ? html`<p class="pf-section-hint">${hint}</p>` : ''}
    ${list.length ? html`<div class="rows">${list.map(row)}</div>` : html`<p class="muted">No products yet.</p>`}
    ${ctx.can('draft') ? productAdder(p.name, p.valueStreams) : ''}
  </div>`;
}

/** The form that changes the label being edited (`editing` from wirePortfolios' state), or '' when none is. */
export function labelEditForm(c, ctx, editing) {
  if (!editing) return '';
  const canChange = ctx.can('approve');
  const isProduct = editing.kind === 'product';
  const streams = c.portfolios.flatMap((p) => p.valueStreams ?? []);
  const tools = () => {
    const choices = editing.choices;
    if (!choices) return '';
    const repos = editing.repositories ?? [];
    const known = choices.repositories.map((r) => r.name);
    const all = [...known, ...repos.filter((r) => !known.includes(r))];
    return html`<fieldset class="pf-labels">
        <legend>Repositories <span class="muted">where its work is built (Platform · Repositories)</span></legend>
        <div class="pf-labels__row">${all.length ? all.map((name) => html`<button type="button" class="pf-chip pf-label${repos.includes(name) ? ' pf-chip--on' : ''}" data-pick="repo" data-value="${name}" aria-pressed="${repos.includes(name) ? 'true' : 'false'}">${name}</button>`) : html`<span class="muted">Platform lists no repositories yet.</span>`}</div>
        <input type="hidden" name="repositories" value="${repos.join(',')}">
      </fieldset>
      <fieldset class="pf-labels">
        <legend>Jira project <span class="muted">the ones KombuisCo reads (Platform · Settings · Integrations)</span></legend>
        <div class="pf-labels__row">${choices.jiraProjects.length ? choices.jiraProjects.map((p) => pick('jira', p.key, { pressed: p.key === editing.jiraProject })) : html`<span class="muted">KombuisCo reads no Jira project yet.</span>`}</div>
        <input type="hidden" name="jiraProject" value="${editing.jiraProject ?? ''}">
      </fieldset>`;
  };
  return html`<form class="pf-form pf-edit" data-form="edit-label" aria-label="Change ${editing.name}">
    ${canChange ? html`<label>Name <input name="name" required maxlength="40" value="${editing.name}" autocomplete="off"></label>
    <label>Description <span class="pf-hint">optional, one line, at most 300 characters</span><input name="description" maxlength="300" value="${editing.description ?? ''}" autocomplete="off" placeholder="${isProduct ? 'What this product does, and for whom' : 'What this area of the business covers'}"></label>` : html`<h3 class="pf-portfolio__name">${editing.name}</h3>${editing.description ? html`<p class="pf-about">${editing.description}</p>` : ''}`}
    ${isProduct && canChange ? html`<fieldset class="pf-labels"><legend>Portfolio</legend><div class="pf-labels__row">${c.portfolios.map((p) => pick('move', p.name, { pressed: p.name === editing.portfolio }))}</div><input type="hidden" name="portfolio" value="${editing.portfolio ?? ''}"></fieldset>
    <fieldset class="pf-labels"><legend>Value stream <span class="muted">optional; one in the product's portfolio</span></legend><div class="pf-labels__row">${streams.length ? streams.map((v) => pick('stream', v.name, { pressed: v.name === editing.valueStream, portfolio: v.portfolio, hidden: v.portfolio !== editing.portfolio })) : ''}<span class="muted" data-no-streams${streams.some((v) => v.portfolio === editing.portfolio) ? html` hidden` : ''}>No value streams in this portfolio.</span></div><input type="hidden" name="valueStream" value="${editing.valueStream ?? ''}"></fieldset>` : ''}
    ${isProduct ? tools() : ''}
    <div class="actions">${button({ label: 'Save', kind: 'secondary', type: 'submit', small: true })}${canChange ? button({ label: `Remove ${editing.name}`, kind: 'danger', small: true, attrs: { 'data-action': 'remove-label' } }) : ''}${button({ label: 'Cancel', kind: 'secondary', small: true, attrs: { 'data-action': 'cancel-edit' } })}</div>
    <p class="muted">${isProduct ? `New ideas and specs in ${editing.name} start with these repositories and this Jira project; an item's Architecture can narrow them.${canChange ? ' Renaming a product refiles everything under it. One with items filed under it cannot be removed.' : ''}` : 'Renaming a portfolio refiles everything under it. A portfolio with products or value streams in it cannot be removed.'}</p>
  </form>`;
}

/**
 * Wires the labels: the pickers in forms, and the Portfolios page's adds and changes. `state` is { editing }; `redraw`
 * draws the page again; `catalogue()` is the catalogue it drew; `message()` is the page's live region.
 */
export function wirePortfolios(view, ctx, { state, redraw, catalogue, message }) {
  const find = (kind, name) => {
    const c = catalogue();
    if (kind === 'portfolio') return c.portfolios.find((p) => p.name === name) ?? null;
    return [...c.portfolios.flatMap((p) => p.products), ...c.unfiled].find((p) => p.name === name) ?? null;
  };
  const done = async (text, focus) => {
    await redraw();
    say(message(), text, 'success');
    if (focus) view.querySelector(focus)?.focus();
  };
  const fail = (err) => { if (!isAbort(err)) say(message(), err.message, 'error'); };
  let movingProduct = false; // a product's value stream is being saved: presses wait until it is done

  /** The repositories Platform lists and the Jira projects NooblyJS reads (NooblyJS's own API), for a product's tools. */
  async function toolChoices() {
    const api = ctx.hostApi;
    const [repos, tools] = await Promise.all([
      api ? api.get('platform/repositories').catch(() => null) : null,
      api ? api.get('devtools/status').catch(() => null) : null,
    ]);
    return {
      repositories: (repos?.repositories ?? []).filter((r) => !r.gone).map((r) => ({ name: r.name, source: r.source })),
      jiraProjects: (tools?.jira?.projects ?? (tools?.config?.jira?.projects ?? []).map((key) => ({ key }))).map((p) => ({ key: p.key, name: p.name ?? null })),
    };
  }

  /** Shows the chosen portfolio's products in a form, and keeps the hidden inputs in step. */
  function choose(root, kind, value) {
    if (kind === 'repo') {
      // Several repositories: each label is pressed on or off on its own.
      const field = root.querySelector('input[name="repositories"]');
      const list = field.value ? field.value.split(',') : [];
      const next = list.includes(value) ? list.filter((r) => r !== value) : [...list, value];
      field.value = next.join(',');
      const b = root.querySelector(`[data-pick="repo"][data-value="${CSS.escape(value)}"]`);
      b.setAttribute('aria-pressed', next.includes(value) ? 'true' : 'false');
      b.classList.toggle('pf-chip--on', next.includes(value));
      return;
    }
    const input = root.querySelector(`input[name="${kind === 'move' ? 'portfolio' : kind === 'jira' ? 'jiraProject' : kind === 'stream' ? 'valueStream' : kind}"]`);
    const on = input.value !== value; // pressing the chosen label again clears it
    input.value = on ? value : '';
    for (const b of root.querySelectorAll(`[data-pick="${kind}"]`)) {
      const pressed = on && b.dataset.value === value;
      b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
      b.classList.toggle('pf-chip--on', pressed);
    }
    if (kind === 'portfolio') {
      const product = root.querySelector('input[name="product"]');
      for (const b of root.querySelectorAll('[data-pick="product"]')) {
        b.hidden = on ? b.dataset.portfolio !== value : Boolean(b.dataset.portfolio);
        if (b.hidden && b.dataset.value === product.value) {
          product.value = '';
          b.setAttribute('aria-pressed', 'false');
          b.classList.remove('pf-chip--on');
        }
      }
      const hint = root.querySelector('[data-product-hint]');
      if (hint) hint.textContent = on ? `in ${value}` : 'choose a portfolio first, or add a product on its own';
    }
    if (kind === 'move') {
      // Only the chosen portfolio's value streams can be chosen; one from another portfolio is let go.
      const portfolio = on ? value : '';
      const stream = root.querySelector('input[name="valueStream"]');
      let shown = 0;
      for (const b of root.querySelectorAll('[data-pick="stream"]')) {
        b.hidden = b.dataset.portfolio !== portfolio;
        if (!b.hidden) shown += 1;
        if (b.hidden && stream && b.dataset.value === stream.value) {
          stream.value = '';
          b.setAttribute('aria-pressed', 'false');
          b.classList.remove('pf-chip--on');
        }
      }
      const none = root.querySelector('[data-no-streams]');
      if (none) none.hidden = shown > 0;
    }
    if (kind === 'product' && on) {
      // A product names its portfolio.
      const portfolio = root.querySelector(`[data-pick="product"][data-value="${CSS.escape(value)}"]`)?.dataset.portfolio;
      const field = root.querySelector('input[name="portfolio"]');
      if (portfolio && field.value !== portfolio) choose(root, 'portfolio', portfolio);
    }
  }

  /** Adds a typed label inside a form: saved at once, then shown pressed. */
  async function addInForm(root, kind) {
    const input = root.querySelector(`[data-new="${kind}"]`);
    const name = input.value.trim();
    if (!name) return input.focus();
    try {
      const portfolio = root.querySelector('input[name="portfolio"]').value || null;
      const result = kind === 'portfolio'
        ? await ctx.api.post('catalogue/portfolios', { name })
        : await ctx.api.post('catalogue/products', { name, portfolio });
      const saved = kind === 'portfolio' ? result.portfolio : result.product;
      const list = root.querySelector(`[data-list="${kind}"]`);
      if (![...list.querySelectorAll(`[data-pick="${kind}"]`)].some((b) => b.dataset.value === saved)) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pf-chip pf-label';
        b.dataset.pick = kind;
        b.dataset.value = saved;
        if (kind === 'product' && result.portfolio) b.dataset.portfolio = result.portfolio;
        b.setAttribute('aria-pressed', 'false');
        b.textContent = saved;
        list.insertBefore(b, list.querySelector('.pf-label-add'));
      }
      input.value = '';
      if (root.querySelector(`input[name="${kind}"]`).value !== saved) choose(root, kind, saved);
      say(message(), kind === 'portfolio' ? `${saved} is a portfolio now.` : `${saved} is a product${result.portfolio ? ` in ${result.portfolio}` : ''} now.`, 'success');
    } catch (err) {
      fail(err);
    }
  }

  view.addEventListener('click', async (e) => {
    const t = e.target;
    const picked = t.closest('[data-pick]');
    if (picked) return choose(picked.closest('[data-labels], [data-form="edit-label"]'), picked.dataset.pick, picked.dataset.value);
    // A label typed into a form's picker (the board's New idea). The Portfolios page's own adders aren't in one.
    const add = t.closest('[data-labels] [data-add]');
    if (add) return addInForm(add.closest('[data-labels]'), add.dataset.add);

    // The add box's value stream pills: one at most, pressed again to let it go; saved with the product.
    const newPick = t.closest('[data-new-product-pick]');
    if (newPick) {
      const on = newPick.getAttribute('aria-pressed') !== 'true';
      for (const b of view.querySelectorAll(`[data-new-product-pick="${CSS.escape(newPick.dataset.newProductPick)}"]`)) {
        const pressed = on && b === newPick;
        b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
        b.classList.toggle('pf-chip--on', pressed);
      }
      return undefined;
    }
    // A product row's value stream pill: puts the product in it, or (pressed) takes it out, saved at once.
    const streamPick = t.closest('[data-stream-pick]');
    if (streamPick) {
      if (movingProduct) return undefined;
      const { streamPick: stream, product } = streamPick.dataset;
      const on = streamPick.getAttribute('aria-pressed') !== 'true';
      movingProduct = true;
      streamPick.closest('[role="group"]')?.setAttribute('aria-busy', 'true');
      try {
        await ctx.api.patch(`catalogue/products/${enc(product)}`, { valueStream: on ? stream : null });
        state.editing = null;
        await done(on ? `${product} is in ${stream} now.` : `${product} is in no value stream now.`,
          `[data-stream-pick="${CSS.escape(stream)}"][data-product="${CSS.escape(product)}"]`);
      } catch (err) {
        fail(err);
        streamPick.closest('[role="group"]')?.removeAttribute('aria-busy');
      } finally {
        movingProduct = false;
      }
      return undefined;
    }
    const addIn = t.closest('[data-add-product-in]');
    if (addIn) {
      const key = addIn.dataset.addProductIn;
      const portfolio = key;
      const valueStream = view.querySelector(`[data-new-product-pick="${CSS.escape(key)}"][aria-pressed="true"]`)?.dataset.value || '';
      const input = view.querySelector(`[data-new-product-in="${CSS.escape(key)}"]`);
      if (!input.value.trim()) return input.focus();
      try {
        const result = await ctx.api.post('catalogue/products', { name: input.value, portfolio, ...(valueStream ? { valueStream } : {}) });
        const into = valueStream || portfolio;
        await done(result.added ? `${result.product} is a product in ${into} now.` : `${result.product} is already a product${result.portfolio ? ` in ${result.portfolio}` : ''}.`, `[data-new-product-in="${CSS.escape(key)}"]`);
      } catch (err) {
        fail(err);
      }
      return;
    }
    const edit = t.closest('[data-edit]');
    if (edit) {
      const item = find(edit.dataset.edit, edit.dataset.value);
      const closing = state.editing?.name === edit.dataset.value && state.editing.kind === edit.dataset.edit;
      // A product's choices are read before the form is drawn, so nothing redraws it under a person's typing.
      const choices = !closing && edit.dataset.edit === 'product' ? await toolChoices() : null;
      state.editing = closing ? null : { kind: edit.dataset.edit, name: edit.dataset.value, description: item?.description ?? null, portfolio: item?.portfolio ?? null, valueStream: item?.valueStream ?? null, repositories: item?.repositories ?? [], jiraProject: item?.jiraProject ?? null, choices };
      await redraw();
      view.querySelector('[data-form="edit-label"] input[name="name"], [data-form="edit-label"] [data-pick]')?.focus();
      return;
    }
    if (t.closest('[data-action="cancel-edit"]')) {
      state.editing = null;
      return redraw();
    }
    if (t.closest('[data-action="remove-label"]') && state.editing) {
      const { kind, name } = state.editing;
      try {
        await ctx.api.del(`catalogue/${kind === 'portfolio' ? 'portfolios' : 'products'}/${enc(name)}`);
        state.editing = null;
        await done(`${name} was removed.`);
      } catch (err) {
        fail(err);
      }
    }
    return undefined;
  }, { signal: ctx.signal });

  // Enter in an "add a label" box adds the label; it must not send the form around it.
  view.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const input = e.target.closest('[data-labels] [data-new], [data-new-product-in]');
    if (!input) return;
    e.preventDefault();
    input.parentElement.querySelector('button')?.click();
  }, { signal: ctx.signal });

  view.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-form="edit-label"]');
    if (!form || !state.editing) return;
    e.preventDefault();
    const { kind, name, portfolio, valueStream } = state.editing;
    const data = Object.fromEntries(new FormData(form));
    const newName = data.name === undefined ? name : data.name.trim();
    // The description is sent only when it changed; an empty box clears it.
    const about = data.description === undefined ? undefined : data.description.trim() || null;
    const described = about !== undefined && about !== (state.editing.description ?? null) ? { description: about } : {};
    try {
      if (kind === 'portfolio') {
        const body = { ...(newName !== name ? { name: newName } : {}), ...described };
        if (Object.keys(body).length) await ctx.api.patch(`catalogue/portfolios/${enc(name)}`, body);
      } else {
        const body = {
          ...(data.name !== undefined && newName !== name ? { name: newName } : {}),
          ...described,
          ...(data.portfolio !== undefined && (data.portfolio || null) !== portfolio ? { portfolio: data.portfolio || null } : {}),
          ...(data.valueStream !== undefined && (data.valueStream || null) !== valueStream ? { valueStream: data.valueStream || null } : {}),
        };
        if (Object.keys(body).length) await ctx.api.patch(`catalogue/products/${enc(name)}`, body);
        if (data.repositories !== undefined) {
          const repositories = data.repositories ? data.repositories.split(',') : [];
          const jiraProject = data.jiraProject || null;
          if (repositories.join(',') !== (state.editing.repositories ?? []).join(',') || jiraProject !== (state.editing.jiraProject ?? null)) {
            await ctx.api.put(`catalogue/products/${enc(newName)}/tools`, { repositories, jiraProject });
          }
        }
      }
      state.editing = null;
      await done(`${newName} was saved.`);
    } catch (err) {
      fail(err);
    }
  }, { signal: ctx.signal });
}
