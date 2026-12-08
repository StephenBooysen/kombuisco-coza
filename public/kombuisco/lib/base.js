// The base class for every KombuisCo element (K01, ADR-002). Shadow DOM with the shared stylesheet and the element's own
// stylesheet adopted once per document; tokens (--kr-*) inherit through the shadow boundary. An element renders its
// shadow tree from `static render(model)`, a pure function of strings, so Node tests can call it without a DOM.
//
// Data: attributes for simple values; `.data = {...}` (or a child <script type="application/json">) for structured
// values. Elements never fetch or write: actions are announced as `kr-*` CustomEvents (bubbling, composed).
import { SHARED_CSS } from './styles.js';

const Base = globalThis.HTMLElement ?? class {};
const sheets = new Map();

function sheetFor(css) {
  let sheet = sheets.get(css);
  if (!sheet) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    sheets.set(css, sheet);
  }
  return sheet;
}

export class KrElement extends Base {
  /** Attributes that re-render the element when they change. */
  static attrs = [];
  /** The element's own CSS, adopted after the shared stylesheet. */
  static css = '';
  static get observedAttributes() { return this.attrs; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const own = this.constructor.css;
    root.adoptedStyleSheets = own ? [sheetFor(SHARED_CSS), sheetFor(own)] : [sheetFor(SHARED_CSS)];
    root.addEventListener('click', (e) => {
      const el = e.target.closest?.('[data-action]');
      if (el && !el.disabled && el.getAttribute('aria-disabled') !== 'true') this.onAction?.(el.dataset.action, el, e);
    });
    root.addEventListener('input', (e) => this.onInput?.(e));
    root.addEventListener('change', (e) => this.onChange?.(e));
    root.addEventListener('submit', (e) => this.onSubmit?.(e));
    root.addEventListener('keydown', (e) => this.onKeydown?.(e));
    // A page may set .data before the element is defined: move that own property behind the accessor.
    if (Object.prototype.hasOwnProperty.call(this, 'data')) {
      const v = this.data;
      delete this.data;
      this._data = v;
    }
  }

  connectedCallback() { this.update(); }

  attributeChangedCallback(_name, before, after) { if (this.isConnected && before !== after) this.update(); }

  get data() {
    if (this._data === undefined) {
      const script = this.querySelector(':scope > script[type="application/json"]');
      try { this._data = script ? JSON.parse(script.textContent) : null; } catch { this._data = null; }
    }
    return this._data;
  }

  set data(v) {
    this._data = v;
    if (this.isConnected) this.update();
  }

  attr(name, fallback = '') { return this.getAttribute(name) ?? fallback; }

  flag(name) { return this.hasAttribute(name) && this.getAttribute(name) !== 'false'; }

  num(name, fallback = 0) {
    const raw = this.getAttribute(name);
    const n = raw === null || raw === '' ? NaN : Number(raw);
    return Number.isFinite(n) ? n : fallback;
  }

  /** The model handed to render(). Elements override this. */
  model() { return {}; }

  update() {
    // Keep keyboard focus on the same control across a re-render (controls that matter carry data-key).
    const key = this.shadowRoot.activeElement?.dataset?.key;
    this.shadowRoot.innerHTML = this.constructor.render(this.model());
    if (key) this.shadowRoot.querySelector(`[data-key="${key.replace(/["\\]/g, '')}"]`)?.focus();
    this.afterRender?.();
  }

  emit(type, detail = {}) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }
}

/** Register an element once; a second import of the same module is a no-op. Does nothing in Node. */
export function define(tag, cls) {
  if (globalThis.customElements && !globalThis.customElements.get(tag)) globalThis.customElements.define(tag, cls);
}
