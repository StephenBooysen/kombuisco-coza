// Home · an approval gate (K08, R3.1): one gate of the four (K05) on the gate page layout, with the K05 card. The vote
// goes to POST /v1/approvals/{id}/votes with the revision the page read; the server decides who may vote.
import { mountGate } from '/kombuisco/layouts/gate.js';
import { gateView } from '/kombuisco-client/views.js';
import { v1 } from '/js/frame/v1.js';
import { recordHref } from './record.js';

export async function render(view, { params, ctx }) {
  const { t, signal } = ctx;
  const path = `approvals/${encodeURIComponent(params.id)}`;
  mountGate(view, {
    t,
    signal,
    load: async () => { const { data, etag } = await v1('GET', path, { signal }); return { gate: data, etag }; },
    view: (gate) => gateView(gate, { me: ctx.person?.id, hrefOf: recordHref }),
    vote: async ({ etag, vote, reason }) => {
      const { data, etag: next } = await v1('POST', `${path}/votes`, { body: { vote, reason }, headers: etag ? { 'If-Match': etag } : {}, signal });
      // The vote's answer is the gate itself; read it again for the blockers and state the card shows.
      const fresh = await v1('GET', path, { signal });
      return { gate: fresh.data ?? data, etag: fresh.etag ?? next };
    },
    onLoad: (gate) => ctx.setTitle(gate.title ?? gate.id),
  });
}
