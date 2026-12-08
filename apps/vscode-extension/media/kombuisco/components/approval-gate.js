// <kr-approval-gate variant="full|compact" state="review|send-back|approved|sent-back|blocked">: one element for the four
// approval gates (brief §9.8) and their compact form (Approvals preview, side panel, VS Code).
//   review     Approve and Send back.
//   send-back  a required reason ("at least a sentence"); the submit stays disabled until it is filled. The reason goes
//              to the record's Commons thread (the page posts it).
//   approved   a teal handover card naming the next studio and teammates, with Undo for 30 seconds.
//   sent-back  a danger card naming the studio it went back to, with Undo.
//   blocked    Approve disabled, and a box that says exactly why and what unblocks it. A failing must-pass check blocks
//              even when the attribute says review.
// The element decides nothing: it fires kr-approve, kr-send-back { reason }, kr-delegate and kr-undo, and the page sets
// `state` once the server has answered. Only people approve; the server enforces it (K05). `no-undo` and `no-delegate`
// leave out a control the page has no action for (K08: the portal's gate page offers neither yet).
// .data = { id, gate, route: { from, to }, status, title, requested, contents: [{ label, href, status, statusLabel }],
//           checks: [{ name, passed, mustPass, reason }], evidence: {…}, approvers: [{ name, role, vote, at, you }],
//           cost: { spent, budget }, approveLabel, blockedReason, next: { studio, teammates: [{ name, job, ground, hair }] },
//           thread, sentBackTo, reason }
import { KrElement, define } from '../lib/base.js';
import { esc, safeUrl } from '../lib/format.js';
import { icon } from '../icons.js';
import { humanAvatar, teammateAvatar } from '../lib/avatars.js';
import { pill } from './status-pill.js';
import { meter, METER_CSS } from './cost-meter.js';
import { summary } from './readiness-checks.js';
import './evidence-pack.js';

export const TAG = 'kr-approval-gate';
export const STATES = ['review', 'send-back', 'approved', 'sent-back', 'blocked'];
export const VARIANTS = ['full', 'compact'];
export const MIN_REASON = 12;

export const reasonOk = (r) => String(r ?? '').trim().length >= MIN_REASON;

export function blockerOf(d) {
  if (!d) return '';
  if (d.blockedReason) return d.blockedReason;
  const failing = (d.checks ?? []).filter((c) => c.mustPass && !c.passed).map((c) => c.name);
  return failing.length ? `Can't approve until every must-pass check passes: ${failing.join('; ')}.` : '';
}

function approversBlock(d) {
  const list = d.approvers ?? [];
  const approved = list.filter((a) => a.vote === 'approved').length;
  const rows = list.map((a) => {
    const vote = a.vote === 'approved'
      ? pill('approved', a.at ? `Approved · ${a.at}` : 'Approved')
      : a.you ? pill('waiting', 'Your vote') : pill('waiting', 'Waiting');
    return `<li class="ap"><span class="tchip">${humanAvatar({ name: a.name, photo: a.photo, size: 28, decorative: true })}`
      + `<span class="who"><span class="nm">${esc(a.name)}</span><span class="jt">${esc([a.role, a.you ? 'you' : ''].filter(Boolean).join(' · '))}</span></span></span>${vote}</li>`;
  }).join('');
  return `<div class="aps"><span class="cap">Approvers · ${approved} of ${list.length}</span><ul>${rows}</ul></div>`;
}

function decision({ d, state, blocker, compact, reason, delegate }) {
  if (state === 'approved' || state === 'sent-back') return '';
  const parts = [approversBlock(d)];
  if (d.cost) parts.push(meter({ label: 'Cost so far', spent: d.cost.spent, budget: d.cost.budget }));
  if (state === 'send-back') {
    const ok = reasonOk(reason);
    parts.push(`<form class="sb" data-form="send-back" novalidate><label class="lbl" for="reason">Why are you sending it back?</label>`
      + `<textarea id="reason" class="in" required minlength="${MIN_REASON}" aria-describedby="reason-hint" data-key="reason">${esc(reason)}</textarea>`
      + `<span id="reason-hint" class="cap hint">At least a sentence. It is posted to the ${esc(d.thread ?? 'record')} Commons thread.</span>`
      + `<div class="btns"><button class="btn btn-primary" type="submit" data-key="submit"${ok ? '' : ' disabled'}>${icon('send-back')}Send back</button>`
      + `<button class="btn" type="button" data-action="cancel" data-key="cancel">Cancel</button></div></form>`);
  } else {
    if (blocker) parts.push(`<div class="blocked" role="note">${icon('blocked')}<span>${esc(blocker)}</span></div>`);
    const label = compact ? 'Approve' : (d.approveLabel || 'Approve');
    parts.push(`<div class="btns"><button class="btn btn-primary" type="button" data-action="approve" data-key="approve"${blocker ? ' disabled' : ''}>${icon('check')}${esc(label)}</button>`
      + `<button class="btn" type="button" data-action="send-back" data-key="send-back">${icon('send-back')}Send back</button></div>`);
    if (!compact && delegate) parts.push(`<button class="btn btn-ghost btn-sm del" type="button" data-action="delegate">${icon('person-add', { size: 16 })}Delegate to someone else</button>`);
    if (compact) parts.push(`<p class="cap note">Send back asks for a reason, which is posted to the ${esc(d.thread ?? 'record')} Commons thread.</p>`);
  }
  if (!compact && state !== 'send-back' && d.next?.teammates?.length) {
    const team = d.next.teammates.map((t) => `<li>${teammateAvatar({ ...t, size: 24, decorative: true })}<span><strong>${esc(t.name)}</strong> ${esc(t.job ?? '')}</span></li>`).join('');
    parts.push(`<div class="next"><span class="eyebrow">What happens after approval</span><p class="cap">${esc(d.next.studio ?? 'The next studio')} starts on it:</p><ul>${team}</ul></div>`);
  }
  return compact ? `<div class="dp dash">${parts.join('')}</div>` : `<aside class="dp" aria-label="Decision">${parts.join('')}</aside>`;
}

function outcome({ d, state, undo }) {
  if (state === 'approved') {
    const team = (d.next?.teammates ?? []).map((t) => `<li>${teammateAvatar({ ...t, size: 24, decorative: true })}<strong>${esc(t.name)}</strong><span class="cap">started · just now</span></li>`).join('');
    return `<div class="out ok" role="status">${icon('check-circle')}<div class="txt"><strong>Approved. Handed to ${esc(d.next?.studio ?? 'the next studio')}</strong>`
      + `${team ? `<ul>${team}</ul>` : ''}</div>${undo ? '<button class="btn btn-sm" type="button" data-action="undo">Undo</button>' : ''}</div>`;
  }
  if (state === 'sent-back') {
    return `<div class="out bad" role="status">${icon('send-back')}<div class="txt"><strong>Sent back to ${esc(d.sentBackTo ?? 'the owner')}</strong>`
      + `${d.reason ? `<span class="why">“${esc(d.reason)}”</span>` : ''}<span class="cap">The owner and drafting teammates are told.</span></div>`
      + `${undo ? '<button class="btn btn-sm" type="button" data-action="undo">Undo</button>' : ''}</div>`;
  }
  return '';
}

function checksCompact(d) {
  const checks = d.checks ?? [];
  if (!checks.length) return '';
  const s = summary(checks);
  const text = s.allPass ? `${s.passed} of ${s.total} readiness checks pass` : `${s.passed} of ${s.total} pass · ${s.failingMust} must-pass failing`;
  const items = checks.map((c) => `<li><span class="${c.passed ? 'ok-i' : 'bad-i'}">${icon(c.passed ? 'check-circle' : 'x-circle')}</span><span>${esc(c.name)}<span class="sr">${c.passed ? ' · pass' : ' · fail'}</span></span></li>`).join('');
  return `<div class="sum ${s.allPass ? 'ok' : 'bad'}">${icon(s.allPass ? 'check-circle' : 'x-circle')}${esc(text)}</div><ul class="cl">${items}</ul>`;
}

export function render(m) {
  const { d, variant } = m;
  if (!d) return '';
  const compact = variant === 'compact';
  const head = `<div class="chips">${compact ? '' : `<span class="chip">${icon('gate', { size: 14 })}${esc(d.gate ?? '')}</span>`}`
    + `${pill(m.state === 'approved' ? 'approved' : m.state === 'sent-back' ? 'sent-back' : (m.blocker ? 'blocked' : (d.status || 'waiting-for-approval')))}`
    + `${d.route ? `<span class="cap">${esc(d.route.from)} → ${esc(d.route.to)}</span>` : ''}</div>`
    + (compact ? `<h3 class="st2 title">${esc(d.title)}</h3>` : `<h2 class="title big">${esc(d.title)}</h2>`)
    + (d.requested && !compact ? `<p class="cap req">${esc(d.requested)}</p>` : '');
  if (compact) {
    return `<section class="gate compact" part="gate" aria-label="${esc(d.title)}">${head}${outcome(m)}${m.state === 'approved' || m.state === 'sent-back' ? '' : checksCompact(d)}`
      + `${decision({ ...m, compact: true })}</section>`;
  }
  const contents = (d.contents ?? []).map((c) => `<li><span class="mut-i">${icon('document')}</span>`
    + `${c.href ? `<a class="lnk" href="${esc(safeUrl(c.href))}">${esc(c.label)}</a>` : `<span>${esc(c.label)}</span>`}${c.status ? pill(c.status, c.statusLabel) : ''}</li>`).join('');
  const main = `<div class="main"><slot name="extras"></slot>`
    + (contents ? `<section class="card pad"><h3 class="st2">What's inside</h3><ul class="inside">${contents}</ul></section>` : '')
    + ((d.checks ?? []).length ? '<section class="card pad"><kr-readiness-checks></kr-readiness-checks></section>' : '')
    + (d.evidence ? '<section class="card pad"><kr-evidence-pack></kr-evidence-pack></section>' : '')
    + '</div>';
  return `<section class="gate full" part="gate" aria-label="${esc(d.title)}"><header class="head">${head}${outcome(m)}</header>${main}${decision({ ...m, compact: false })}</section>`;
}

export class KrApprovalGate extends KrElement {
  static attrs = ['variant', 'state', 'gate-id', 'no-undo', 'no-delegate'];
  static css = `:host { display: block; container-type: inline-size; }
.gate { display: flex; flex-direction: column; gap: 14px; }
.chips { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.title { margin: 0; }
.compact .title { font-size: 20px; }
.big { font: var(--kr-type-page-2); letter-spacing: var(--kr-track-page-2); }
.req { font-weight: 500; }
.sum { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 12px; font-weight: 600; font-size: 14px; }
.sum.ok { background: var(--kr-tone-ok-bg); color: var(--kr-tone-ok-fg); }
.sum.bad { background: var(--kr-tone-bad-bg); color: var(--kr-tone-bad-fg); }
.cl li { display: flex; gap: 8px; align-items: flex-start; font-size: 14px; padding: 3px 0; }
.dp { display: flex; flex-direction: column; gap: 14px; }
.compact .dp { padding-top: 12px; }
.aps { display: flex; flex-direction: column; gap: 10px; }
.aps ul { display: flex; flex-direction: column; gap: 10px; }
.ap { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.btns { display: flex; gap: 8px; flex-wrap: wrap; }
.btns .btn { flex: 1; }
.full .btns { flex-direction: column; }
.del { align-self: flex-start; }
.blocked { display: flex; gap: 8px; align-items: flex-start; padding: 10px 12px; border-radius: 12px; background: var(--kr-tone-bad-bg); color: var(--kr-tone-bad-fg); font-size: 14px; font-weight: 600; }
.blocked .icon { margin-top: 1px; }
.sb { display: flex; flex-direction: column; gap: 8px; }
.lbl { font: var(--kr-type-label); }
.hint { font-weight: 500; }
.note { font-weight: 500; }
.next { display: flex; flex-direction: column; gap: 6px; padding-top: 12px; border-top: 1px dashed var(--kr-border-strong); }
.next ul, .out ul { display: flex; flex-direction: column; gap: 6px; }
.next li, .out li { display: flex; gap: 8px; align-items: center; font-size: 14px; }
.out { display: flex; gap: 10px; align-items: flex-start; padding: 14px 16px; border-radius: 16px; }
.out.ok { background: var(--kr-tone-ok-bg); color: var(--kr-tone-ok-fg); }
.out.bad { background: var(--kr-tone-bad-bg); color: var(--kr-tone-bad-fg); }
.out .txt { flex: 1; display: flex; flex-direction: column; gap: 6px; }
.out .cap { color: inherit; opacity: .9; }
.why { font-style: italic; }
.main { display: flex; flex-direction: column; gap: var(--kr-gap); min-width: 0; }
.pad { padding: var(--kr-pad-card); }
.inside li { display: flex; align-items: center; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--kr-divider); flex-wrap: wrap; }
.inside li:last-child { border-bottom: 0; }
.inside .pill { margin-left: auto; }
.full .dp { background: var(--kr-surface); border: 1px solid var(--kr-border); border-radius: var(--kr-radius-card); padding: var(--kr-pad-card); }
@container (min-width: 820px) {
  .gate.full { display: grid; grid-template-columns: minmax(0, 1fr) 340px; grid-template-areas: "head head" "main side"; gap: var(--kr-gap) 24px; align-items: start; }
  .full .head { grid-area: head; display: flex; flex-direction: column; gap: 12px; }
  .full .main { grid-area: main; }
  .full .dp { grid-area: side; position: sticky; top: 16px; }
}
${METER_CSS}`;
  static render = render;

  model() {
    const d = this.data;
    const blocker = blockerOf(d);
    let state = this.attr('state');
    if (!STATES.includes(state)) state = blocker ? 'blocked' : 'review';
    return { d, variant: VARIANTS.includes(this.attr('variant')) ? this.attr('variant') : 'full', state, blocker, reason: this._reason ?? '',
      undo: this._undo !== false && !this.flag('no-undo'), delegate: !this.flag('no-delegate') };
  }

  afterRender() {
    const d = this.data;
    const checks = this.shadowRoot.querySelector('kr-readiness-checks');
    if (checks) checks.data = d.checks;
    const ev = this.shadowRoot.querySelector('kr-evidence-pack');
    if (ev) ev.data = d.evidence;
    const state = this.getAttribute('state');
    if (state === 'send-back' && this._focusReason) { this._focusReason = false; this.shadowRoot.getElementById('reason')?.focus(); }
    if ((state === 'approved' || state === 'sent-back') && this._undo === undefined) {
      this._undo = true;
      clearTimeout(this._undoTimer);
      this._undoTimer = setTimeout(() => { this._undo = false; if (this.isConnected) this.update(); }, 30_000);
    }
    if (state !== 'approved' && state !== 'sent-back') { clearTimeout(this._undoTimer); this._undo = undefined; }
  }

  disconnectedCallback() { clearTimeout(this._undoTimer); }

  onAction(action) {
    const gate = this.data?.id;
    if (action === 'approve') this.emit('kr-approve', { gate });
    if (action === 'delegate') this.emit('kr-delegate', { gate });
    if (action === 'undo') this.emit('kr-undo', { gate, state: this.getAttribute('state') });
    if (action === 'send-back') {
      this._before = this.getAttribute('state');
      this._reason = '';
      this._focusReason = true;
      this.setAttribute('state', 'send-back');
    }
    if (action === 'cancel') {
      if (this._before) this.setAttribute('state', this._before); else this.removeAttribute('state');
    }
  }

  onInput(e) {
    if (e.target.id !== 'reason') return;
    this._reason = e.target.value;
    const submit = this.shadowRoot.querySelector('[data-form="send-back"] [type="submit"]');
    if (submit) submit.disabled = !reasonOk(this._reason);
  }

  onSubmit(e) {
    e.preventDefault();
    if (!reasonOk(this._reason)) return;
    this.emit('kr-send-back', { gate: this.data?.id, reason: this._reason.trim() });
  }
}

define(TAG, KrApprovalGate);
