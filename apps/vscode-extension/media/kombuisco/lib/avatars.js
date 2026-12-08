// Avatars (K01, brief §8): teammates are illustrated, people are initials or a photo. Never mix the two styles.
import { esc, initials, safeUrl } from './format.js';

export const GROUNDS = ['peach', 'mint', 'lilac', 'butter', 'sky', 'sage', 'rose', 'sand'];

// Hair shapes from the reference screens (64 viewBox), drawn in the ground's -deep colour.
export const HAIR = {
  crop: 'M17 29 C17 20 24 15 32 15 C40 15 47 20 47 29 C43 24 38 22 32 22 C26 22 21 24 17 29 Z',
  sweep: 'M17 29 C16 19 24 13 34 13 C42 13 47 18 47 27 C44 22 40 21 36 21 C30 21 24 24 17 29 Z',
  bun: 'M18 28 C18 20 24 16 32 16 C40 16 46 20 46 28 C42 24 37 22 32 22 C27 22 22 24 18 28 Z M27 13 A5 5 0 1 0 37 13 A5 5 0 1 0 27 13 Z',
  antenna: 'M17 29 C17 20 24 15 32 15 C40 15 47 20 47 29 C43 24 38 22 32 22 C26 22 21 24 17 29 Z M31 15 L31 7 M31 7 A2.5 2.5 0 1 0 31.01 7',
  long: 'M16 36 C14 22 22 14 32 14 C42 14 50 22 48 36 L45 36 C45 27 40 22 32 22 C24 22 19 27 19 36 Z',
};

/**
 * A teammate's illustrated avatar as SVG. Labelled "<name>, teammate" unless `decorative`, when the name is beside it.
 * @param {{ name: string, ground?: string, hair?: string, size?: number, decorative?: boolean }} t
 */
export function teammateAvatar({ name, ground = 'mint', hair = 'crop', size = 36, decorative = false }) {
  const g = GROUNDS.includes(ground) ? ground : 'mint';
  const h = HAIR[hair] ? hair : 'crop';
  const a11y = decorative ? 'aria-hidden="true"' : `role="img" aria-label="${esc(name)}, teammate"`;
  const deep = `var(--kr-av-${g}-deep)`;
  return `<svg class="av" part="avatar" width="${size}" height="${size}" viewBox="0 0 64 64" ${a11y} focusable="false">`
    + `<circle cx="32" cy="32" r="32" style="fill:var(--kr-av-${g})"/>`
    + `<path d="M10 64 C12 51 21 46 32 46 C43 46 52 51 54 64 Z" style="fill:${deep}"/>`
    + `<circle cx="32" cy="31" r="15" style="fill:var(--kr-av-face)"/>`
    + `<path d="${HAIR[h]}" style="fill:${deep};stroke:${deep}" stroke-width="1.5"/>`
    + '<circle cx="27" cy="32" r="1.8" fill="#241C1A"/><circle cx="37" cy="32" r="1.8" fill="#241C1A"/>'
    + '<path d="M27.5 37.5 Q32 41 36.5 37.5" stroke="#241C1A" stroke-width="1.8" fill="none" stroke-linecap="round"/>'
    + '</svg>';
}

/**
 * A person's avatar: a photo if given, otherwise initials on ink. Labelled with the name unless `decorative`.
 * @param {{ name: string, photo?: string, size?: number, decorative?: boolean }} p
 */
export function humanAvatar({ name, photo, size = 36, decorative = false }) {
  const a11y = decorative ? 'aria-hidden="true"' : `role="img" aria-label="${esc(name)}"`;
  const font = Math.max(9, Math.round(size * 0.36));
  const inner = photo ? `<img src="${esc(safeUrl(photo))}" alt="">` : esc(initials(name));
  return `<span class="hav" part="avatar" style="width:${size}px;height:${size}px;font-size:${font}px" ${a11y}>${inner}</span>`;
}

/** Either kind, from `{ kind: 'teammate' | 'person', ... }`. */
export const avatarFor = (who, size, decorative) => (who?.kind === 'teammate'
  ? teammateAvatar({ ...who, size, decorative })
  : humanAvatar({ ...who, size, decorative }));
