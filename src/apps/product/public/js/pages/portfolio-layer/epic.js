// A portfolio epic (K09, R6; the design's portfolio epic detail): its hypothesis as one sentence, the lean business case
// (outcomes, leading indicators, MVP), the product epics teammates drafted once it was Implementing, its properties
// with WSJF, and its go/no-go decisions. It moves one stage at a time: Analysing to Ready and Ready to Implementing
// wait for lean portfolio management's decision, and Implementing keeps to the portfolio's WIP limit. A named approver
// decides here. Data: GET /v1/portfolio-epics/{id}, /v1/approvals/{id}, /v1/portfolios, /v1/themes, /v1/value-streams,
// /v1/products. Writes: PATCH /v1/portfolio-epics/{id}, POST /v1/portfolio-epics/{id}/move, POST /v1/decisions/{id}/decide.
import { esc, enc, BASE, wordsOf, read, all, write, problemText, headHtml, field, say, sayHtml, loadInto, button, titleIn, money, importedAs } from './common.js';
import { HYPOTHESIS, hypothesisFields, scopeFields, sizeFields, epicBody, showWsjf } from './epic-new.js';
import { STAGES } from './epics.js';
import { pill } from '/kombuisco/components/status-pill.js';

const next = (stage) => STAGES[STAGES.indexOf(stage ?? 'captured') + 1] ?? null;
const GATED = new Set(['analysing>ready', 'ready>implementing']);

export async function render(view, { params, ctx }) {
  const w = wordsOf(ctx);
  const { signal } = ctx;
  const canWrite = ctx.can('draft');
  const id = params.id;
  const moved = await importedAs('portfolio-epics', id, signal);
  if (moved) return ctx.navigate(`/portfolio-epics/${enc(moved)}`, { replace: true });
  let etag = null;
  let lists = null;
  let editing = false;

  const load = async () => {
    const res = await read(`portfolio-epics/${enc(id)}`, { signal });
    etag = res.etag;
    lists ??= Object.fromEntries(await Promise.all(['portfolios', 'themes', 'value-streams', 'products'].map(async (k) => [k, await all(k, { signal }).catch(() => [])])));
    const open = (res.data.gonogo ?? []).filter((d) => d.status === 'open');
    const decisions = Object.fromEntries(await Promise.all(open.map(async (d) => {
      const g = await read(`approvals/${enc(d.decision)}`, { signal }).catch(() => null);
      return [d.decision, g];
    })));
    return { e: res.data, decisions };
  };

  const sentence = (h = {}) => HYPOTHESIS.filter((f) => h[f]).map((f) => `<span class="pl-h-lead">${esc(w(`hypothesis.${f}`))}</span> ${esc(h[f])}`).join(' ');

  const draw = ({ e, decisions }) => {
    ctx.setTitle(`${e.id} ${e.title}`);
    const stage = e.stage ?? 'captured';
    const to = next(stage);
    const gated = to && GATED.has(`${stage}>${to}`);
    const pf = lists.portfolios.find((p) => p.id === e.portfolio);
    const productTitle = (pid) => titleIn(lists.products, pid);
    const decisionRow = (d) => {
      const g = decisions[d.decision];
      const mine = g && ctx.can('approve') && (g.data.votes ?? []).some((v) => v.person === ctx.person?.id && v.vote !== 'approve');
      return `<li class="pl-decision">
        <span class="pl-id">${esc(d.decision)}</span> ${esc(w('epic.decision_move', { from: w(`stages.${d.from}`), to: w(`stages.${d.to}`) }))}
        ${d.status === 'open' ? pill('waiting-for-approval', w('epic.decision_status.open')) : d.status === 'go' ? pill('approved', w('epic.decision_status.go')) : pill('sent-back', w('epic.decision_status.no-go'))}
        ${d.reason ? `<p class="pl-muted">${esc(w('epic.reason', { reason: d.reason }))}</p>` : ''}
        ${d.waiting ? `<p class="pl-note">${esc(d.waiting)}</p>` : ''}
        ${g && d.status === 'open' ? `<p class="pl-muted">${esc(w('epic.decided_by', { people: (g.data.votes ?? []).map((v) => v.person).join(', ') }))}</p>` : ''}
        ${mine ? `<form class="pl-form pl-decide" data-form="decide" data-decision="${esc(d.decision)}" data-etag="${esc(g.etag)}" aria-label="${esc(w('epic.decide'))}">
          ${field({ name: 'reason', label: w('epic.reason_label'), type: 'textarea', rows: 2, hint: w('epic.reason_hint') })}
          <div class="pl-buttons"><button class="kr-btn kr-btn--primary" type="submit" value="go">${esc(w('epic.go'))}</button><button class="kr-btn" type="submit" value="no-go">${esc(w('epic.no_go'))}</button></div>
          ${sayHtml()}
        </form>` : ''}
      </li>`;
    };
    const props = [
      ['fields.portfolio', pf ? `<a href="${BASE}/portfolios/${enc(pf.id)}">${esc(pf.title)}</a>` : esc(e.portfolio ?? '')],
      ['fields.epic_owner', esc(e.owner ?? w('none'))],
      ['fields.themes', (e.themes ?? []).map((t) => `<a href="${BASE}/themes/${enc(t)}">${esc(titleIn(lists.themes, t))}</a>`).join(', ') || esc(w('none'))],
      ['fields.value_streams', (e.value_streams ?? []).map((s) => `<a href="${BASE}/value-streams/${enc(s)}">${esc(titleIn(lists['value-streams'], s))}</a>`).join(', ') || esc(w('none'))],
      ['fields.products_touched', (e.products ?? []).map((p) => `<a href="${BASE}/products/${enc(p)}">${esc(productTitle(p))}</a>`).join(', ') || esc(w('none'))],
      ['fields.size', esc(e.size ? w(`sizes.${e.size}`) : w('none'))],
      ['columns.wsjf', esc(e.wsjf ?? w('none'))],
      ['fields.cost', esc(money(e.cost_usd, w('none')))],
    ];
    view.innerHTML = `<div class="pl">
      ${headHtml({
        title: e.title,
        eyebrow: `<a href="${BASE}/portfolio-epics">${esc(w('tabs.epics'))}</a> · <span class="pl-id">${esc(e.id)}</span> · ${esc(w(`stages.${stage}`))}`,
        actions: canWrite ? `${button(editing ? w('cancel') : w('edit'), `data-action="edit" aria-expanded="${editing}"`)}${to && stage !== 'done' ? button(gated ? w('epic.ask_move', { to: w(`stages.${to}`) }) : w('epic.move', { to: w(`stages.${to}`) }), `data-action="move" data-to="${to}"`, 'primary') : ''}${stage !== 'done' && to !== 'done' ? button(w('epic.stop'), 'data-action="move" data-to="done"') : ''}` : '',
      })}
      ${sayHtml()}
      ${editing ? `<form class="pl-form pl-panel" data-form="edit" aria-label="${esc(w('epic.edit'))}">
          ${field({ name: 'title', label: w('fields.title'), value: e.title, required: true })}
          ${field({ name: 'owner', label: w('fields.epic_owner'), value: e.owner ?? '', hint: w('hints.person') })}
          ${field({ name: 'themes', label: w('fields.themes'), type: 'checks', value: e.themes ?? [], options: lists.themes.filter((t) => t.status !== 'retired' || (e.themes ?? []).includes(t.id)).map((t) => ({ value: t.id, label: t.title })), hint: w('hints.themes') })}
          ${field({ name: 'value_streams', label: w('fields.value_streams'), type: 'checks', value: e.value_streams ?? [], options: lists['value-streams'].filter((s) => s.portfolio === e.portfolio).map((s) => ({ value: s.id, label: s.title })), hint: w('hints.no_streams') })}
          <h2 class="pl-h2">${esc(w('epic_new.step.hypothesis'))}</h2>${hypothesisFields(w, e)}
          <h2 class="pl-h2">${esc(w('epic_new.step.scope'))}</h2>${scopeFields(w, e, lists.products.filter((p) => p.portfolio === e.portfolio && !['retired', 'sunset'].includes(p.stage)))}
          <h2 class="pl-h2">${esc(w('epic_new.step.size'))}</h2>${sizeFields(w, e)}
          <div class="pl-buttons"><button class="kr-btn kr-btn--primary" type="submit">${esc(w('save'))}</button></div>
          ${sayHtml()}
        </form>` : `
      <section class="pl-section" aria-labelledby="pl-hyp"><h2 class="pl-h2" id="pl-hyp">${esc(w('epic.hypothesis'))}</h2>
        ${Object.keys(e.hypothesis ?? {}).length ? `<p class="pl-sentence">${sentence(e.hypothesis)}</p>` : `<p class="pl-muted">${esc(w('epic.no_hypothesis'))}</p>`}</section>
      <div class="pl-columns">
        <section class="pl-section" aria-labelledby="pl-out"><h2 class="pl-h2" id="pl-out">${esc(w('fields.outcomes'))}</h2>
          ${(e.outcomes ?? []).length ? `<ul class="pl-list">${e.outcomes.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>` : `<p class="pl-muted">${esc(w('none'))}</p>`}</section>
        <section class="pl-section" aria-labelledby="pl-ind"><h2 class="pl-h2" id="pl-ind">${esc(w('fields.leading_indicators'))}</h2>
          ${(e.leading_indicators ?? []).length ? `<ul class="pl-list">${e.leading_indicators.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>` : `<p class="pl-muted">${esc(w('none'))}</p>`}</section>
      </div>
      <section class="pl-section" aria-labelledby="pl-mvp"><h2 class="pl-h2" id="pl-mvp">${esc(w('fields.mvp'))}</h2><p>${esc(e.mvp ?? w('none'))}</p>
        ${e.out_of_scope ? `<p class="pl-muted">${esc(w('epic.out_of_scope', { text: e.out_of_scope }))}</p>` : ''}</section>`}
      <section class="pl-section" aria-labelledby="pl-pe"><h2 class="pl-h2" id="pl-pe">${esc(w('epic.product_epics'))}</h2>
        ${(e.product_epics ?? []).length ? `<ul class="pl-list">${e.product_epics.map((p) => `<li><a href="/home/records/${enc(p.epic)}">${esc(p.epic)}</a> · ${esc(productTitle(p.product))}${p.teammate ? ` · ${esc(w('epic.drafted_by', { who: p.teammate }))}` : ''}</li>`).join('')}</ul>`
          : `<p class="pl-muted">${esc(w(['implementing', 'done'].includes(stage) ? 'epic.drafting' : 'epic.no_product_epics'))}</p>`}
      </section>
      <section class="pl-section" aria-labelledby="pl-props"><h2 class="pl-h2" id="pl-props">${esc(w('epic.properties'))}</h2>
        <dl class="pl-props">${props.map(([k, v]) => `<div><dt>${esc(w(k))}</dt><dd>${v}</dd></div>`).join('')}</dl></section>
      <section class="pl-section" aria-labelledby="pl-gng"><h2 class="pl-h2" id="pl-gng">${esc(w('epic.decisions'))}</h2>
        <p class="pl-muted">${esc(w('epic.decisions_lead', { people: (pf?.approvers ?? []).join(', ') || w('none') }))}</p>
        ${(e.gonogo ?? []).length ? `<ul class="pl-decisions">${e.gonogo.map(decisionRow).join('')}</ul>` : `<p class="pl-muted">${esc(w('epic.no_decisions'))}</p>`}
      </section>
    </div>`;
    const form = view.querySelector('[data-form="edit"]');
    if (form) {
      showWsjf(form, w);
      form.addEventListener('change', () => showWsjf(form, w), { signal });
    }
  };

  const reload = () => loadInto(view, ctx, w, load, draw);
  await reload();

  view.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('[data-action]');
    if (!btn) return;
    if (btn.dataset.action === 'edit') {
      editing = !editing;
      await reload();
      return;
    }
    if (btn.dataset.action !== 'move') return;
    const to = btn.dataset.to;
    btn.disabled = true;
    try {
      const { data } = await write('POST', `portfolio-epics/${enc(id)}/move`, { body: { to }, etag, signal });
      await reload();
      say(view, data?.decision ? w('epic.decision_opened', { id: data.decision.id }) : w('epic.moved', { to: w(`stages.${to}`) }));
    } catch (err) {
      btn.disabled = false;
      say(view, problemText(err), 'error');
    }
  }, { signal });

  view.addEventListener('submit', async (ev) => {
    const form = ev.target.closest('form');
    if (!form) return;
    ev.preventDefault();
    if (form.dataset.form === 'decide') {
      const decision = ev.submitter?.value === 'no-go' ? 'no-go' : 'go';
      const reason = form.querySelector('[name="reason"]').value.trim();
      try {
        await write('POST', `decisions/${enc(form.dataset.decision)}/decide`, { body: { decision, ...(reason ? { reason } : {}) }, etag: form.dataset.etag, signal });
        await reload();
        say(view, w(decision === 'go' ? 'epic.decided_go' : 'epic.decided_no_go'));
      } catch (err) {
        say(form, problemText(err), 'error');
      }
      return;
    }
    if (form.dataset.form !== 'edit') return;
    try {
      await write('PATCH', `portfolio-epics/${enc(id)}`, { body: epicBody(form), etag, signal });
      editing = false;
      await reload();
      say(view, w('saved'));
    } catch (err) {
      say(form, problemText(err), 'error');
    }
  }, { signal });
}
