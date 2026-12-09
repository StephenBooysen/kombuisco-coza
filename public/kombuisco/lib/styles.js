// The stylesheet every Kombuis element adopts (K01). The classes of the reference stylesheet
// (the design's Components artboard, .claude/steering/design/Components.dc.html), reading --kr-* tokens from tokens.css. Inside a shadow root
// these names cannot clash with the page.

export const SHARED_CSS = `
:host { font-family: var(--kr-font-body); color: var(--kr-ink); line-height: 1.45; -webkit-font-smoothing: antialiased; }
:host([hidden]) { display: none !important; }
*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }
a, button, input, select, textarea, summary, [tabindex] { font: inherit; }
a:focus-visible, button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible,
summary:focus-visible, [tabindex]:focus-visible { outline: 2px solid var(--kr-focus); outline-offset: 2px; }
p { margin: 0; }
ul, ol { margin: 0; padding: 0; list-style: none; }

.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap; }
.icon { width: 18px; height: 18px; flex: none; }
.mono { font-family: var(--kr-font-mono); }
.num { font-variant-numeric: tabular-nums; }
.cap { font: var(--kr-type-caption); color: var(--kr-muted); }
.eyebrow { font: var(--kr-type-eyebrow); letter-spacing: var(--kr-track-eyebrow); text-transform: uppercase; color: var(--kr-muted); }
.st { font: var(--kr-type-card); letter-spacing: var(--kr-track-card); margin: 0; }
.st2 { font: var(--kr-type-card-sm); margin: 0; }
.stat { font: var(--kr-type-stat); letter-spacing: var(--kr-track-stat); font-variant-numeric: tabular-nums; }
.dash { border-top: 1px dashed var(--kr-border-strong); }
.lnk { color: var(--kr-link); text-decoration: none; font-weight: 600; }
.lnk:hover { text-decoration: underline; }
.rowlink { color: var(--kr-ink); text-decoration: none; font-weight: 600; }
.rowlink:hover { color: var(--kr-link); text-decoration: underline; }
.ok-i { color: var(--kr-icon-ok); } .bad-i { color: var(--kr-icon-bad); } .warn-i { color: var(--kr-icon-warn); } .mut-i { color: var(--kr-icon-muted); }

.card { background: var(--kr-surface); border: 1px solid var(--kr-border); border-radius: var(--kr-radius-card); }
.tile { background: var(--kr-surface); border: 1px solid var(--kr-border); border-radius: var(--kr-radius-tile); padding: 18px 20px;
  display: flex; flex-direction: column; gap: 6px; }

.pill { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px 0 8px; border-radius: var(--kr-radius-round);
  font: var(--kr-type-caption); white-space: nowrap; border: 1px solid transparent; }
.pill .icon { width: 14px; height: 14px; }
.pill.ok { background: var(--kr-tone-ok-bg); color: var(--kr-tone-ok-fg); }
.pill.warn { background: var(--kr-tone-warn-bg); color: var(--kr-tone-warn-fg); }
.pill.bad { background: var(--kr-tone-bad-bg); color: var(--kr-tone-bad-fg); }
.pill.info { background: var(--kr-tone-info-bg); color: var(--kr-tone-info-fg); }
.pill.neutral { background: var(--kr-tone-neutral-bg); color: var(--kr-tone-neutral-fg); }
.pill.accent { background: var(--kr-tone-accent-bg); color: var(--kr-tone-accent-fg); }
.pill.soft { background: var(--kr-tone-soft-bg); color: var(--kr-tone-soft-fg); }
.pill.line { background: transparent; border-color: var(--kr-tone-line-border); color: var(--kr-tone-line-fg); }

.chip { display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 8px; border-radius: var(--kr-radius-chip);
  background: var(--kr-chip); color: var(--kr-ink-2); font: var(--kr-type-caption); white-space: nowrap; }
.chip .icon { width: 14px; height: 14px; }
.sw { width: 8px; height: 8px; border-radius: 2px; flex: none; }

.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: var(--kr-target-primary); padding: 0 18px;
  border-radius: var(--kr-radius-control); font: 600 14.5px/1 var(--kr-font-body); border: 1px solid var(--kr-border-strong);
  background: var(--kr-surface); color: var(--kr-ink); text-decoration: none; cursor: pointer; white-space: nowrap; }
.btn:hover { background: var(--kr-hover); }
.btn[disabled], .btn[aria-disabled="true"] { opacity: .55; cursor: not-allowed; }
.btn-primary { background: var(--kr-accent); border-color: var(--kr-accent); color: var(--kr-on-accent); }
.btn-primary:hover { background: var(--kr-accent-hover); border-color: var(--kr-accent-hover); }
.btn-primary[disabled]:hover { background: var(--kr-accent); border-color: var(--kr-accent); }
.btn-ghost { border-color: transparent; background: transparent; }
.btn-danger { background: transparent; color: var(--kr-danger); border-color: var(--kr-danger); }
.btn-danger:hover { background: var(--kr-danger-soft); }
.btn-sm { min-height: 36px; padding: 0 12px; font-size: 13.5px; }
.btn-xs { min-height: 28px; padding: 0 10px; font-size: 13px; border-radius: 9px; }
.btn-icon { width: var(--kr-target-primary); padding: 0; }
.btn-sm.btn-icon { width: 36px; }
.btn-block { width: 100%; }

.seg { display: inline-flex; border: 1px solid var(--kr-border-strong); border-radius: var(--kr-radius-control); overflow: hidden; background: var(--kr-surface); }
.seg button { border: 0; background: transparent; min-height: 36px; padding: 0 12px; font: 600 13.5px/1 var(--kr-font-body); color: var(--kr-ink-2);
  display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
.seg button[aria-pressed="true"] { background: var(--kr-ink); color: var(--kr-on-ink); }
.seg button .icon { width: 16px; height: 16px; }

.in { width: 100%; border: 1px solid var(--kr-border-strong); border-radius: var(--kr-radius-control); background: var(--kr-surface);
  color: var(--kr-ink); padding: 10px 12px; font: 400 15px/1.45 var(--kr-font-body); min-height: var(--kr-target-primary); }
textarea.in { resize: vertical; min-height: 96px; }

.meter { height: 8px; border-radius: var(--kr-radius-round); background: var(--kr-meter-track); overflow: hidden; }
.meter > span { display: block; height: 100%; background: var(--kr-meter-fill); border-radius: var(--kr-radius-round); }

.live { width: 8px; height: 8px; border-radius: 50%; background: var(--kr-live); flex: none; animation: kr-pulse 1.8s ease-out infinite; }
@keyframes kr-pulse { 0% { box-shadow: 0 0 0 0 var(--kr-live-ring); } 100% { box-shadow: 0 0 0 8px var(--kr-live-ring-0); } }
.skel { display: block; background: var(--kr-hover); border-radius: 8px; animation: kr-shimmer 1.4s ease-in-out infinite alternate; }
@keyframes kr-shimmer { from { opacity: .55; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .live, .skel { animation: none; } }

.av { border-radius: 50%; flex: none; display: block; }
.hav { border-radius: 50%; flex: none; display: inline-flex; align-items: center; justify-content: center; background: var(--kr-ink-2);
  color: var(--kr-on-ink); font-weight: 700; letter-spacing: .02em; overflow: hidden; }
.hav img { width: 100%; height: 100%; object-fit: cover; display: block; }
.tchip { display: inline-flex; align-items: center; gap: 10px; min-width: 0; }
.tchip .who { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.tchip .line1 { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.tchip .nm { font-weight: 700; font-size: 14.5px; line-height: 1.2; }
.tchip .jt { font-size: 12.5px; color: var(--kr-muted); line-height: 1.2; }
.stack { display: inline-flex; align-items: center; }
.stack > * { border-radius: 50%; box-shadow: 0 0 0 2px var(--kr-surface); display: inline-flex; }
.stack > * + * { margin-left: -8px; }
`;
