// Home · a person (K08): who someone is, for the page a search result opens: their name, job title, work role (which
// shapes their home), access role (which decides what they may do) and teams. From GET /api/v1/home/people/:id.
import { html } from '/ui/js/html.js';
import { pageHead } from '/ui/js/components/index.js';

export async function render(view, { params, ctx }) {
  const { t } = ctx;
  const state = (kind, heading, body) => html`<kr-state kind="${kind}" heading="${heading}" body="${body ?? ''}"></kr-state>`;
  await import('/kombuisco/components/state.js');
  view.innerHTML = String(state('loading', t('home.person.loading')));
  let person;
  try {
    person = await ctx.hostApi.get(`/home/people/${encodeURIComponent(params.id)}`);
  } catch (err) {
    if (!ctx.isCurrent()) return;
    const missing = err?.status === 404;
    view.innerHTML = String(html`<h1 class="visually-hidden">${t('home.person.error_heading')}</h1>${state(missing ? 'empty' : 'error', missing ? t('home.person.not_found', { id: params.id }) : t('home.person.error_heading'), missing ? '' : err.message)}`);
    return;
  }
  if (!ctx.isCurrent()) return;
  ctx.setTitle(person.name);
  const row = (label, value) => html`<div class="kf-person-page__row"><dt>${label}</dt><dd>${value || html`<span class="row__meta">${t('home.person.not_set')}</span>`}</dd></div>`;
  view.innerHTML = String(html`${pageHead({ eyebrow: t('home.person.eyebrow'), title: person.name, lead: person.active ? person.jobTitle ?? '' : t('home.person.left') })}
    <section class="card kf-person-page"><dl class="kf-person-page__list">
      ${row(t('home.person.job_title'), person.jobTitle)}
      ${row(t('home.person.work_role'), person.workRole)}
      ${row(t('home.person.access_role'), person.accessRole)}
      ${row(t('home.person.teams'), person.teams.length ? person.teams.map((tm, i) => html`${i ? ', ' : ''}${tm.name}`) : '')}
    </dl></section>`);
}
