// Portfolios (K09, R4): the first tab of the Portfolios page. A card for each portfolio with its owner, budget, and the
// products, value streams and strategic themes that name it, and how many epics it has in Implementing against its WIP
// limit. A person who may write adds one here. Data: GET /v1/portfolios; POST /v1/portfolios.
import { esc, enc, BASE, wordsOf, all, write, problemText, money, ids, tabsHtml, headHtml, button, field, readForm, say, sayHtml, stateHtml, loadInto } from './common.js';

export async function render(view, { ctx }) {
  const w = wordsOf(ctx);
  const { signal } = ctx;
  ctx.setTitle(w('portfolios.title'));
  const canWrite = ctx.can('draft');

  const draw = (portfolios) => {
    const cards = portfolios.map((p) => `<li class="pl-card">
        <h2 class="pl-card__title"><a href="${BASE}/portfolios/${enc(p.id)}">${esc(p.title)}</a> <span class="pl-id">${esc(p.id)}</span></h2>
        ${p.description ? `<p class="pl-card__text">${esc(p.description)}</p>` : ''}
        <dl class="pl-facts">
          <div><dt>${esc(w('portfolios.owner'))}</dt><dd>${esc(p.owner ?? w('none'))}</dd></div>
          <div><dt>${esc(w('portfolios.budget'))}</dt><dd>${esc(money(p.budget_year, w('none')))}</dd></div>
          <div><dt>${esc(w('portfolios.products'))}</dt><dd>${p.products?.length ?? 0}</dd></div>
          <div><dt>${esc(w('portfolios.value_streams'))}</dt><dd>${p.value_streams?.length ?? 0}</dd></div>
          <div><dt>${esc(w('portfolios.themes'))}</dt><dd>${p.themes?.length ?? 0}</dd></div>
          <div><dt>${esc(w('portfolios.implementing'))}</dt><dd>${esc(w('portfolios.wip', { n: p.implementing ?? 0, limit: p.wip_limit_in_force ?? '' }))}</dd></div>
        </dl>
      </li>`).join('');
    view.innerHTML = `<div class="pl">
      ${headHtml({ title: w('portfolios.title'), lead: w('portfolios.lead'), actions: canWrite ? button(w('portfolios.new'), 'data-action="new" aria-expanded="false"', 'primary') : '' })}
      ${tabsHtml(w, 'portfolios')}
      ${canWrite ? `<form class="pl-form pl-panel" data-form="new" hidden aria-label="${esc(w('portfolios.new'))}">
        <h2 class="pl-h2">${esc(w('portfolios.new'))}</h2>
        <div class="pl-grid">
          ${field({ name: 'title', label: w('fields.name'), required: true })}
          ${field({ name: 'owner', label: w('fields.owner'), hint: w('hints.person') })}
          ${field({ name: 'budget_year', label: w('fields.budget_year'), type: 'number', min: 0, step: 1000 })}
          ${field({ name: 'wip_limit', label: w('fields.wip_limit'), type: 'number', min: 1, step: 1, hint: w('hints.wip_limit') })}
        </div>
        ${field({ name: 'description', label: w('fields.description'), type: 'textarea', rows: 2 })}
        ${field({ name: 'approvers', label: w('fields.lpm_approvers'), hint: w('hints.approvers') })}
        <div class="pl-buttons"><button class="kr-btn kr-btn--primary" type="submit">${esc(w('portfolios.create'))}</button>${button(w('cancel'), 'data-action="cancel"')}</div>
        ${sayHtml()}
      </form>` : ''}
      ${portfolios.length ? `<ul class="pl-cards">${cards}</ul>` : stateHtml('empty', w('portfolios.empty_heading'), w('portfolios.empty_body'))}
    </div>`;
  };

  const load = () => all('portfolios', { signal });
  await loadInto(view, ctx, w, load, draw);

  view.addEventListener('click', (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    const form = view.querySelector('[data-form="new"]');
    if (!form || !action) return;
    if (action === 'new' || action === 'cancel') {
      form.hidden = action === 'cancel' ? true : !form.hidden;
      view.querySelector('[data-action="new"]')?.setAttribute('aria-expanded', String(!form.hidden));
      if (!form.hidden) form.querySelector('input')?.focus();
    }
  }, { signal });
  view.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-form="new"]');
    if (!form) return;
    e.preventDefault();
    const values = readForm(form);
    const body = { ...values, approvers: ids(values.approvers) };
    try {
      const { data } = await write('POST', 'portfolios', { body, signal });
      ctx.navigate(`/portfolios/${enc(data.id)}`);
    } catch (err) {
      say(form, problemText(err), 'error');
    }
  }, { signal });
}
