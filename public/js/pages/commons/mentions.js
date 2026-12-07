// The Commons page's pure helpers (CHG-005), kept apart from the page so Node's tests can load them.
const MENTION = /(^|[^\w@.])@([a-z0-9][a-z0-9-]{0,63})\b/g;

/** The ids named with @ in a post's text that are people or teammates the board knows, once each, in order. */
export function mentionsIn(text, known) {
  const out = [];
  for (const m of String(text ?? '').matchAll(MENTION)) if (known.has(m[2]) && !out.includes(m[2])) out.push(m[2]);
  return out;
}
