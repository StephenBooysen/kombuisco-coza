// A person's frame settings in this browser (K08): theme (light, dark, or the device's), density (comfortable or
// compact) and the portfolio they chose in the switcher. Kept per person, so two people sharing a browser keep theirs.
const KEY = (personId) => `kombuis.prefs.${personId ?? 'anyone'}`;
export const THEMES = ['light', 'dark', 'system'];
export const DENSITIES = ['comfortable', 'compact'];
const DEFAULTS = { theme: 'light', density: 'comfortable', portfolio: null };

export function readPrefs(personId, storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage?.getItem(KEY(personId)) ?? 'null') ?? {};
    return {
      theme: THEMES.includes(saved.theme) ? saved.theme : DEFAULTS.theme,
      density: DENSITIES.includes(saved.density) ? saved.density : DEFAULTS.density,
      portfolio: typeof saved.portfolio === 'string' && saved.portfolio ? saved.portfolio : null,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function writePrefs(personId, prefs, storage = globalThis.localStorage) {
  try {
    storage?.setItem(KEY(personId), JSON.stringify(prefs));
  } catch { /* private mode or full: the choice lasts for this page only */ }
}
