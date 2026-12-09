// Strategy (K09, R1): why a product exists and what it aims for, or a portfolio's roll-up of its own goals and its
// products'. The vision (with positioning and target market) of a product; each goal with its key results as meters
// and the epics rolling up to it; the initiatives with their progress from their epics. The scope is the product named
// in ?product=, else the portfolio in ?portfolio= or the one chosen in the frame's switcher.
// Data: GET /v1/strategy, /v1/products, /v1/portfolios. Writes: POST /v1/goals, POST /v1/initiatives.
import { esc, enc, BASE, wordsOf, read, all, write, problemText, ids, headHtml, field, readForm, say, sayHtml, stateHtml, button, meterHtml, optionsOf, isAbort } from './common.js';
import { measuresTable, readMeasures, wireMeasures } from './theme.js';

export async function render(view, { ctx, query }) {
  const w = wordsOf(ctx);
  const { signal } = ctx;
  ctx.setTitle(w('strategy.title'));
  const canWrite = ctx.can('draft');
  const [products, portfolios] = await Promise.all([all('products', { signal }).catch(() => []), all('portfolios', { signal }).catch(() => [])]);
  const scope = () => {
    if (query.get('product')) return { product: query.get('product') };
    const pf = query.get('portfolio') ?? ctx.portfolio?.id;
    return pf ? { portfolio: pf } : null;
  };
  let adding = null; // 'goal' | 'initiative' | null

  const picker = (s) => `<form class="pl-form pl-scope" data-form="scope" aria-label="${esc(w('strategy.choose'))}">
      ${field({ name: 'scope', label: w('strategy.choose'), type: 'select', value: s?.product ? `product:${s.product}` : s?.portfolio ? `portfolio:${s.portfolio}` : '', options: [
        { value: '', label: w('choose') },
        ...portfolios.map((p) => ({ value: `portfolio:${p.id}`, label: w('strategy.portfolio_option', { name: p.title }) })),
        ...products.filter((p) => p.stage !== 'retired').map((p) => ({ value: `product:${p.id}`, label: w('strategy.product_option', { name: p.title }) })),
      ] })}
    </form>`;

  const goalCard = (g) => `<li class="pl-goal">
      <h3 class="pl-h3"><span class="pl-id">${esc(g.id)}</span> ${esc(g.title)}${g.period ? ` <span class="pl-muted">· ${esc(g.period)}</span>` : ''}</h3>
      ${(g.key_results ?? []).length ? `<ul class="pl-krs">${g.key_results.map((kr) => `<li><span class="pl-kr__name">${esc(kr.measure)}${kr.baseline != null && kr.target != null ? `: ${esc(kr.baseline)} → ${esc(kr.target)}${kr.unit ? ` ${esc(kr.unit)}` : ''}` : ''}</span>${meterHtml(kr.progress, kr.measure)}</li>`).join('')}</ul>` : `<p class="pl-muted">${esc(w('strategy.no_key_results'))}</p>`}
      <p class="pl-cap">${esc(w('strategy.epics_rolling_up'))}</p>
      ${(g.epics ?? []).length ? `<ul class="pl-chips">${g.epics.map((e) => `<li><a class="pl-chip" href="/home/records/${enc(e.id)}">${esc(e.id)}</a></li>`).join('')}</ul>` : `<p class="pl-muted">${esc(w('strategy.no_epics'))}</p>`}
    </li>`;

  const goalForm = (s) => `<form class="pl-form pl-panel" data-form="goal" aria-label="${esc(w('strategy.new_goal'))}">
      <h2 class="pl-h2">${esc(w('strategy.new_goal'))}</h2>
      <div class="pl-grid">${field({ name: 'title', label: w('fields.title'), required: true })}${field({ name: 'period', label: w('fields.period'), hint: w('hints.period') })}</div>
      ${measuresTable(w, [], w('fields.key_results'))}
      <input type="hidden" name="${s.product ? 'product' : 'portfolio'}" value="${esc(s.product ?? s.portfolio)}">
      <div class="pl-buttons"><button class="kr-btn kr-btn--primary" type="submit">${esc(w('strategy.add_goal'))}</button>${button(w('cancel'), 'data-action="cancel"')}</div>
      ${sayHtml()}
    </form>`;
  const initiativeForm = (goals) => `<form class="pl-form pl-panel" data-form="initiative" aria-label="${esc(w('strategy.new_initiative'))}">
      <h2 class="pl-h2">${esc(w('strategy.new_initiative'))}</h2>
      <div class="pl-grid">
        ${field({ name: 'title', label: w('fields.title'), required: true })}
        ${field({ name: 'goal', label: w('fields.goal'), type: 'select', options: optionsOf(goals), required: true })}
        ${field({ name: 'owner', label: w('fields.owner'), hint: w('hints.person') })}
        ${field({ name: 'epics', label: w('fields.epics'), hint: w('hints.epic_ids') })}
      </div>
      <div class="pl-buttons"><button class="kr-btn kr-btn--primary" type="submit">${esc(w('strategy.add_initiative'))}</button>${button(w('cancel'), 'data-action="cancel"')}</div>
      ${sayHtml()}
    </form>`;

  async function draw() {
    const s = scope();
    if (!s) {
      view.innerHTML = `<div class="pl">${headHtml({ title: w('strategy.title'), lead: w('strategy.lead') })}${picker(null)}
        ${stateHtml('empty', w('strategy.choose_heading'), w(portfolios.length || products.length ? 'strategy.choose_body' : 'strategy.nothing_yet'))}</div>`;
      return;
    }
    view.innerHTML = stateHtml('loading', '', '', w('loading'));
    let st;
    try {
      st = (await read('strategy', { query: s, signal })).data;
    } catch (err) {
      if (isAbort(err) || !ctx.isCurrent()) return;
      view.innerHTML = `<div class="pl">${headHtml({ title: w('strategy.title') })}${picker(s)}${stateHtml('error', w('error_heading'), problemText(err))}</div>`;
      return;
    }
    if (!ctx.isCurrent()) return;
    const isProduct = st.scope.type === 'product';
    const actions = canWrite ? `${button(w('strategy.new_goal'), 'data-action="goal"')}${st.goals.length ? button(w('strategy.new_initiative'), 'data-action="initiative"') : ''}${isProduct ? `<a class="kr-btn" href="${BASE}/products/${enc(st.scope.id)}">${esc(w('strategy.edit_vision'))}</a>` : ''}` : '';
    view.innerHTML = `<div class="pl">
      ${headHtml({ title: w('strategy.title_of', { name: st.scope.title }), lead: w(isProduct ? 'strategy.lead_product' : 'strategy.lead_portfolio', { name: st.scope.title }), actions })}
      ${picker(s)}
      ${sayHtml()}
      ${adding === 'goal' ? goalForm(s) : adding === 'initiative' ? initiativeForm(st.goals) : ''}
      ${isProduct ? `<section class="pl-section pl-vision" aria-labelledby="pl-vision"><h2 class="pl-h2" id="pl-vision">${esc(w('fields.vision'))}</h2>
          <p class="pl-sentence">${esc(st.vision ?? w('strategy.no_vision'))}</p>
          ${st.positioning ? `<p><strong>${esc(w('fields.positioning'))}</strong> ${esc(st.positioning)}</p>` : ''}
          ${st.target_market ? `<p><strong>${esc(w('fields.target_market'))}</strong> ${esc(st.target_market)}</p>` : ''}
        </section>` : `<p class="pl-muted">${esc(w('strategy.products_in', { products: st.products.map((p) => p.title).join(', ') || w('none') }))}</p>`}
      <section class="pl-section" aria-labelledby="pl-goals"><h2 class="pl-h2" id="pl-goals">${esc(w('strategy.goals'))}</h2>
        ${st.goals.length ? `<ul class="pl-goals">${st.goals.map(goalCard).join('')}</ul>` : `<p class="pl-muted">${esc(w('strategy.no_goals'))}</p>`}
      </section>
      <section class="pl-section" aria-labelledby="pl-inits"><h2 class="pl-h2" id="pl-inits">${esc(w('strategy.initiatives'))}</h2>
        ${st.initiatives.length ? `<div class="pl-scroll"><table class="pl-table"><caption class="kr-sr">${esc(w('strategy.initiatives'))}</caption>
          <thead><tr><th scope="col">${esc(w('columns.initiative'))}</th><th scope="col">${esc(w('columns.goal'))}</th><th scope="col">${esc(w('columns.epics'))}</th><th scope="col">${esc(w('columns.progress'))}</th><th scope="col">${esc(w('columns.owner'))}</th></tr></thead>
          <tbody>${st.initiatives.map((i) => `<tr><th scope="row">${esc(i.title)}</th><td>${esc(i.goal)}</td><td>${(i.epics ?? []).length}</td>
            <td>${i.progress?.total ? esc(w(`strategy.progress_${i.progress.of}`, { done: i.progress.done, total: i.progress.total })) : esc(w('none'))}</td><td>${esc(i.owner ?? '')}</td></tr>`).join('')}</tbody>
        </table></div>` : `<p class="pl-muted">${esc(w('strategy.no_initiatives'))}</p>`}
      </section>
    </div>`;
  }

  await draw();
  wireMeasures(view, w, signal);
  ctx.onPortfolio(() => { if (!query.get('product') && !query.get('portfolio')) draw(); });

  view.addEventListener('change', (e) => {
    if (e.target.closest('[data-form="scope"]')) {
      const [kind, id] = String(e.target.value).split(':');
      if (kind && id) ctx.navigate(`/strategy?${kind}=${enc(id)}`);
    }
  }, { signal });
  view.addEventListener('click', async (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (!['goal', 'initiative', 'cancel'].includes(action)) return;
    adding = action === 'cancel' ? null : action;
    await draw();
    view.querySelector(`[data-form="${adding}"] input`)?.focus();
  }, { signal });
  view.addEventListener('submit', async (e) => {
    const form = e.target.closest('form');
    if (!form || !['goal', 'initiative'].includes(form.dataset.form)) return;
    e.preventDefault();
    try {
      if (form.dataset.form === 'goal') {
        const table = form.querySelector('[data-measures]');
        const v = { title: form.querySelector('[name="title"]').value.trim(), period: form.querySelector('[name="period"]').value.trim() || undefined };
        const hidden = form.querySelector('input[type="hidden"]');
        await write('POST', 'goals', { body: { ...v, [hidden.name]: hidden.value, key_results: readMeasures(table) }, signal });
      } else {
        const v = readForm(form);
        await write('POST', 'initiatives', { body: { ...v, epics: ids(v.epics) }, signal });
      }
      adding = null;
      await draw();
      say(view, w('saved'));
    } catch (err) {
      say(form, problemText(err), 'error');
    }
  }, { signal });
}
