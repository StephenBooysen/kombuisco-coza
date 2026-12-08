// The frame's pure helpers (K08): which studio a page is in, which sidebar item is current, the badges, and the words
// from copy.yaml. No DOM, so the tests import them in Node.

const isUnder = (base, pathname) => base === '/' ? pathname === '/' : pathname === base || pathname.startsWith(`${base}/`);

/**
 * The studio group a page belongs to: the group with this app's nav key, else the item whose href is the longest
 * prefix of the path, else the first group that lists any page of this app. Null when the page is on no group (the
 * development pages, a fixture app).
 */
export function groupOf(rail, { app, nav, pathname }) {
  for (const g of rail) if (nav && g.items.some((i) => i.app === app && i.nav === nav)) return g;
  let best = null;
  for (const g of rail) {
    for (const i of g.items) {
      if (isUnder(i.href, pathname) && (!best || i.href.length > best.len)) best = { g, len: i.href.length };
    }
  }
  if (best) return best.g;
  return rail.find((g) => g.items.some((i) => i.app === app)) ?? null;
}

/** The current item of a group: the same app and nav key, else the longest href that the path is under. */
export function currentItem(group, { app, nav, pathname }) {
  if (!group) return null;
  const same = nav ? group.items.find((i) => i.app === app && i.nav === nav) : null;
  if (same) return same;
  let best = null;
  for (const i of group.items) if (isUnder(i.href, pathname) && (!best || i.href.length > best.href.length)) best = i;
  return best;
}

/** An item's badge from its app's status (`status[app].badges[badge]`), as a number (0 when none). */
export const itemBadge = (item, status) => {
  const n = Number(item?.badge ? status?.[item.app]?.badges?.[item.badge] : 0);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** A group's badge on the rail: the sum of its items' badges. */
export const groupBadge = (group, status) => group.items.reduce((sum, i) => sum + itemBadge(i, status), 0);

/**
 * A line from copy.yaml by its dotted key ('frame.search.placeholder'), with {name} filled from `vars`. A key the file
 * lacks gives the key itself, so a missing line shows up rather than vanishing.
 */
export function words(copy, key, vars = {}) {
  let v = copy;
  for (const part of String(key).split('.')) v = v && typeof v === 'object' ? v[part] : undefined;
  if (typeof v !== 'string') return key;
  return v.replace(/\{(\w+)\}/g, (m, name) => (vars[name] === undefined || vars[name] === null ? m : String(vars[name])));
}

/** A copy function bound to one copy document and the brand: t('frame.pages.not_found_text', { path }). */
export const wordsFor = (copy, brand) => (key, vars = {}) => words(copy, key, { brand: brand?.name, ...vars });

/** The sections of a group's items, in order of first use: [{ name, items }] (name null for items with none). */
export function sectionsOf(items) {
  const out = [];
  for (const item of items) {
    const name = item.section ?? null;
    let s = out.find((x) => x.name === name);
    if (!s) { s = { name, items: [] }; out.push(s); }
    s.items.push(item);
  }
  return out;
}

/** The theme to draw: the person's choice, or the device's when they chose "system". */
export const themeOf = (choice, prefersDark) => (choice === 'dark' || choice === 'light' ? choice : prefersDark ? 'dark' : 'light');
