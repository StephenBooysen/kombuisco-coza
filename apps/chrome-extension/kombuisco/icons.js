// The Kombuis icon set: the stroke icons of the reference screens (24 viewBox, 1.8 stroke, round caps, currentColor).
// Extracted once from the design artboards (.claude/steering/design/*.dc.html, K01, R3.4); add new icons by hand in the same style.
// Plain strings, so Node tests can import this file.

export const ICONS = Object.freeze({
  'activity': "<path d=\"M3 12h4l3-8 4 16 3-8h4\"></path>",
  'advice': "<path d=\"M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6\"></path>",
  'arrow-right': "<path d=\"M5 12h14\"></path><path d=\"M13 6l6 6-6 6\"></path>",
  'bell': "<path d=\"M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z\"></path><path d=\"M10 20.5a2 2 0 0 0 4 0\"></path>",
  'blocked': "<circle cx=\"12\" cy=\"12\" r=\"9\"></circle><path d=\"M5.6 5.6l12.8 12.8\"></path>",
  'board': "<rect x=\"3\" y=\"4\" width=\"5\" height=\"16\" rx=\"1.5\"></rect><rect x=\"10\" y=\"4\" width=\"5\" height=\"11\" rx=\"1.5\"></rect><rect x=\"17\" y=\"4\" width=\"4\" height=\"7\" rx=\"1.5\"></rect>",
  'bookmark': "<path d=\"M6 3h12v18l-6-4-6 4z\"></path>",
  'bug': "<rect x=\"7\" y=\"8\" width=\"10\" height=\"12\" rx=\"5\"></rect><path d=\"M12 8V5M9 5l1.5 2M15 5l-1.5 2M3 12h4M17 12h4M4 18l3-2M20 18l-3-2M4 7l3 2M20 7l-3 2\"></path>",
  'build': "<path d=\"M8 8l-5 4 5 4\"></path><path d=\"M16 8l5 4-5 4\"></path><path d=\"M13.5 5l-3 14\"></path>",
  'calendar': "<rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"></rect><path d=\"M3 10h18M8 3v4M16 3v4\"></path>",
  'check': "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>",
  'check-circle': "<circle cx=\"12\" cy=\"12\" r=\"9\"></circle><path d=\"M8 12.5l2.8 2.8L16.5 9.5\"></path>",
  'chevron-down': "<path d=\"M6 9l6 6 6-6\"></path>",
  'chevron-right': "<path d=\"M9 6l6 6-6 6\"></path>",
  'chip': "<rect x=\"6\" y=\"6\" width=\"12\" height=\"12\" rx=\"2\"></rect><path d=\"M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4\"></path>",
  'clock': "<circle cx=\"12\" cy=\"12\" r=\"8.5\"></circle><path d=\"M12 7.5V12l3 2\"></path>",
  'commons': "<path d=\"M4 5h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z\"></path><path d=\"M17 9h3a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-1v3l-4-3h-3\"></path>",
  'console': "<circle cx=\"12\" cy=\"12\" r=\"3\"></circle><path d=\"M12 2.5v3M12 18.5v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1\"></path>",
  'copy': "<rect x=\"8\" y=\"8\" width=\"12\" height=\"12\" rx=\"2\"></rect><path d=\"M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2\"></path>",
  'decision': "<path d=\"M12 3v18\"></path><path d=\"M5 7h11l3 3-3 3H5z\"></path>",
  'design': "<path d=\"M12 3l9 5-9 5-9-5z\"></path><path d=\"M3 13l9 5 9-5\"></path>",
  'desktop': "<rect x=\"2\" y=\"4\" width=\"20\" height=\"13\" rx=\"2\"></rect><path d=\"M8 21h8M12 17v4\"></path>",
  'document': "<path d=\"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z\"></path><path d=\"M14 3v5h5\"></path><path d=\"M9 13h6M9 17h4\"></path>",
  'download': "<path d=\"M12 4v11\"></path><path d=\"M7 10l5 5 5-5\"></path><path d=\"M5 20h14\"></path>",
  'edit': "<path d=\"M4 20h4L19 9l-4-4L4 16z\"></path><path d=\"M13.5 6.5l4 4\"></path>",
  'epic': "<path d=\"M13 3L5 14h6l-1 7 8-11h-6z\"></path>",
  'external': "<path d=\"M14 4h6v6\"></path><path d=\"M20 4l-9 9\"></path><path d=\"M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5\"></path>",
  'eye': "<path d=\"M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z\"></path><circle cx=\"12\" cy=\"12\" r=\"3\"></circle>",
  'file': "<path d=\"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z\"></path><path d=\"M14 3v5h5\"></path>",
  'filter': "<path d=\"M3 5h18l-7 8v6l-4-2v-4z\"></path>",
  'flag': "<path d=\"M5 21V4\"></path><path d=\"M5 4h12l-2.5 4L17 12H5\"></path>",
  'flame': "<path d=\"M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-7 1.5 1 2 2 2 3 0-2 0-4 1-6z\"></path>",
  'flask': "<path d=\"M9 3h6\"></path><path d=\"M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3\"></path><path d=\"M7.5 15h9\"></path>",
  'gate': "<path d=\"M4 21V8l8-5 8 5v13\"></path><path d=\"M9 21v-7h6v7\"></path>",
  'globe': "<circle cx=\"12\" cy=\"12\" r=\"9\"></circle><path d=\"M3 12h18\"></path><path d=\"M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18\"></path>",
  'hand': "<path d=\"M8 13V6a1.5 1.5 0 0 1 3 0v5\"></path><path d=\"M11 10V4.5a1.5 1.5 0 0 1 3 0V10\"></path><path d=\"M14 10V6a1.5 1.5 0 0 1 3 0v7c0 4-2.5 7-6 7-2.5 0-4-1.3-5.5-3.5L4 14a1.5 1.5 0 0 1 2.5-1.6L8 14\"></path>",
  'handover': "<path d=\"M4 12h12\"></path><path d=\"M12 6l6 6-6 6\"></path><path d=\"M20 5v14\"></path>",
  'home': "<path d=\"M4 11l8-7 8 7\"></path><path d=\"M6 9.5V20h12V9.5\"></path><path d=\"M10 20v-5h4v5\"></path>",
  'hourglass': "<path d=\"M7 3h10M7 21h10\"></path><path d=\"M8 3c0 5 8 5 8 9s-8 4-8 9\"></path><path d=\"M16 3c0 5-8 5-8 9s8 4 8 9\"></path>",
  'image': "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"></rect><circle cx=\"9\" cy=\"10\" r=\"2\"></circle><path d=\"M21 16l-5-5-9 9\"></path>",
  'in-progress': "<path d=\"M12 3a9 9 0 1 0 9 9\"></path>",
  'inbox': "<path d=\"M3 13l3-8h12l3 8v6H3z\"></path><path d=\"M3 13h5l1 3h6l1-3h5\"></path>",
  'link': "<path d=\"M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1\"></path><path d=\"M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1\"></path>",
  'list': "<path d=\"M9 6h12M9 12h12M9 18h12\"></path><circle cx=\"4.5\" cy=\"6\" r=\"1\"></circle><circle cx=\"4.5\" cy=\"12\" r=\"1\"></circle><circle cx=\"4.5\" cy=\"18\" r=\"1\"></circle>",
  'lock': "<rect x=\"5\" y=\"11\" width=\"14\" height=\"10\" rx=\"2\"></rect><path d=\"M8 11V8a4 4 0 0 1 8 0v3\"></path>",
  'mail': "<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"></rect><path d=\"M3 7l9 6 9-6\"></path>",
  'merge': "<circle cx=\"6\" cy=\"5\" r=\"2\"></circle><circle cx=\"6\" cy=\"19\" r=\"2\"></circle><circle cx=\"18\" cy=\"19\" r=\"2\"></circle><path d=\"M6 7v10\"></path><path d=\"M18 17V9a3 3 0 0 0-3-3h-4\"></path><path d=\"M13 3.5L10.5 6 13 8.5\"></path>",
  'more': "<circle cx=\"5\" cy=\"12\" r=\"1\"></circle><circle cx=\"12\" cy=\"12\" r=\"1\"></circle><circle cx=\"19\" cy=\"12\" r=\"1\"></circle>",
  'ops': "<rect x=\"3\" y=\"4\" width=\"18\" height=\"7\" rx=\"2\"></rect><rect x=\"3\" y=\"13\" width=\"18\" height=\"7\" rx=\"2\"></rect><path d=\"M7 7.5h.01M7 16.5h.01\"></path>",
  'pause': "<path d=\"M8 5v14M16 5v14\"></path>",
  'person-add': "<circle cx=\"9\" cy=\"8\" r=\"3.5\"></circle><path d=\"M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5\"></path><path d=\"M19 8v6M16 11h6\"></path>",
  'phone': "<rect x=\"7\" y=\"2\" width=\"10\" height=\"20\" rx=\"2\"></rect><path d=\"M11 18h2\"></path>",
  'pin': "<path d=\"M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z\"></path><circle cx=\"12\" cy=\"11\" r=\"2\"></circle>",
  'play': "<path d=\"M7 4l13 8-13 8z\"></path>",
  'plus': "<path d=\"M12 5v14M5 12h14\"></path>",
  'product': "<path d=\"M9 18h6\"></path><path d=\"M10 21h4\"></path><path d=\"M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z\"></path>",
  'production': "<path d=\"M5 15c-1.5 1-2 4-2 6 2 0 5-.5 6-2\"></path><path d=\"M9 15l-3-3c1.5-5 6-9 13-9 0 7-4 11.5-9 13z\"></path><circle cx=\"14.5\" cy=\"9.5\" r=\"1.5\"></circle>",
  'question': "<circle cx=\"12\" cy=\"12\" r=\"9\"></circle><path d=\"M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7v.5\"></path><path d=\"M12 17.5v.01\"></path>",
  'retry': "<path d=\"M4 12a8 8 0 1 0 2.3-5.6\"></path><path d=\"M4 4v4.5h4.5\"></path>",
  'search': "<circle cx=\"11\" cy=\"11\" r=\"7\"></circle><path d=\"M20 20l-4-4\"></path>",
  'security': "<path d=\"M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z\"></path>",
  'send': "<path d=\"M4 12l16-8-6 16-3-7z\"></path><path d=\"M11 13l9-9\"></path>",
  'send-back': "<path d=\"M9 14L4 9l5-5\"></path><path d=\"M4 9h10a6 6 0 0 1 0 12h-3\"></path>",
  'star': "<path d=\"M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z\"></path>",
  'stop': "<rect x=\"6\" y=\"6\" width=\"12\" height=\"12\" rx=\"2\"></rect>",
  'sync': "<path d=\"M20 11a8 8 0 0 0-14.3-4.6L4 8\"></path><path d=\"M4 4v4h4\"></path><path d=\"M4 13a8 8 0 0 0 14.3 4.6L20 16\"></path><path d=\"M20 20v-4h-4\"></path>",
  'tablet': "<rect x=\"4\" y=\"2\" width=\"16\" height=\"20\" rx=\"2\"></rect><path d=\"M11 18h2\"></path>",
  'tag': "<path d=\"M3 12V4h8l10 10-8 8z\"></path><circle cx=\"7.5\" cy=\"8.5\" r=\"1.5\"></circle>",
  'teammates': "<circle cx=\"9\" cy=\"8\" r=\"3.5\"></circle><path d=\"M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5\"></path><circle cx=\"17\" cy=\"9\" r=\"2.5\"></circle><path d=\"M17 14.5c2.3 0 4 1.5 4.6 4\"></path>",
  'thumbs-up': "<path d=\"M7 11v9H4v-9z\"></path><path d=\"M7 11l4-8a2 2 0 0 1 2 2v4h6a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.8 20H7\"></path>",
  'timeline': "<path d=\"M3 6h8M7 12h10M5 18h12\"></path>",
  'warning': "<path d=\"M12 3.5l9.5 16.5h-19z\"></path><path d=\"M12 10v4.5\"></path><path d=\"M12 17.5v.01\"></path>",
  'x': "<path d=\"M7 7l10 10M17 7L7 17\"></path>",
  'x-circle': "<circle cx=\"12\" cy=\"12\" r=\"9\"></circle><path d=\"M9 9l6 6M15 9l-6 6\"></path>",
});

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ESC[c]);

/**
 * One icon as an SVG string. Decorative (aria-hidden) unless `label` is given, which makes it an image with that name.
 * @param {string} name   a key of ICONS
 * @param {{ size?: number, label?: string }} [o]
 */
export function icon(name, { size = 18, label } = {}) {
  const body = ICONS[name];
  if (!body) throw new Error(`No Kombuis icon called "${name}".`);
  const a11y = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"';
  return `<svg class="icon" part="icon" viewBox="0 0 24 24" width="${size}" height="${size}" style="width:${size}px;height:${size}px" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false" ${a11y}>${body}</svg>`;
}
