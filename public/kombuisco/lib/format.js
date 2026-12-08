// Small formatting helpers shared by the KombuisCo elements (K01). Pure functions: Node tests import them.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape text for HTML content and double- or single-quoted attributes. Every value from data goes through this. */
export const esc = (v) => (v === null || v === undefined ? '' : String(v).replace(/[&<>"']/g, (c) => ESC[c]));

/** A URL for an href or src: only http(s), mailto, relative and same-page links; anything else becomes '#'. */
export function safeUrl(v) {
  const s = String(v ?? '').trim();
  if (!s) return '#';
  if (/^(https?:|mailto:|\/|\.\/|\.\.\/|#|\?)/i.test(s)) return s;
  if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return '#';
  return s;
}

/** Money as the brief writes it: "$4.18", "$15", "$0.29". */
export function money(n, currency = '$') {
  const v = Number(n);
  if (!Number.isFinite(v)) return `${currency}0`;
  return `${currency}${Number.isInteger(v) ? v : v.toFixed(2)}`;
}

/** "just now", "12m ago", "1h ago", "3d ago". `now` is passed in so pages use business time (host.clock), not Date.now(). */
export function ago(iso, now) {
  const t = Date.parse(iso);
  const n = now === undefined || now === null || now === '' ? Date.now() : (typeof now === 'number' ? now : Date.parse(now));
  if (!Number.isFinite(t) || !Number.isFinite(n)) return '';
  const s = Math.max(0, Math.round((n - t) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

/** "Priya Naidoo" -> "PN"; "Bo" -> "BO". */
export function initials(name) {
  const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** A number clamped to 0..max, for meters. */
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
