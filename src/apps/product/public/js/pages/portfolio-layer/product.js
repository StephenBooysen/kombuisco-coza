// A product in the register (K09, R5; the design's product edit), and a new one at /products/new. General (name, key,
// owner, vision, positioning, target market), Lifecycle (stage, budget, the teammates' spend cap a day and default
// model), the value streams it delivers a step of, Integrations, the approvers of each gate (people holding the
// Approver role; every gate names one before the product leaves Discovery), its teammates, and Move or retire.
// Data: GET /v1/products/{id}, /v1/portfolios, /v1/teammates, /v1/value-streams. Writes: POST /v1/products, PATCH
// /v1/products/{id}, POST /v1/products/{id}/move, /retire, /restore.
import { esc, enc, BASE, wordsOf, read, all, write, problemText, ids, headHtml, field, readForm, say, sayHtml, loadInto, button, optionsOf, titleIn } from './common.js';
import { PRODUCT_STAGES } from './products.js';

const GATES = ['product-package', 'design-package', 'build-package', 'go-live'];
const MODELS = ['haiku', 'sonnet', 'opus'];
const INTEGRATIONS = [
  { key: 'jira', field: 'project' },
  { key: 'bitbucket', field: 'repositories', list: true },
  { key: 'target-process', field: 'project' },
  { key: 'figma', field: 'file' },
];

/** The integrations from the form: { jira: { project }, bitbucket: { repositories: [] }, ... }, empty ones left out. */
function integrationsOf(values) {
  const out = {};
  for (const i of INTEGRATIONS) {
    const v = values[`int_${i.key}`];
    if (!v) continue;
    out[i.key] = { [i.field]: i.list ? ids(v) : v };
  }
  return out;
}

export async function render(view, { params, ctx }) {
  const w = wordsOf(ctx);
  const { signal } = ctx;
  const canWrite = ctx.can('draft');
  const isNew = !params.id || params.id === 'new';
  const id = isNew ? null : params.id;
  let etag = null;

  const load = async () => {
    const [res, portfolios, teammates] = await Promise.all([
      isNew ? Promise.resolve({ data: { stage: 'discovery', gates: {}, teammates: [], integrations: {} }, etag: null }) : read(`products/${enc(id)}`, { signal }),
      all('portfolios', { signal }),
      all('teammates', { signal }).catch(() => []),
    ]);
    etag = res.etag;
    const streams = isNew ? [] : await all('value-streams', { query: { product: id }, signal }).catch(() => []);
    return { p: res.data, portfolios, teammates: teammates.filter((t) => t.stage === 'active' || (res.data.teammates ?? []).includes(t.id)), streams };
  };

  const draw = ({ p, portfolios, teammates, streams }) => {
    ctx.setTitle(isNew ? w('product.new') : p.title);
    const retired = p.stage === 'retired';
    const editable = canWrite && !retired;
    const ro = !editable;
    const portfolio = p.portfolio ?? ctx.portfolio?.id ?? '';
    const integrations = p.integrations ?? {};
    view.innerHTML = `<div class="pl">
      ${headHtml({
        title: isNew ? w('product.new') : p.title,
        eyebrow: `<a href="${BASE}/products">${esc(w('tabs.products'))}</a>${isNew ? '' : ` · <span class="pl-id">${esc(p.key ?? p.id)}</span> · ${esc(w(`product_stages.${p.stage ?? 'discovery'}`))}`}`,
        lead: isNew ? w('product.new_lead') : (p.vision ?? ''),
      })}
      ${retired ? `<p class="pl-note">${esc(w('product.retired_note', { days: p.restore_days_left ?? 0 }))}</p>` : ''}
      ${p.stage === 'sunset' ? `<p class="pl-note">${esc(w('product.sunset_note'))}</p>` : ''}
      <form class="pl-form" data-form="product" aria-label="${esc(isNew ? w('product.new') : w('product.edit'))}">
        <section class="pl-section"><h2 class="pl-h2">${esc(w('product.general'))}</h2>
          <div class="pl-grid">
            ${field({ name: 'title', label: w('fields.name'), value: p.title ?? '', required: true, readOnly: ro })}
            ${field({ name: 'key', label: w('fields.key'), value: p.key ?? '', readOnly: ro || !isNew, hint: isNew ? w('hints.key') : w('hints.key_fixed') })}
            ${field({ name: 'owner', label: w('fields.owner'), value: p.owner ?? '', readOnly: ro, hint: w('hints.person') })}
            ${isNew ? field({ name: 'portfolio', label: w('fields.portfolio'), type: 'select', value: portfolio, options: optionsOf(portfolios, w('none')) }) : ''}
          </div>
          ${field({ name: 'vision', label: w('fields.vision'), type: 'textarea', rows: 2, value: p.vision ?? '', readOnly: ro })}
          ${field({ name: 'positioning', label: w('fields.positioning'), type: 'textarea', rows: 2, value: p.positioning ?? '', readOnly: ro })}
          ${field({ name: 'target_market', label: w('fields.target_market'), type: 'textarea', rows: 2, value: p.target_market ?? '', readOnly: ro })}
        </section>
        <section class="pl-section"><h2 class="pl-h2">${esc(w('product.lifecycle'))}</h2>
          <div class="pl-grid">
            ${field({ name: 'stage', label: w('fields.stage'), type: 'select', value: p.stage ?? 'discovery', options: PRODUCT_STAGES.filter((s) => s !== 'retired').map((s) => ({ value: s, label: w(`product_stages.${s}`) })), readOnly: ro, hint: w('hints.stage') })}
            ${field({ name: 'budget_year', label: w('fields.budget_year'), type: 'number', min: 0, step: 1000, value: p.budget_year ?? '', readOnly: ro })}
            ${field({ name: 'spend_cap_day', label: w('fields.spend_cap_day'), type: 'number', min: 0, step: 1, value: p.spend_cap_day ?? '', readOnly: ro })}
            ${field({ name: 'default_model', label: w('fields.default_model'), type: 'select', value: p.default_model ?? 'sonnet', options: MODELS.map((m) => ({ value: m, label: w(`models.${m}`) })), readOnly: ro })}
          </div>
        </section>
        ${isNew ? '' : `<section class="pl-section"><h2 class="pl-h2">${esc(w('product.value_streams'))}</h2>
          ${streams.length ? `<ul class="pl-list">${streams.map((s) => `<li><a href="${BASE}/value-streams/${enc(s.id)}">${esc(s.title)}</a> · ${esc((s.steps ?? []).filter((st) => (st.products ?? []).includes(p.id)).map((st) => st.name).join(', '))}</li>`).join('')}</ul>` : `<p class="pl-muted">${esc(w('product.no_streams'))}</p>`}
        </section>`}
        <section class="pl-section"><h2 class="pl-h2">${esc(w('product.integrations'))}</h2>
          <div class="pl-grid">${INTEGRATIONS.map((i) => {
            const v = integrations[i.key]?.[i.field];
            return field({ name: `int_${i.key}`, label: w(`integration_fields.${i.key}`), value: Array.isArray(v) ? v.join(', ') : v ?? '', readOnly: ro, hint: w(`integration_hints.${i.key}`) });
          }).join('')}</div>
        </section>
        <section class="pl-section"><h2 class="pl-h2">${esc(w('product.gates'))}</h2>
          <p class="pl-muted">${esc(w('product.gates_lead'))}</p>
          <div class="pl-grid">${GATES.map((g) => field({ name: `gate_${g}`, label: w(`gates.${g}`), value: (p.gates?.[g] ?? []).join(', '), readOnly: ro, hint: w('hints.approvers') })).join('')}</div>
        </section>
        <section class="pl-section"><h2 class="pl-h2">${esc(w('product.teammates'))}</h2>
          ${field({ name: 'teammates', label: w('product.teammates_label'), type: 'checks', value: p.teammates ?? [], options: teammates.map((t) => ({ value: t.id, label: `${t.name ?? t.id}${t.job_title ? `, ${t.job_title}` : ''}` })), readOnly: ro, hint: w('hints.no_teammates') })}
        </section>
        ${editable ? `<div class="pl-buttons"><button class="kr-btn kr-btn--primary" type="submit">${esc(isNew ? w('product.create') : w('save'))}</button></div>` : ''}
        ${sayHtml()}
      </form>
      ${!isNew && canWrite ? `<section class="pl-section pl-panel" aria-labelledby="pl-mr"><h2 class="pl-h2" id="pl-mr">${esc(w('product.move_or_retire'))}</h2>
        ${retired ? `<form class="pl-form" data-form="restore"><p>${esc(w('product.restore_lead', { days: p.restore_days_left ?? 0 }))}</p>
            <div class="pl-buttons"><button class="kr-btn kr-btn--primary" type="submit">${esc(w('product.restore'))}</button></div>${sayHtml()}</form>`
          : `<form class="pl-form" data-form="move"><p class="pl-muted">${esc(w('product.move_lead', { portfolio: p.portfolio ? titleIn(portfolios, p.portfolio) : w('none') }))}</p>
            ${field({ name: 'portfolio', label: w('fields.portfolio'), type: 'select', value: p.portfolio ?? '', options: optionsOf(portfolios) })}
            <div class="pl-buttons"><button class="kr-btn" type="submit">${esc(w('product.move'))}</button></div>${sayHtml()}</form>
          <form class="pl-form" data-form="retire"><p class="pl-muted">${esc(w('product.retire_lead'))}</p>
            ${field({ name: 'confirm', label: w('product.retire_confirm', { name: p.title }), required: true })}
            ${field({ name: 'reason', label: w('product.retire_reason'), type: 'textarea', rows: 2 })}
            <div class="pl-buttons"><button class="kr-btn" type="submit">${esc(w('product.retire'))}</button></div>${sayHtml()}</form>`}
      </section>` : ''}
    </div>`;
  };

  const reload = () => loadInto(view, ctx, w, load, draw);
  await reload();

  view.addEventListener('submit', async (e) => {
    const form = e.target.closest('form');
    if (!form) return;
    e.preventDefault();
    const kind = form.dataset.form;
    try {
      if (kind === 'product') {
        const v = readForm(form, { blanks: !isNew });
        const body = {
          title: v.title, owner: v.owner ?? null, vision: v.vision ?? null, positioning: v.positioning ?? null, target_market: v.target_market ?? null,
          stage: v.stage, budget_year: v.budget_year ?? null, spend_cap_day: v.spend_cap_day ?? null, default_model: v.default_model,
          integrations: integrationsOf(v),
          gates: Object.fromEntries(GATES.map((g) => [g, ids(v[`gate_${g}`])]).filter(([, list]) => list.length)),
          teammates: v.teammates ?? [],
        };
        if (isNew) {
          if (v.key) body.key = v.key;
          if (v.portfolio) body.portfolio = v.portfolio;
          for (const k of Object.keys(body)) if (body[k] == null) delete body[k];
          const { data } = await write('POST', 'products', { body, signal });
          ctx.navigate(`/products/${enc(data.id)}`, { replace: true });
          return;
        }
        // A gate left empty is removed (merge patch): it must name someone again before the product leaves Discovery.
        for (const g of GATES) if (!(g in body.gates)) body.gates[g] = null;
        for (const i of INTEGRATIONS) if (!(i.key in body.integrations)) body.integrations[i.key] = null;
        await write('PATCH', `products/${enc(id)}`, { body, etag, signal });
      } else if (kind === 'move') {
        await write('POST', `products/${enc(id)}/move`, { body: { portfolio: form.querySelector('[name="portfolio"]').value }, etag, signal });
      } else if (kind === 'retire') {
        const v = readForm(form);
        await write('POST', `products/${enc(id)}/retire`, { body: { confirm: v.confirm ?? '', ...(v.reason ? { reason: v.reason } : {}) }, etag, signal });
      } else if (kind === 'restore') {
        await write('POST', `products/${enc(id)}/restore`, { etag, signal });
      } else return;
      await reload();
      say(view, w(kind === 'product' ? 'saved' : `product.${kind}d`));
    } catch (err) {
      say(form, problemText(err), 'error');
    }
  }, { signal });
}
