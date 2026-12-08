// What to notify a person of (K07.4, R3): approvals waiting for them, blockers and replies addressed to them. A pure
// function of what was seen before and what the factory says now, so the Chrome service worker (and any other client)
// only fetches and shows. A notification names the record and the person, never the content of a post (design,
// "Notifications"): a private thread's words stay in KombuisCo.
//
// The first check after install records what is there without notifying, so a person is not told about a backlog
// they already know about. After that each gate and post is told once.

const GATE_LABEL = { 'product-package': 'Product package', 'design-package': 'Design package', 'build-package': 'Build package', 'go-live': 'Go-live' };
const MAX_SEEN = 500;

/**
 * @param {object|null} state  what the last check kept: `{ gates: string[], postsSince: string|null, posts: string[] }`
 * @param {object} now
 * @param {Array} now.inbox    the rows of `GET /v1/approvals?mine=true`
 * @param {Array} now.posts    the rows of `GET /v1/commons/posts?notify=me`, newest first
 * @param {string} now.at      the time of this check (ISO), kept as the next `since` when no post is newer
 * @returns {{ notifications: Array<{ id, kind, title, message, record }>, state: object, needsYou: number }}
 */
export function notificationsFor(state, { inbox = [], posts = [], at = null }) {
  const first = !state;
  const seenGates = new Set(state?.gates ?? []);
  const seenPosts = new Set(state?.posts ?? []);
  const out = [];

  for (const g of inbox) {
    if (seenGates.has(g.id)) continue;
    out.push({
      id: `gate:${g.id}`, kind: 'approval', record: g.record ?? null,
      title: `${GATE_LABEL[g.gate] ?? g.gate ?? 'A gate'} waits for you`,
      message: `${g.record ?? g.id}${g.requested_by ? `, requested by ${g.requested_by}` : ''}${g.blocked_by?.length ? '. Blocked for now.' : '.'}`,
    });
  }

  for (const p of posts) {
    if (seenPosts.has(p.id)) continue;
    const who = p.author ?? 'Someone';
    const on = p.record ?? p.channel ?? 'a thread';
    const kind = p.kind === 'blocker' ? 'blocker' : p.reply_to ? 'reply' : 'mention';
    out.push({
      id: `post:${p.id}`, kind, record: p.record ?? null,
      title: kind === 'blocker' ? `Blocker on ${on}` : kind === 'reply' ? `${who} replied on ${on}` : `${who} mentioned you on ${on}`,
      message: kind === 'blocker' ? `${who} raised a blocker. Open it in KombuisCo.` : 'Open the thread in KombuisCo to read it.',
    });
  }

  const newest = posts.reduce((max, p) => (String(p.created_at ?? '') > max ? String(p.created_at) : max), state?.postsSince ?? '');
  const next = {
    // The gates still waiting: a gate that leaves the inbox and comes back (sent back, then asked again) is told again.
    gates: inbox.map((g) => g.id),
    posts: [...new Set([...posts.map((p) => p.id), ...seenPosts])].slice(0, MAX_SEEN),
    postsSince: newest || state?.postsSince || at || null,
  };
  return { notifications: first ? [] : out, state: next, needsYou: inbox.length };
}
