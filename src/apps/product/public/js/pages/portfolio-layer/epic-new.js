// A new portfolio epic (K09, R7; the design's epic create): four steps, Basics (title, owner, portfolio, strategic
// themes, value streams), Hypothesis (the epic hypothesis statement), Scope (the products it touches, outcomes,
// leading indicators, MVP) and Size and submit (size, the WSJF inputs, cost), into the Funnel. WSJF is shown as the
// inputs change and worked out again by the server. Data: GET /v1/portfolios, /v1/themes, /v1/value-streams,
// /v1/products. Writes: POST /v1/portfolio-epics.
import { esc, enc, BASE, wordsOf, all, write, problemText, lines, headHtml, field, readForm, say, sayHtml, loadInto, button, optionsOf } from './common.js';

export const HYPOTHESIS = ['for', 'who', 'the', 'is_a', 'that', 'unlike', 'our_solution'];
export const SIZES = ['S', 'M', 'L', 'XL'];
const JOB = { S: 1, M: 2, L: 3, XL: 5 };
export const SCALE = [1, 2, 3, 5, 8, 13, 20];
export const WSJF_INPUTS = ['business_value', 'time_criticality', 'risk_reduction'];
const STEPS = ['basics', 'hypothesis', 'scope', 'size'];

/** WSJF as the server counts it (rules.js): cost of delay over job size, one decimal; null until every input is given. */
export function wsjfPreview(inputs, size) {
  const [bv, tc, rr] = WSJF_INPUTS.map((k) => Number(inputs[k]));
  const job = Number(inputs.job_size) > 0 ? Number(inputs.job_size) : JOB[size];
  if (![bv, tc, rr].every((n) => n > 0) || !job) return null;
  return Math.round(((bv + tc + rr) / job) * 10) / 10;
}

const scaleOptions = (w) => [{ value: '', label: w('choose') }, ...SCALE.map((n) => ({ value: n, label: String(n) }))];

/** The fields of the hypothesis, outcomes and size, for this wizard and the epic's edit form. */
export function hypothesisFields(w, e = {}) {
  return `<div class="pl-hypothesis">${HYPOTHESIS.map((f) => field({ name: `h_${f}`, label: w(`hypothesis.${f}`), value: e.hypothesis?.[f] ?? '', hint: w(`hypothesis_hint.${f}`) })).join('')}</div>`;
}
export function scopeFields(w, e = {}, products = []) {
  return `${field({ name: 'products', label: w('fields.products_touched'), type: 'checks', value: e.products ?? [], options: products.map((p) => ({ value: p.id, label: p.title })), hint: w('hints.no_products') })}
    ${field({ name: 'outcomes', label: w('fields.outcomes'), type: 'textarea', rows: 3, value: (e.outcomes ?? []).join('\n'), hint: w('hints.one_a_line') })}
    ${field({ name: 'leading_indicators', label: w('fields.leading_indicators'), type: 'textarea', rows: 3, value: (e.leading_indicators ?? []).join('\n'), hint: w('hints.one_a_line') })}
    ${field({ name: 'mvp', label: w('fields.mvp'), type: 'textarea', rows: 2, value: e.mvp ?? '', hint: w('hints.mvp') })}
    ${field({ name: 'out_of_scope', label: w('fields.out_of_scope'), type: 'textarea', rows: 2, value: e.out_of_scope ?? '' })}`;
}
export function sizeFields(w, e = {}) {
  const inputs = e.wsjf_inputs ?? {};
  return `<div class="pl-grid">
      ${field({ name: 'size', label: w('fields.size'), type: 'select', value: e.size ?? '', options: [{ value: '', label: w('choose') }, ...SIZES.map((s) => ({ value: s, label: w(`sizes.${s}`) }))] })}
      ${field({ name: 'cost_usd', label: w('fields.cost'), type: 'number', min: 0, step: 1000, value: e.cost_usd ?? '' })}
      ${WSJF_INPUTS.map((k) => field({ name: k, label: w(`wsjf.${k}`), type: 'select', value: inputs[k] ?? '', options: scaleOptions(w), hint: w(`wsjf_hint.${k}`) })).join('')}
      ${field({ name: 'job_size', label: w('wsjf.job_size'), type: 'number', min: 0, step: 'any', value: inputs.job_size ?? '', hint: w('wsjf_hint.job_size') })}
    </div>
    <p class="pl-wsjf" data-wsjf aria-live="polite"></p>`;
}

/** The epic's fields from a form that holds some of the steps: only what the form has. */
export function epicBody(form) {
  const v = readForm(form, { blanks: true });
  const has = (name) => Boolean(form.querySelector(`[name="${name}"]`));
  const body = {};
  for (const k of ['title', 'owner', 'portfolio', 'mvp', 'out_of_scope', 'size']) if (has(k)) body[k] = v[k] ?? null;
  for (const k of ['themes', 'value_streams', 'products']) if (has(k)) body[k] = v[k] ?? [];
  for (const k of ['outcomes', 'leading_indicators']) if (has(k)) body[k] = lines(v[k]);
  if (has('cost_usd')) body.cost_usd = v.cost_usd ?? null;
  if (has('h_for')) body.hypothesis = Object.fromEntries(HYPOTHESIS.map((f) => [f, v[`h_${f}`] ?? '']).filter(([, x]) => x));
  if (has('business_value')) {
    body.wsjf_inputs = Object.fromEntries([...WSJF_INPUTS, 'job_size'].map((k) => [k, v[k] == null ? null : Number(v[k])]).filter(([, x]) => x != null));
  }
  return body;
}

export function showWsjf(form, w) {
  const out = form.querySelector('[data-wsjf]');
  if (!out) return;
  const v = readForm(form);
  const n = wsjfPreview(v, v.size);
  out.textContent = n == null ? w('wsjf.incomplete') : w('wsjf.score', { n });
}

export async function render(view, { ctx, query }) {
  const w = wordsOf(ctx);
  const { signal } = ctx;
  ctx.setTitle(w('epic_new.title'));
  if (!ctx.can('draft')) {
    view.innerHTML = `<div class="pl">${headHtml({ title: w('epic_new.title'), lead: w('epic_new.read_only') })}</div>`;
    return;
  }
  let step = 0;

  const load = async () => {
    const [portfolios, themes, streams, products] = await Promise.all([
      all('portfolios', { signal }), all('themes', { signal }), all('value-streams', { signal }), all('products', { signal }),
    ]);
    return { portfolios, themes: themes.filter((t) => t.status !== 'retired'), streams, products: products.filter((p) => !['retired', 'sunset'].includes(p.stage)) };
  };

  const draw = ({ portfolios, themes, streams, products }) => {
    const portfolio = query.get('portfolio') ?? ctx.portfolio?.id ?? portfolios[0]?.id ?? '';
    const inPf = (list, pf) => list.filter((x) => x.portfolio === pf);
    const pfThemes = (pf) => themes.filter((t) => !(t.supports ?? []).length || (t.supports ?? []).includes(pf));
    view.innerHTML = `<div class="pl">
      ${headHtml({ title: w('epic_new.title'), eyebrow: `<a href="${BASE}/portfolio-epics">${esc(w('tabs.epics'))}</a>`, lead: w('epic_new.lead') })}
      <ol class="pl-wizard" aria-label="${esc(w('epic_new.steps'))}">${STEPS.map((s, i) => `<li${i === step ? ' aria-current="step"' : ''}><span class="pl-wizard__n">${i + 1}</span> ${esc(w(`epic_new.step.${s}`))}</li>`).join('')}</ol>
      <form class="pl-form" data-form="epic" aria-label="${esc(w('epic_new.title'))}" novalidate>
        <section data-step="basics">
          <h2 class="pl-h2">${esc(w('epic_new.step.basics'))}</h2>
          <div class="pl-grid">
            ${field({ name: 'title', label: w('fields.title'), required: true })}
            ${field({ name: 'owner', label: w('fields.epic_owner'), value: ctx.person?.id ?? '', hint: w('hints.person') })}
            ${field({ name: 'portfolio', label: w('fields.portfolio'), type: 'select', value: portfolio, options: optionsOf(portfolios), required: true })}
          </div>
          <div data-by-portfolio>
            ${field({ name: 'themes', label: w('fields.themes'), type: 'checks', options: pfThemes(portfolio).map((t) => ({ value: t.id, label: t.title })), hint: w('hints.themes') })}
            ${field({ name: 'value_streams', label: w('fields.value_streams'), type: 'checks', options: inPf(streams, portfolio).map((s) => ({ value: s.id, label: s.title })), hint: w('hints.no_streams') })}
          </div>
        </section>
        <section data-step="hypothesis" hidden>
          <h2 class="pl-h2">${esc(w('epic_new.step.hypothesis'))}</h2>
          <p class="pl-muted">${esc(w('epic_new.hypothesis_lead'))}</p>
          ${hypothesisFields(w)}
        </section>
        <section data-step="scope" hidden>
          <h2 class="pl-h2">${esc(w('epic_new.step.scope'))}</h2>
          <div data-scope>${scopeFields(w, {}, inPf(products, portfolio))}</div>
        </section>
        <section data-step="size" hidden>
          <h2 class="pl-h2">${esc(w('epic_new.step.size'))}</h2>
          ${sizeFields(w)}
        </section>
        <div class="pl-buttons">
          ${button(w('back'), 'data-action="back"')}
          ${button(w('next'), 'data-action="next"', 'primary')}
          <button class="kr-btn kr-btn--primary" type="submit" data-submit hidden>${esc(w('epic_new.submit'))}</button>
        </div>
        ${sayHtml()}
      </form>
    </div>`;
    const form = view.querySelector('[data-form="epic"]');
    const show = () => {
      form.querySelectorAll('[data-step]').forEach((s, i) => { s.hidden = i !== step; });
      view.querySelectorAll('.pl-wizard li').forEach((li, i) => (i === step ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current')));
      form.querySelector('[data-action="back"]').hidden = step === 0;
      form.querySelector('[data-action="next"]').hidden = step === STEPS.length - 1;
      form.querySelector('[data-submit]').hidden = step !== STEPS.length - 1;
      form.querySelector(`[data-step="${STEPS[step]}"] h2`).setAttribute('tabindex', '-1');
      form.querySelector(`[data-step="${STEPS[step]}"] h2`).focus();
      showWsjf(form, w);
    };
    form.addEventListener('change', (e) => {
      if (e.target.name === 'portfolio') {
        const pf = e.target.value;
        form.querySelector('[data-by-portfolio]').innerHTML = field({ name: 'themes', label: w('fields.themes'), type: 'checks', options: pfThemes(pf).map((t) => ({ value: t.id, label: t.title })), hint: w('hints.themes') })
          + field({ name: 'value_streams', label: w('fields.value_streams'), type: 'checks', options: inPf(streams, pf).map((s) => ({ value: s.id, label: s.title })), hint: w('hints.no_streams') });
        form.querySelector('[data-scope]').innerHTML = scopeFields(w, {}, inPf(products, pf));
      }
      showWsjf(form, w);
    }, { signal });
    form.addEventListener('click', (e) => {
      const action = e.target.closest('[data-action]')?.dataset.action;
      if (action === 'next') {
        if (step === 0 && !form.querySelector('[name="title"]').value.trim()) {
          say(form, w('epic_new.title_needed'), 'error');
          form.querySelector('[name="title"]').focus();
          return;
        }
        say(form, '');
        step = Math.min(STEPS.length - 1, step + 1);
        show();
      } else if (action === 'back') {
        step = Math.max(0, step - 1);
        show();
      }
    }, { signal });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = epicBody(form);
      for (const k of Object.keys(body)) if (body[k] == null) delete body[k];
      try {
        const { data } = await write('POST', 'portfolio-epics', { body, signal });
        ctx.navigate(`/portfolio-epics/${enc(data.id)}`);
      } catch (err) {
        say(form, problemText(err), 'error');
      }
    }, { signal });
    show();
    form.querySelector('[name="title"]').focus();
  };

  await loadInto(view, ctx, w, load, draw);
}
