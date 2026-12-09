// R6.5: once a portfolio epic is Implementing, teammates draft its product epics, one per product it touches. A run of
// kind `draft-product-epics` (runs.js), started by the move into Implementing (or again by POST /runs, which drafts
// only what is still missing). Each product's draft is its own step, so a restart never drafts one twice.
//
// The drafter is a teammate assigned to the product (its Product Studio teammate first). Its work is a teammate task:
// `teammateTask` runs it as that teammate through the host's teammates service, which checks, bills and attributes it
// (src/services/agents.js). The draft is an epic work item in the product, status draft, created by the teammate, with
// the product's product-package approvers: agents propose, people decide.
import { slug } from '../store/paths.js';
import { HYPOTHESIS_FIELDS } from './rules.js';

const WORK_TYPE = 'portfolio-epic.draft';
const LABEL = { for: 'For', who: 'who', the: 'the', is_a: 'is a', that: 'that', unlike: 'unlike', our_solution: 'our solution' };

/** In a test run only (CHG-007), a task with no teammates service plays its scripted answer. */
const testRun = () => process.env.NODE_ENV !== 'production' && (process.env.NODE_ENV === 'test' || Boolean(process.env.NODE_TEST_CONTEXT));

/** The teammate who drafts a product's epic: an active one assigned to it, Product Studio's first. */
export function drafterFor(product, index) {
  const assigned = (product.data.teammates ?? []).map((id) => index.get(id)).filter((t) => t?.type === 'teammate' && t.data.stage === 'active');
  return assigned.find((t) => t.data.studio === 'product') ?? assigned[0] ?? null;
}

/** The draft a teammate starts from: the portfolio epic's hypothesis, outcomes and MVP, for this product. */
export function scriptedDraft(epic, product) {
  const d = epic.data;
  const hypothesis = HYPOTHESIS_FIELDS.filter((f) => d.hypothesis?.[f]).map((f) => `${LABEL[f]} ${d.hypothesis[f]}`).join(' ');
  const list = (items) => (items ?? []).map((x) => `- ${x}`).join('\n');
  return {
    title: `${d.title}: ${product.data.title ?? product.id}`,
    body: [
      `Drafted from the portfolio epic ${epic.id}, ${d.title}, for ${product.data.title ?? product.id}.`,
      hypothesis ? `## Hypothesis\n\n${hypothesis}.` : '',
      (d.outcomes ?? []).length ? `## Business outcomes\n\n${list(d.outcomes)}` : '',
      (d.leading_indicators ?? []).length ? `## Leading indicators\n\n${list(d.leading_indicators)}` : '',
      d.mvp ? `## MVP\n\n${d.mvp}` : '',
      `## What ${product.data.title ?? product.id} does for it\n\n[PLACEHOLDER: the product's part, for the product owner to confirm]`,
    ].filter(Boolean).join('\n\n'),
  };
}

/** The teammate's answer as { title, body }: an object, JSON text, or plain markdown (the body). */
function readAnswer(output, fallback) {
  if (output && typeof output === 'object' && (output.title || output.body)) return { title: String(output.title ?? fallback.title), body: String(output.body ?? fallback.body) };
  const text = typeof output === 'string' ? output.trim() : '';
  if (!text) return fallback;
  try {
    const json = JSON.parse(/```(?:json)?\s*([\s\S]*?)```/.exec(text)?.[1] ?? text);
    if (json && typeof json === 'object' && (json.title || json.body)) return { title: String(json.title ?? fallback.title), body: String(json.body ?? fallback.body) };
  } catch { /* markdown */ }
  return { title: fallback.title, body: text };
}

/**
 * @param {object} runs           runs.js
 * @param {object} o
 * @param {Function} [o.teammateTask]  ({ teammate, workType, record, product, caller, task, context, scripted }) =>
 *                                     Promise<{ output, costUsd, scripted }>: the host's teammates service
 */
export function registerDrafting(runs, { store, index, ids, clock, teammateTask = null }) {
  async function ask(request) {
    if (typeof teammateTask === 'function') return teammateTask(request);
    if (testRun()) return { output: request.scripted, costUsd: 0, scripted: true };
    throw new Error('Teammates are not running here, so no teammate can draft the product epics.');
  }

  runs.register('draft-product-epics', async (ctx) => {
    const entry = index.get(String(ctx.record ?? ''));
    if (!entry || entry.type !== 'portfolio-epic') throw new Error(`${ctx.record} is not a portfolio epic.`);
    const epic = await store.read(entry.path);
    if (!['implementing', 'done'].includes(epic.data.stage)) throw new Error(`${epic.id} is ${epic.data.stage}: its product epics are drafted once it is Implementing (R6.5).`);
    const drafted = [];
    for (const productId of epic.data.products ?? []) {
      drafted.push(await ctx.step(`draft ${productId}`, async () => {
        const existing = index.list({ types: ['epic'], product: productId, where: (e) => e.data.portfolio_epic === epic.id })[0];
        if (existing) return { product: productId, epic: existing.id, already: true };
        const product = index.get(productId);
        if (!product || product.type !== 'product') return { product: productId, skipped: `${productId} is not in the products register.` };
        if (['retired', 'sunset'].includes(product.data.stage)) return { product: productId, skipped: `${product.data.title} is ${product.data.stage}: no new epics are made for it.` };
        const teammate = drafterFor(product, index);
        if (!teammate) return { product: productId, skipped: `No active teammate is assigned to ${product.data.title}: assign one on the product, then run the drafting again.` };
        const fallback = scriptedDraft(epic, product);
        let answer;
        try {
          answer = await ask({
            teammate: teammate.id, workType: WORK_TYPE, record: epic.id, product: productId, caller: ctx.input?.requested_by ?? null,
            task: `Draft the product epic for ${product.data.title} from the portfolio epic ${epic.id} ${epic.data.title}: a title and a markdown body with what ${product.data.title} does towards the hypothesis, its outcomes and the MVP. Answer as JSON { "title", "body" }.`,
            context: JSON.stringify({ portfolio_epic: { id: epic.id, ...epic.data }, product: { id: product.id, ...product.data } }).slice(0, 20_000),
            scripted: fallback,
          });
        } catch (err) {
          return { product: productId, teammate: teammate.id, skipped: `${teammate.data.name ?? teammate.id} could not draft it: ${err.message}` };
        }
        const draft = readAnswer(answer?.output, fallback);
        const id = await ids.next('EP');
        const at = clock.iso();
        await store.create(`products/${productId}/epics/${id}-${slug(draft.title)}/epic.md`, {
          id, type: 'epic', title: draft.title, status: 'draft', product: productId, portfolio_epic: epic.id,
          drafted_by: teammate.id, approvers: product.data.gates?.['product-package'] ?? [],
          created_at: at, created_by: teammate.id, updated_at: at, updated_by: teammate.id,
        }, draft.body, { actor: teammate.id, actorKind: 'teammate', source: 'run', detail: { run: ctx.id, portfolio_epic: epic.id, cost_usd: Number(answer?.costUsd) || 0 } });
        return { product: productId, epic: id, teammate: teammate.id, cost_usd: Number(answer?.costUsd) || 0, scripted: Boolean(answer?.scripted) };
      }));
    }
    await ctx.step('link', async () => {
      const made = drafted.filter((d) => d.epic).map((d) => ({ epic: d.epic, product: d.product, teammate: d.teammate ?? null }));
      for (let attempt = 1; ; attempt++) {
        const now = await store.read(entry.path);
        const known = new Set((now.data.product_epics ?? []).map((p) => p.epic));
        const add = made.filter((m) => !known.has(m.epic));
        if (!add.length) return { linked: 0 };
        try {
          await store.update(entry.path, (cur) => ({ data: { ...cur.data, product_epics: [...(cur.data.product_epics ?? []), ...add], updated_at: clock.iso() } }), { ifMatch: String(now.revision), actor: 'system', source: 'run' });
          return { linked: add.length };
        } catch (err) {
          if (err.status !== 409 || attempt >= 3) throw err;
        }
      }
    });
    return { drafted };
  }, { title: 'Draft product epics' });
}
