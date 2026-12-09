// A portfolio (K09, R4.2): its owner, budget and WIP limit; the strategic themes it supports; its value streams with
// their steps; which of its products deliver a step of which stream; and its portfolio epics by stage. Its products,
// streams and themes are the records that name it (they change there). Lean portfolio management's approvers decide its
// go/no-go decisions. Data: GET /v1/portfolios/{id}, /v1/products, /v1/value-streams, /v1/themes, /v1/portfolio-epics.
// Writes: PATCH /v1/portfolios/{id}.
import { esc, enc, BASE, wordsOf, read, all, write, problemText, money, ids, headHtml, button, field, readForm, say, sayHtml, loadInto, importedAs } from './common.js';

const STAGES = ['captured', 'reviewing', 'analysing', 'ready', 'implementing', 'done'];

export async function render(view, { params, ctx }) {
  const w = wordsOf(ctx);
  const { signal } = ctx;
  const canWrite = ctx.can('draft');
  const id = params.id;
  // A link from before K09 names the catalogue's id (pfl_digital): it opens the portfolio it was imported as.
  const moved = await importedAs('portfolios', id, signal);
  if (moved) return ctx.navigate(`/portfolios/${enc(moved)}`, { replace: true });

  let current = null;
  const load = async () => {
    const [{ data, etag }, products, streams, themes, epics] = await Promise.all([
      read(`portfolios/${enc(id)}`, { signal }),
      all('products', { query: { portfolio: id }, signal }),
      all('value-streams', { query: { portfolio: id }, signal }),
      all('themes', { query: { portfolio: id }, signal }),
      all('portfolio-epics', { query: { portfolio: id }, signal }),
    ]);
    current = { data, etag };
    return { p: data, products, streams, themes, epics };
  };

  const draw = ({ p, products, streams, themes, epics }) => {
    ctx.setTitle(p.title);
    const titleOfProduct = (pid) => products.find((x) => x.id === pid)?.title ?? pid;
    const streamHtml = (s) => `<li class="pl-stream"><h3 class="pl-h3"><a href="${BASE}/value-streams/${enc(s.id)}">${esc(s.title)}</a></h3>
      ${s.serves ? `<p class="pl-muted">${esc(w('value_streams.serves', { who: s.serves }))}</p>` : ''}
      ${(s.steps ?? []).length ? `<ol class="pl-steps">${s.steps.map((st) => `<li><span class="pl-step__name">${esc(st.name)}</span>${(st.products ?? []).length ? `<span class="pl-step__products">${st.products.map((x) => `<a href="${BASE}/products/${enc(x)}">${esc(titleOfProduct(x))}</a>`).join(', ')}</span>` : ''}</li>`).join('')}</ol>` : `<p class="pl-muted">${esc(w('value_streams.no_steps'))}</p>`}</li>`;
    const delivers = (product, stream) => (stream.steps ?? []).some((st) => (st.products ?? []).includes(product.id));
    const matrix = products.length && streams.length
      ? `<div class="pl-scroll" tabindex="0" role="region" aria-label="${esc(w('portfolio.matrix'))}"><table class="pl-table">
          <caption class="kr-sr">${esc(w('portfolio.matrix'))}</caption>
          <thead><tr><th scope="col">${esc(w('portfolio.product'))}</th>${streams.map((s) => `<th scope="col">${esc(s.title)}</th>`).join('')}</tr></thead>
          <tbody>${products.map((pr) => `<tr><th scope="row"><a href="${BASE}/products/${enc(pr.id)}">${esc(pr.title)}</a></th>${streams.map((s) => `<td>${delivers(pr, s) ? `<span aria-hidden="true">●</span><span class="kr-sr">${esc(w('portfolio.delivers'))}</span>` : ''}</td>`).join('')}</tr>`).join('')}</tbody>
        </table></div>`
      : `<p class="pl-muted">${esc(w('portfolio.matrix_empty'))}</p>`;
    const byStage = STAGES.map((s) => ({ s, n: epics.filter((e) => e.stage === s).length }));

    view.innerHTML = `<div class="pl">
      ${headHtml({
        title: p.title, eyebrow: `<a href="${BASE}/portfolios">${esc(w('tabs.portfolios'))}</a> · <span class="pl-id">${esc(p.id)}</span>`,
        lead: p.description ?? '',
        actions: canWrite ? button(w('edit'), 'data-action="edit" aria-expanded="false"') : '',
      })}
      ${canWrite ? `<form class="pl-form pl-panel" data-form="edit" hidden aria-label="${esc(w('portfolio.edit'))}">
        <h2 class="pl-h2">${esc(w('portfolio.edit'))}</h2>
        <div class="pl-grid">
          ${field({ name: 'title', label: w('fields.name'), value: p.title, required: true })}
          ${field({ name: 'owner', label: w('fields.owner'), value: p.owner ?? '', hint: w('hints.person') })}
          ${field({ name: 'budget_year', label: w('fields.budget_year'), type: 'number', min: 0, step: 1000, value: p.budget_year ?? '' })}
          ${field({ name: 'wip_limit', label: w('fields.wip_limit'), type: 'number', min: 1, step: 1, value: p.wip_limit ?? '', hint: w('hints.wip_default', { n: p.wip_limit_in_force }) })}
        </div>
        ${field({ name: 'description', label: w('fields.description'), type: 'textarea', rows: 2, value: p.description ?? '' })}
        ${field({ name: 'approvers', label: w('fields.lpm_approvers'), value: (p.approvers ?? []).join(', '), hint: w('hints.approvers') })}
        <div class="pl-buttons"><button class="kr-btn kr-btn--primary" type="submit">${esc(w('save'))}</button>${button(w('cancel'), 'data-action="cancel"')}</div>
        ${sayHtml()}
      </form>` : ''}
      <dl class="pl-facts pl-facts--wide">
        <div><dt>${esc(w('portfolios.owner'))}</dt><dd>${esc(p.owner ?? w('none'))}</dd></div>
        <div><dt>${esc(w('portfolios.budget'))}</dt><dd>${esc(money(p.budget_year, w('none')))}</dd></div>
        <div><dt>${esc(w('portfolios.implementing'))}</dt><dd>${esc(w('portfolios.wip', { n: p.implementing ?? 0, limit: p.wip_limit_in_force }))}</dd></div>
        <div><dt>${esc(w('fields.lpm_approvers'))}</dt><dd>${esc((p.approvers ?? []).join(', ') || w('none'))}</dd></div>
      </dl>
      <section class="pl-section" aria-labelledby="pl-themes"><h2 class="pl-h2" id="pl-themes">${esc(w('portfolios.themes'))}</h2>
        ${themes.length ? `<ul class="pl-chips">${themes.map((t) => `<li><a class="pl-chip" href="${BASE}/themes/${enc(t.id)}">${esc(t.title)}</a></li>`).join('')}</ul>` : `<p class="pl-muted">${esc(w('portfolio.no_themes'))}</p>`}
      </section>
      <section class="pl-section" aria-labelledby="pl-streams"><h2 class="pl-h2" id="pl-streams">${esc(w('portfolios.value_streams'))}</h2>
        ${streams.length ? `<ul class="pl-streams">${streams.map(streamHtml).join('')}</ul>` : `<p class="pl-muted">${esc(w('portfolio.no_streams'))}</p>`}
      </section>
      <section class="pl-section" aria-labelledby="pl-matrix"><h2 class="pl-h2" id="pl-matrix">${esc(w('portfolio.matrix'))}</h2>${matrix}</section>
      <section class="pl-section" aria-labelledby="pl-epics"><h2 class="pl-h2" id="pl-epics">${esc(w('tabs.epics'))}</h2>
        <ul class="pl-stagecounts">${byStage.map(({ s, n }) => `<li><span class="pl-stagecounts__n">${n}</span> ${esc(w(`stages.${s}`))}</li>`).join('')}</ul>
        <p><a href="${BASE}/portfolio-epics">${esc(w('portfolio.open_board'))}</a></p>
      </section>
    </div>`;
  };

  const reload = () => loadInto(view, ctx, w, load, draw);
  await reload();

  view.addEventListener('click', (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    const form = view.querySelector('[data-form="edit"]');
    if (!form || !['edit', 'cancel'].includes(action)) return;
    form.hidden = action === 'cancel' ? true : !form.hidden;
    view.querySelector('[data-action="edit"]')?.setAttribute('aria-expanded', String(!form.hidden));
    if (!form.hidden) form.querySelector('input')?.focus();
  }, { signal });
  view.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-form="edit"]');
    if (!form) return;
    e.preventDefault();
    const values = readForm(form, { blanks: true });
    const body = { ...values, approvers: ids(values.approvers) };
    try {
      await write('PATCH', `portfolios/${enc(id)}`, { body, etag: current.etag, signal });
      await reload();
    } catch (err) {
      say(form, problemText(err), 'error');
    }
  }, { signal });
}

