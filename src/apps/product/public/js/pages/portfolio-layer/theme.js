// A strategic theme (K09, R2; the design's theme edit): what success looks like, its horizon and executive owner, its
// status, its measures (baseline, target, now), the portfolios that support it, and the portfolio epics working towards
// it. Retiring it takes it off its portfolios, and a retired theme is never assigned to new work.
// Data: GET /v1/themes/{id}, /v1/portfolios. Writes: PATCH /v1/themes/{id}.
import { esc, enc, BASE, wordsOf, read, all, write, problemText, headHtml, field, readForm, say, sayHtml, loadInto, meterHtml, button } from './common.js';
import { themeProgress } from './themes.js';

const STATUSES = ['proposed', 'active', 'achieved', 'retired'];

const measureRow = (w, m = {}, i = 0) => `<tr data-measure>
  <td><input name="measure" aria-label="${esc(w('fields.measure'))} ${i + 1}" value="${esc(m.measure ?? '')}"></td>
  <td><input name="baseline" type="number" step="any" aria-label="${esc(w('fields.baseline'))} ${i + 1}" value="${esc(m.baseline ?? '')}"></td>
  <td><input name="target" type="number" step="any" aria-label="${esc(w('fields.target'))} ${i + 1}" value="${esc(m.target ?? '')}"></td>
  <td><input name="current" type="number" step="any" aria-label="${esc(w('fields.current'))} ${i + 1}" value="${esc(m.current ?? '')}"></td>
  <td><input name="unit" aria-label="${esc(w('fields.unit'))} ${i + 1}" value="${esc(m.unit ?? '')}" size="6"></td>
  <td><button type="button" class="kr-btn" data-action="remove-measure">${esc(w('remove'))}</button></td>
</tr>`;

/** The measures of a measures table: rows with a measure, numbers where given. */
export function readMeasures(table) {
  return [...table.querySelectorAll('[data-measure]')].map((tr) => {
    const v = (name) => tr.querySelector(`[name="${name}"]`)?.value.trim() ?? '';
    const n = (name) => (v(name) === '' ? undefined : Number(v(name)));
    return { measure: v('measure'), baseline: n('baseline'), target: n('target'), current: n('current') ?? null, unit: v('unit') || undefined };
  }).filter((m) => m.measure);
}

export function measuresTable(w, measures, caption) {
  return `<div class="pl-scroll"><table class="pl-table pl-table--edit" data-measures>
    <caption class="pl-caption">${esc(caption)}</caption>
    <thead><tr><th scope="col">${esc(w('fields.measure'))}</th><th scope="col">${esc(w('fields.baseline'))}</th><th scope="col">${esc(w('fields.target'))}</th><th scope="col">${esc(w('fields.current'))}</th><th scope="col">${esc(w('fields.unit'))}</th><th scope="col"><span class="kr-sr">${esc(w('remove'))}</span></th></tr></thead>
    <tbody>${(measures.length ? measures : [{}]).map((m, i) => measureRow(w, m, i)).join('')}</tbody>
  </table></div>${button(w('add_measure'), 'data-action="add-measure"')}`;
}

/** Wires a measures table's add and remove buttons inside `host`. */
export function wireMeasures(host, w, signal) {
  host.addEventListener('click', (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'add-measure') {
      const body = host.querySelector('[data-measures] tbody');
      body.insertAdjacentHTML('beforeend', measureRow(w, {}, body.children.length));
      body.lastElementChild.querySelector('input').focus();
    } else if (action === 'remove-measure') {
      e.target.closest('[data-measure]')?.remove();
    }
  }, { signal });
}

export async function render(view, { params, ctx }) {
  const w = wordsOf(ctx);
  const { signal } = ctx;
  const canWrite = ctx.can('draft');
  const id = params.id;
  let etag = null;

  const load = async () => {
    const [res, portfolios] = await Promise.all([read(`themes/${enc(id)}`, { signal }), all('portfolios', { signal })]);
    etag = res.etag;
    return { t: res.data, portfolios };
  };

  const draw = ({ t, portfolios }) => {
    ctx.setTitle(t.title);
    const retired = t.status === 'retired';
    const editable = canWrite && !retired;
    const progress = themeProgress(t.measures);
    view.innerHTML = `<div class="pl">
      ${headHtml({ title: t.title, eyebrow: `<a href="${BASE}/themes">${esc(w('tabs.themes'))}</a> · <span class="pl-id">${esc(t.id)}</span> · ${esc(w(`theme_status.${t.status ?? 'proposed'}`))}`, lead: t.success ?? '' })}
      ${meterHtml(progress, w('themes.progress'))}
      ${retired ? `<p class="pl-note">${esc(w('themes.retired_note'))}</p>` : ''}
      <form class="pl-form" data-form="theme" aria-label="${esc(w('themes.edit'))}">
        <div class="pl-grid">
          ${field({ name: 'title', label: w('fields.name'), value: t.title, required: true, readOnly: !editable })}
          ${field({ name: 'status', label: w('fields.status'), type: 'select', value: t.status ?? 'proposed', options: STATUSES.map((s) => ({ value: s, label: w(`theme_status.${s}`) })), readOnly: !editable, hint: w('hints.theme_status') })}
          ${field({ name: 'horizon', label: w('fields.horizon'), value: t.horizon ?? '', readOnly: !editable })}
          ${field({ name: 'executive_owner', label: w('fields.executive_owner'), value: t.executive_owner ?? '', readOnly: !editable, hint: w('hints.person') })}
        </div>
        ${field({ name: 'success', label: w('fields.success'), type: 'textarea', rows: 2, value: t.success ?? '', readOnly: !editable })}
        ${field({ name: 'supports', label: w('fields.supported_by'), type: 'checks', value: t.supports ?? [], options: portfolios.map((p) => ({ value: p.id, label: p.title })), readOnly: !editable, hint: w('hints.no_portfolios') })}
        ${editable ? measuresTable(w, t.measures ?? [], w('fields.measures')) : `<h2 class="pl-h2">${esc(w('fields.measures'))}</h2><ul class="pl-list">${(t.measures ?? []).map((m) => `<li>${esc(m.measure)}: ${esc(m.baseline ?? '')} → ${esc(m.target ?? '')}${m.current != null ? ` (${esc(w('fields.current'))} ${esc(m.current)})` : ''}</li>`).join('')}</ul>`}
        ${editable ? `<div class="pl-buttons"><button class="kr-btn kr-btn--primary" type="submit">${esc(w('save'))}</button></div>` : ''}
        ${sayHtml()}
      </form>
      <section class="pl-section" aria-labelledby="pl-work"><h2 class="pl-h2" id="pl-work">${esc(w('themes.work'))}</h2>
        ${(t.work ?? []).length ? `<ul class="pl-list">${t.work.map((e) => `<li><a href="${BASE}/portfolio-epics/${enc(e.id)}">${esc(e.id)} ${esc(e.title ?? '')}</a> · ${esc(w(`stages.${e.stage ?? 'captured'}`))}</li>`).join('')}</ul>` : `<p class="pl-muted">${esc(w('themes.no_work'))}</p>`}
      </section>
    </div>`;
  };

  const reload = () => loadInto(view, ctx, w, load, draw);
  await reload();
  wireMeasures(view, w, signal);

  view.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-form="theme"]');
    if (!form) return;
    e.preventDefault();
    const table = form.querySelector('[data-measures]');
    for (const input of table?.querySelectorAll('input') ?? []) input.disabled = true; // read below, not as fields
    const values = readForm(form, { blanks: true });
    for (const input of table?.querySelectorAll('input') ?? []) input.disabled = false;
    const body = { ...values, supports: values.supports ?? [], ...(table ? { measures: readMeasures(table) } : {}) };
    try {
      await write('PATCH', `themes/${enc(id)}`, { body, etag, signal });
      await reload();
      say(view, w('saved'));
    } catch (err) {
      say(form, problemText(err), 'error');
    }
  }, { signal });
}
