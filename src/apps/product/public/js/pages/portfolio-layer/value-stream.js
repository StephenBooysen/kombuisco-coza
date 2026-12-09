// A value stream (K09, R3; the design's value stream edit): who it serves, where it starts and ends, its target flow
// time, its steps in order with the products that deliver each (products of its portfolio only), and its flow measured
// over the last 30 days once the factory can read it. Moving it to another portfolio asks first when products would
// lose their link. Data: GET /v1/value-streams/{id}, /v1/products, /v1/portfolios. Writes: PATCH
// /v1/value-streams/{id}, POST /v1/value-streams/{id}/move.
import { esc, enc, BASE, wordsOf, read, all, write, problemText, headHtml, field, readForm, say, sayHtml, loadInto, button, optionsOf, titleIn, importedAs } from './common.js';

const stepRow = (w, step, products, i) => `<li class="pl-steprow" data-step>
  <div class="pl-field"><label for="pl-step-${i}">${esc(w('fields.step', { n: i + 1 }))}</label><input id="pl-step-${i}" name="step" value="${esc(step.name ?? '')}"></div>
  <fieldset class="pl-field pl-field--checks"><legend>${esc(w('fields.step_products'))}</legend><div class="pl-checks">
    ${products.length ? products.map((p) => `<label class="pl-check"><input type="checkbox" value="${esc(p.id)}"${(step.products ?? []).includes(p.id) ? ' checked' : ''}> ${esc(p.title)}</label>`).join('') : `<span class="pl-muted">${esc(w('hints.no_products'))}</span>`}
  </div></fieldset>
  <button type="button" class="kr-btn" data-action="remove-step">${esc(w('remove'))}</button>
</li>`;

export async function render(view, { params, ctx }) {
  const w = wordsOf(ctx);
  const { signal } = ctx;
  const canWrite = ctx.can('draft');
  const id = params.id;
  const moved = await importedAs('value-streams', id, signal);
  if (moved) return ctx.navigate(`/value-streams/${enc(moved)}`, { replace: true });
  let etag = null;
  let products = [];

  const load = async () => {
    const res = await read(`value-streams/${enc(id)}`, { signal });
    etag = res.etag;
    const [inPortfolio, portfolios] = await Promise.all([all('products', { query: { portfolio: res.data.portfolio }, signal }), all('portfolios', { signal })]);
    products = inPortfolio.filter((p) => p.stage !== 'retired');
    return { s: res.data, portfolios };
  };

  const draw = ({ s, portfolios }) => {
    ctx.setTitle(s.title);
    const flow = s.flow ?? {};
    view.innerHTML = `<div class="pl">
      ${headHtml({ title: s.title, eyebrow: `<a href="${BASE}/value-streams">${esc(w('tabs.value-streams'))}</a> · <span class="pl-id">${esc(s.id)}</span> · <a href="${BASE}/portfolios/${enc(s.portfolio)}">${esc(titleIn(portfolios, s.portfolio))}</a>` })}
      <dl class="pl-facts pl-facts--wide">
        <div><dt>${esc(w('fields.target_flow_h'))}</dt><dd>${s.target_flow_h != null ? esc(w('hours', { n: s.target_flow_h })) : esc(w('none'))}</dd></div>
        <div><dt>${esc(w('value_streams.actual_flow'))}</dt><dd>${flow.measured ? esc(w('hours', { n: flow.actual_h })) : esc(w('value_streams.not_measured'))}</dd></div>
        <div><dt>${esc(w('value_streams.throughput'))}</dt><dd>${flow.measured ? esc(String(flow.throughput_30d)) : esc(w('value_streams.not_measured'))}</dd></div>
      </dl>
      <form class="pl-form" data-form="stream" aria-label="${esc(w('value_streams.edit'))}">
        <div class="pl-grid">
          ${field({ name: 'title', label: w('fields.name'), value: s.title, required: true, readOnly: !canWrite })}
          ${field({ name: 'serves', label: w('fields.serves'), value: s.serves ?? '', readOnly: !canWrite })}
          ${field({ name: 'starts_when', label: w('fields.starts_when'), value: s.starts_when ?? '', readOnly: !canWrite })}
          ${field({ name: 'ends_when', label: w('fields.ends_when'), value: s.ends_when ?? '', readOnly: !canWrite })}
          ${field({ name: 'target_flow_h', label: w('fields.target_flow_h'), type: 'number', min: 0, step: 1, value: s.target_flow_h ?? '', readOnly: !canWrite })}
        </div>
        <h2 class="pl-h2">${esc(w('value_streams.steps'))}</h2>
        <ol class="pl-steprows" data-steps>${(s.steps ?? []).map((st, i) => stepRow(w, st, products, i)).join('')}</ol>
        ${canWrite ? `${button(w('value_streams.add_step'), 'data-action="add-step"')}
        <div class="pl-buttons"><button class="kr-btn kr-btn--primary" type="submit">${esc(w('save'))}</button></div>` : ''}
        ${sayHtml()}
      </form>
      ${canWrite ? `<form class="pl-form pl-panel" data-form="move" aria-label="${esc(w('value_streams.move'))}">
        <h2 class="pl-h2">${esc(w('value_streams.move'))}</h2>
        <p class="pl-muted">${esc(w('value_streams.move_lead'))}</p>
        ${field({ name: 'portfolio', label: w('fields.portfolio'), type: 'select', value: s.portfolio, options: optionsOf(portfolios) })}
        <div class="pl-buttons"><button class="kr-btn" type="submit">${esc(w('value_streams.move'))}</button></div>
        <div data-confirm hidden></div>
        ${sayHtml()}
      </form>` : ''}
    </div>`;
  };

  const reload = () => loadInto(view, ctx, w, load, draw);
  await reload();

  view.addEventListener('click', (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'add-step') {
      const list = view.querySelector('[data-steps]');
      list.insertAdjacentHTML('beforeend', stepRow(w, {}, products, list.children.length));
      list.lastElementChild.querySelector('input').focus();
    } else if (action === 'remove-step') {
      e.target.closest('[data-step]')?.remove();
    }
  }, { signal });

  const steps = (form) => [...form.querySelectorAll('[data-step]')].map((li) => ({
    name: li.querySelector('[name="step"]').value.trim(),
    products: [...li.querySelectorAll('input[type="checkbox"]:checked')].map((c) => c.value),
  })).filter((st) => st.name);

  async function move(form, confirm) {
    const portfolio = form.querySelector('[name="portfolio"]').value;
    try {
      await write('POST', `value-streams/${enc(id)}/move`, { body: { portfolio, ...(confirm ? { confirm: true } : {}) }, etag, signal });
      await reload();
      say(view, w('value_streams.moved'));
    } catch (err) {
      const unlink = err.problem?.unlink;
      if (err.status === 409 && Array.isArray(unlink)) {
        const box = form.querySelector('[data-confirm]');
        box.hidden = false;
        box.innerHTML = `<p class="pl-note">${esc(w('value_streams.confirm_unlink', { products: unlink.map((p) => titleIn(products, p)).join(', ') }))}</p>${button(w('value_streams.move_anyway'), 'data-action="move-anyway"', 'primary')}`;
        box.querySelector('button').addEventListener('click', () => move(form, true), { once: true, signal });
        box.querySelector('button').focus();
        return;
      }
      say(form, problemText(err), 'error');
    }
  }

  view.addEventListener('submit', async (e) => {
    const form = e.target.closest('form');
    if (!form) return;
    e.preventDefault();
    if (form.dataset.form === 'move') return move(form, false);
    if (form.dataset.form !== 'stream') return;
    const values = readForm(form, { blanks: true });
    delete values.step;
    try {
      await write('PATCH', `value-streams/${enc(id)}`, { body: { ...values, steps: steps(form) }, etag, signal });
      await reload();
      say(view, w('saved'));
    } catch (err) {
      say(form, problemText(err), 'error');
    }
  }, { signal });
}
