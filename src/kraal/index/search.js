// BM25 keyword search over the index (R4.4), kept up to date one record at a time: each record's term frequencies,
// the document frequency of each term and the total length are adjusted on every upsert and removal, so a search
// never rebuilds anything. The tokenizer is the one Teammates uses for skills (src/apps/teammate/src/services/retrieval.js).

const STOPWORDS = new Set(
  'a an and are as at be but by can do does for from has have how i if in into is it its me my no not of on or our please so than that the their them then there these they this to up us was we what when where which who why will with would you your'.split(' '),
);

/** Lowercased word tokens without stopwords; plurals folded ("slots" matches "slot", "policies" "policy"). */
export function tokenize(text) {
  return (String(text ?? '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter((w) => w.length > 1 && !STOPWORDS.has(w))
    .map((w) => (w.length > 4 && w.endsWith('ies') ? `${w.slice(0, -3)}y` : w.length > 3 && /[^su]s$/.test(w) ? w.slice(0, -1) : w));
}

export function createSearch({ k1 = 1.2, b = 0.75 } = {}) {
  const docs = new Map(); // key -> { tf: Map, length }
  const postings = new Map(); // term -> Set(key)
  let totalLength = 0;

  function remove(key) {
    const doc = docs.get(key);
    if (!doc) return;
    for (const term of doc.tf.keys()) {
      const set = postings.get(term);
      set.delete(key);
      if (!set.size) postings.delete(term);
    }
    totalLength -= doc.length;
    docs.delete(key);
  }

  function put(key, text) {
    remove(key);
    const tokens = tokenize(text);
    const tf = new Map();
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
    for (const term of tf.keys()) {
      if (!postings.has(term)) postings.set(term, new Set());
      postings.get(term).add(key);
    }
    docs.set(key, { tf, length: tokens.length });
    totalLength += tokens.length;
  }

  /** `[{ key, score }]`, best first. `accept(key)` filters before scoring. */
  function query(text, { accept = () => true, limit = 50 } = {}) {
    const terms = [...new Set(tokenize(text))];
    if (!terms.length || !docs.size) return [];
    const n = docs.size;
    const avg = totalLength / n || 1;
    const scores = new Map();
    for (const term of terms) {
      const set = postings.get(term);
      if (!set) continue;
      const idf = Math.log(1 + (n - set.size + 0.5) / (set.size + 0.5));
      for (const key of set) {
        if (!accept(key)) continue;
        const doc = docs.get(key);
        const f = doc.tf.get(term);
        const s = idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * doc.length) / avg)));
        scores.set(key, (scores.get(key) ?? 0) + s);
      }
    }
    return [...scores].map(([key, score]) => ({ key, score })).sort((x, y) => y.score - x.score || (x.key < y.key ? -1 : 1)).slice(0, limit);
  }

  function clear() {
    docs.clear();
    postings.clear();
    totalLength = 0;
  }

  return { put, remove, query, clear, get size() { return docs.size; } };
}
