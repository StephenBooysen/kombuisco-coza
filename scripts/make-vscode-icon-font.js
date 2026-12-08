// Builds apps/vscode-extension/media/kombuisco-icons.ttf: a TrueType font with one glyph, the one-colour KombuisCo mark, so the
// VS Code status bar can show it (K07.7). VS Code's status bar draws only font glyphs (`$(kombuisco-mark)`, contributed in
// the extension's package.json `icons`), not SVG. No dependency: the mark's shapes (public/kombuisco/brand/
// kombuisco-mark-mono.svg: eleven stadium stakes on a circle, the gap at six o'clock, and a centre disc) are drawn here with
// quadratic curves, and the font tables are written by hand.
//
// Run: node scripts/make-vscode-icon-font.js   (test/kombuisco/vscode-commands.test.js checks the file is current)
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const OUT = path.join(ROOT, 'apps/vscode-extension/media/kombuisco-icons.ttf');
export const CODEPOINT = 0xE001;
const UPM = 1000;
const S = UPM / 48; // the SVG's viewBox is 48 units
const K = 1 / Math.cos(Math.PI / 8);

// ---------- the mark, as contours of { x, y, on } in font units (y up) ----------

/** A circle of radius r at (cx, cy) in SVG units: eight on-curve points with a control point between each. */
function circle(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const b = a + Math.PI / 8;
    pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), on: true });
    pts.push({ x: cx + r * K * Math.cos(b), y: cy + r * K * Math.sin(b), on: false });
  }
  return pts;
}

/** A stadium (a rect with fully rounded ends) of width w and height h centred on the origin, before its transform. */
function stadium(w, h) {
  const r = w / 2;
  const top = -h / 2 + r;
  const bottom = h / 2 - r;
  const pts = [];
  const cap = (cy, from) => {
    for (let i = 0; i < 4; i++) {
      const a = from + (i * Math.PI) / 4;
      pts.push({ x: r * Math.cos(a), y: cy + r * Math.sin(a), on: true });
      pts.push({ x: r * K * Math.cos(a + Math.PI / 8), y: cy + r * K * Math.sin(a + Math.PI / 8), on: false });
    }
  };
  cap(bottom, 0); // right side down round the bottom (SVG y is down)
  cap(top, Math.PI); // left side up round the top
  return pts;
}

/** transform="rotate(deg 24 24) translate(24 7.2)" applied to a point. */
function place(p, deg) {
  const x = p.x + 24;
  const y = p.y + 7.2;
  const a = (deg * Math.PI) / 180;
  const dx = x - 24;
  const dy = y - 24;
  return { x: 24 + dx * Math.cos(a) - dy * Math.sin(a), y: 24 + dx * Math.sin(a) + dy * Math.cos(a), on: p.on };
}

const STAKES = [0, 30, 60, 90, 120, 150, 210, 240, 270, 300, 330];

export function markContours() {
  const svg = [
    ...STAKES.map((deg) => stadium(5.4, deg === 150 || deg === 210 ? 12.5 : 11).map((p) => place(p, deg))),
    circle(24, 24, 7.2),
  ];
  // To font units, y up; outer contours clockwise (TrueType), so reverse any that came out anticlockwise.
  return svg.map((c) => {
    const pts = c.map((p) => ({ x: Math.round(p.x * S), y: Math.round((48 - p.y) * S), on: p.on }));
    let area = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      area += a.x * b.y - b.x * a.y;
    }
    if (area > 0) {
      const [first, ...rest] = pts;
      return [first, ...rest.reverse()];
    }
    return pts;
  });
}

// ---------- the font tables ----------

const u16 = (n) => { const b = Buffer.alloc(2); b.writeUInt16BE(n & 0xffff); return b; };
const i16 = (n) => { const b = Buffer.alloc(2); b.writeInt16BE(n); return b; };
const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; };
const cat = (...parts) => Buffer.concat(parts);
const pad4 = (b) => (b.length % 4 ? cat(b, Buffer.alloc(4 - (b.length % 4))) : b);

function checksum(buf) {
  const b = pad4(buf);
  let sum = 0;
  for (let i = 0; i < b.length; i += 4) sum = (sum + b.readUInt32BE(i)) >>> 0;
  return sum;
}

function glyph(contours) {
  const all = contours.flat();
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const bbox = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const ends = [];
  let n = -1;
  for (const c of contours) { n += c.length; ends.push(n); }
  const flags = [];
  const dx = [];
  const dy = [];
  let px = 0;
  let py = 0;
  for (const p of all) {
    flags.push(p.on ? 1 : 0); // coordinates as int16 deltas: simple, if not the smallest
    dx.push(i16(p.x - px));
    dy.push(i16(p.y - py));
    px = p.x;
    py = p.y;
  }
  const body = cat(i16(contours.length), ...bbox.map(i16), ...ends.map(u16), u16(0), Buffer.from(flags), ...dx, ...dy);
  return { body: pad4(body), bbox, points: all.length, contours: contours.length };
}

function nameTable() {
  const records = [[1, 'KombuisCo Icons'], [2, 'Regular'], [3, 'KombuisCo Icons Regular'], [4, 'KombuisCo Icons'], [5, 'Version 1.0'], [6, 'KombuisCoIcons']];
  const strings = records.map(([, s]) => Buffer.from(s, 'utf16le').swap16());
  let offset = 0;
  const recs = records.map(([id], i) => {
    const r = cat(u16(3), u16(1), u16(0x409), u16(id), u16(strings[i].length), u16(offset));
    offset += strings[i].length;
    return r;
  });
  return cat(u16(0), u16(records.length), u16(6 + 12 * records.length), ...recs, ...strings);
}

function cmapTable() {
  // Format 4 with two segments: the icon, and the required 0xFFFF end.
  const segs = [[CODEPOINT, CODEPOINT, 1 - CODEPOINT], [0xffff, 0xffff, 1]];
  const segX2 = segs.length * 2;
  const search = 2 * 2 ** Math.floor(Math.log2(segs.length));
  const sub = cat(
    u16(4), u16(16 + segs.length * 8), u16(0), u16(segX2), u16(search), u16(Math.log2(search / 2)), u16(segX2 - search),
    ...segs.map((s) => u16(s[1])), u16(0), ...segs.map((s) => u16(s[0])), ...segs.map((s) => u16(s[2])), ...segs.map(() => u16(0)),
  );
  return cat(u16(0), u16(1), u16(3), u16(1), u32(12), sub);
}

export function buildFont() {
  const g = glyph(markContours());
  const notdef = Buffer.alloc(0);
  const glyf = cat(notdef, g.body);
  const loca = cat(u32(0), u32(notdef.length), u32(glyf.length)); // long offsets
  const advance = UPM;
  const [xMin, yMin, xMax, yMax] = g.bbox;
  const head = cat(
    u32(0x00010000), u32(0x00010000), u32(0), u32(0x5f0f3cf5), u16(0b1011), u16(UPM),
    u32(0), u32(0), u32(0), u32(0), // created, modified
    i16(xMin), i16(yMin), i16(xMax), i16(yMax), u16(0), u16(8), i16(2), i16(1), i16(0),
  );
  // version, ascender, descender, lineGap, advanceWidthMax, minLeftSideBearing, minRightSideBearing, xMaxExtent,
  // caretSlopeRise, caretSlopeRun, caretOffset, four reserved, metricDataFormat, numberOfHMetrics: 36 bytes.
  const hhea = cat(u32(0x00010000), i16(UPM), i16(0), i16(0), u16(advance), i16(0), i16(advance - xMax), i16(xMax), i16(1), i16(0), i16(0),
    i16(0), i16(0), i16(0), i16(0), i16(0), u16(2));
  const hmtx = cat(u16(advance), i16(0), u16(advance), i16(xMin));
  // version 1.0: numGlyphs, maxPoints, maxContours, maxCompositePoints, maxCompositeContours, maxZones,
  // maxTwilightPoints, maxStorage, maxFunctionDefs, maxInstructionDefs, maxStackElements, maxSizeOfInstructions,
  // maxComponentElements, maxComponentDepth: 32 bytes.
  const maxp = cat(u32(0x00010000), u16(2), u16(g.points), u16(g.contours), u16(0), u16(0), u16(2), ...Array.from({ length: 8 }, () => u16(0)));
  const os2 = cat(
    u16(4), i16(advance), u16(400), u16(5), u16(0), i16(650), i16(700), i16(0), i16(140), i16(650), i16(700), i16(0), i16(480), i16(50), i16(250), i16(0),
    Buffer.alloc(10), u32(0), u32(0), u32(0), u32(0), Buffer.from('KRAL'), u16(0x40), u16(CODEPOINT), u16(CODEPOINT),
    i16(UPM), i16(0), i16(0), u16(UPM), u16(0), u32(1), u32(0), i16(0), i16(0), u16(0), u16(0), u16(0),
  );
  const post = cat(u32(0x00030000), u32(0), i16(-100), i16(50), u32(1), u32(0), u32(0), u32(0), u32(0));
  const tables = { 'OS/2': os2, cmap: cmapTable(), glyf, head, hhea, hmtx, loca, maxp, name: nameTable(), post };
  const tags = Object.keys(tables).sort();
  const count = tags.length;
  const search = 16 * 2 ** Math.floor(Math.log2(count));
  let offset = 12 + 16 * count;
  const dir = [];
  const data = [];
  for (const tag of tags) {
    const t = tables[tag];
    dir.push(cat(Buffer.from(tag.padEnd(4)), u32(checksum(t)), u32(offset), u32(t.length)));
    data.push(pad4(t));
    offset += pad4(t).length;
  }
  const font = cat(u32(0x00010000), u16(count), u16(search), u16(Math.log2(search / 16)), u16(count * 16 - search), ...dir, ...data);
  // head.checkSumAdjustment: 0xB1B0AFBA minus the whole font's checksum.
  const headAt = 12 + 16 * count + data.slice(0, tags.indexOf('head')).reduce((n, b) => n + b.length, 0);
  font.writeUInt32BE((0xb1b0afba - checksum(font)) >>> 0, headAt + 8);
  return font;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await fs.writeFile(OUT, buildFont());
  console.log(`Wrote ${path.relative(ROOT, OUT)} (U+${CODEPOINT.toString(16).toUpperCase()}).`);
}
