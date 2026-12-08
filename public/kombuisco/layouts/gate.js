// The gate page layout (K08, R3.1): one approval gate drawn by the K05 card, <kr-approval-gate variant="full">, with the
// work item's delivery flow above it. The layout loads the gate, hands the card its data (the page's `view`, which in
// every client is gateView from the clients' library), and sends the person's vote; the server decides who may vote
// (K05) and the card shows what it answered. Loading and error states from <kr-state>; words from copy.yaml (layouts.gate.*).
import { esc } from '../lib/format.js';
import { STAGES, GATE_AFTER } from '../lib/vocab.js';
import '../components/approval-gate.js';
import '../components/flow-breadcrumb.js';
import '../components/state.js';

/** The stage a gate sits after: product-package is after Product, and so on. */
export const stageOfGate = (gate) => STAGES.find((s) => GATE_AFTER[s] === gate) ?? 'product';

/**
 * Mounts a gate page into `host`.
 * @param {HTMLElement} host
 * @param {object} o
 * @param {Function} o.t
 * @param {() => Promise<{ gate: object, etag?: string }>} o.load
 * @param {(gate: object) => object} o.view                 the card's data
 * @param {(o: { gate, etag, vote, reason }) => Promise<{ gate: object, etag?: string }>} o.vote
 * @param {(gate: object) => void} [o.onLoad]
 * @param {(gate: object) => void} [o.undo]                 when given, the card offers Undo (otherwise no-undo)
 * @param {(gate: object) => void} [o.delegate]             when given, the card offers Delegate (otherwise no-delegate)
 * @param {AbortSignal} [o.signal]
 */
export function mountGate(host, o) {
  const { t, load, view, vote, signal } = o;
  let gate = null;
  let etag = null;

  const state = (kind, heading, body) => `<kr-state kind="${kind}"${heading ? ` heading="${esc(heading)}"` : ''}${body ? ` body="${esc(body)}"` : ''}`
    + `${kind === 'loading' ? ` label="${esc(t('layouts.gate.loading'))}"` : ''}${kind === 'error' ? ` action="${esc(t('layouts.list.retry'))}"` : ''}></kr-state>`;

  function cardState() {
    if (gate.status === 'approved') return 'approved';
    if (gate.status === 'sent-back') return 'sent-back';
    return (gate.blocked_by ?? []).length ? 'blocked' : 'review';
  }

  function draw() {
    o.onLoad?.(gate);
    const stage = stageOfGate(gate.gate);
    const waiting = gate.status === 'waiting-for-approval';
    host.innerHTML = `<div class="kr-gatepage"><nav class="kr-gatepage__flow" aria-label="${esc(t('layouts.flow.label'))}">`
      + `<kr-flow-breadcrumb stage="${esc(waiting ? stage : STAGES[STAGES.indexOf(stage) + 1] ?? 'production')}"${waiting ? ` at-gate="${esc(gate.gate)}"` : ''}></kr-flow-breadcrumb></nav>`
      + '<p class="kr-gatepage__said kr-sr" role="status"></p>'
      + `<kr-approval-gate variant="full" state="${cardState()}" gate-id="${esc(gate.id)}"${o.undo ? '' : ' no-undo'}${o.delegate ? '' : ' no-delegate'}></kr-approval-gate></div>`;
    host.querySelector('kr-approval-gate').data = view(gate);
  }

  async function reload() {
    host.innerHTML = state('loading');
    try {
      ({ gate, etag } = await load());
      if (signal?.aborted) return;
      draw();
    } catch (err) {
      if (err?.name === 'AbortError') return;
      host.innerHTML = `<h1 class="kr-sr">${esc(t('layouts.gate.error_heading'))}</h1>${state('error', t('layouts.gate.error_heading'), err.message)}`;
    }
  }

  async function send(kind, reason) {
    try {
      ({ gate, etag } = await vote({ gate, etag, vote: kind, reason }));
      draw();
      host.querySelector('.kr-gatepage__said').textContent = t('layouts.gate.decided', { decision: t(`layouts.gate.status.${gate.status}`) });
    } catch (err) {
      // The card goes back to what the server last said; the reason the vote failed stays on the page.
      host.querySelector('kr-approval-gate')?.setAttribute('state', cardState());
      const box = document.createElement('div');
      box.className = 'kr-gatepage__error';
      box.setAttribute('role', 'alert');
      box.textContent = t('layouts.gate.failed', { reason: err.message });
      host.querySelector('.kr-gatepage__error')?.remove();
      host.querySelector('.kr-gatepage')?.prepend(box);
    }
  }

  host.addEventListener('kr-approve', () => send('approve', ''), { signal });
  host.addEventListener('kr-send-back', (e) => send('send-back', e.detail?.reason ?? ''), { signal });
  host.addEventListener('kr-retry', () => reload(), { signal });
  if (o.undo) host.addEventListener('kr-undo', () => o.undo(gate), { signal });
  if (o.delegate) host.addEventListener('kr-delegate', () => o.delegate(gate), { signal });

  reload();
  return { reload, get gate() { return gate; } };
}
