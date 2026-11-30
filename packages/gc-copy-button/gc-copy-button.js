/**
 * <gc-copy-button> — an accessible, dependency-free "copy to clipboard"
 * button built as a native Custom Element. By default it copies its own text
 * and looks like a dotted-underlined word followed by a small copy icon.
 * It can also copy formatted HTML or an image (PNG).
 *
 * Usage:
 *   <script type="module" src="./gc-copy-button.js"></script>
 *   <gc-copy-button>ABC-123-XYZ</gc-copy-button>
 *   <gc-copy-button value="https://example.com/invite/42">Copy the link</gc-copy-button>
 *   <gc-copy-button for="snippet" aria-label="Copy the code"></gc-copy-button>
 *   <gc-copy-button masked>sk_live_51HxQ2e</gc-copy-button>
 *   <gc-copy-button format="image" for="chart" aria-label="Copy the chart"></gc-copy-button>
 *
 * See README.md for the full documentation.
 */

import { upgradeProperties, setState } from '../gc-base/attributes.js';
import { createMessages } from '../gc-base/messages.js';

const STYLES = /* css */ `
:host {
  /* ---- Public API (can be overridden from the page) ----
     --copy-underline              text decoration of the text (shorthand)
     --copy-underline-hover        text decoration on hover and focus
     --copy-underline-offset       distance between the text and its underline
     --copy-icon-size              size of the icon
     --copy-icon-gap               space between the text and the icon
     --copy-icon-color             colour of the icon at rest
     --copy-hover-color            text and icon colour on hover
     --copy-success-color          icon colour after a successful copy
     --copy-error-color            icon colour after a failed copy
     --copy-flash-color            colour of the ring that pulses after a copy
     --copy-focus-color            focus ring colour
     --copy-tooltip-background     tooltip background
     --copy-tooltip-color          tooltip text colour
     --copy-duration               animation duration                       */

  /* Defaults, adapted to light/dark through color-scheme. */
  --_def-success: #1a7f37;
  --_def-error: #c62828;
  --_def-focus: #0b57d0;
  --_def-tip-bg: #1b1d22;
  --_def-tip-fg: #ffffff;

  --_dur: var(--copy-duration, 150ms);
  --_icon: var(--copy-icon-size, 0.9em);
  --_flash: var(--copy-flash-color, color-mix(in srgb, var(--copy-success-color, var(--_def-success)) 45%, transparent));

  display: inline;
  position: relative;
  cursor: pointer;
  border-radius: 0.2em;
  text-decoration: var(--copy-underline, underline dotted 1px color-mix(in srgb, currentColor 65%, transparent));
  text-underline-offset: var(--copy-underline-offset, 0.2em);
  -webkit-tap-highlight-color: transparent;
  outline: none;
}

@supports (color: light-dark(#000, #fff)) {
  :host {
    --_def-success: light-dark(#1a7f37, #3fb950);
    --_def-error: light-dark(#c62828, #ff8a80);
    --_def-focus: light-dark(#0b57d0, #a8c7fa);
    --_def-tip-bg: light-dark(#1b1d22, #e6e8ec);
    --_def-tip-fg: light-dark(#ffffff, #16181d);
  }
}
@supports not (color: light-dark(#000, #fff)) {
  @media (prefers-color-scheme: dark) {
    :host {
      --_def-success: #3fb950;
      --_def-error: #ff8a80;
      --_def-focus: #a8c7fa;
      --_def-tip-bg: #e6e8ec;
      --_def-tip-fg: #16181d;
    }
  }
}

:host([hidden]) { display: none; }

@media (hover: hover) {
  :host(:not([disabled]):hover) {
    color: var(--copy-hover-color, inherit);
    text-decoration: var(--copy-underline-hover, underline solid 1px);
  }
}
:host(:focus-visible) {
  text-decoration: var(--copy-underline-hover, underline solid 1px);
  outline: 2px solid var(--copy-focus-color, var(--_def-focus));
  outline-offset: 2px;
}
:host(:not([disabled]):active) { opacity: 0.75; }
:host([disabled]) { cursor: not-allowed; opacity: 0.45; }

/* No text: the icon alone, with a 24 × 24 px target (WCAG 2.5.8). */
:host(:state(icon-only)) {
  display: inline-block;
  min-width: 24px;
  min-height: 24px;
  text-align: center;
  line-height: 24px;
  vertical-align: middle;
}

/* masked: the text is replaced by its first characters and bullets. */
.masked { display: none; letter-spacing: 0.05em; }
:host([masked]) .masked { display: inline; }
:host([masked]) .text { display: none; }
:host([masked]) { user-select: none; -webkit-user-select: none; }

/* ---- Icon ------------------------------------------------------------------ */
/* inline-block: the underline of the text does not run under the icon. */
.icon {
  position: relative;
  display: inline-block;
  width: var(--_icon);
  height: var(--_icon);
  margin-inline-start: var(--copy-icon-gap, 0.3em);
  vertical-align: -0.125em;
  color: var(--copy-icon-color, inherit);
  opacity: 0.75;
  transition: opacity var(--_dur) ease, color var(--_dur) ease;
}
.icon.start { margin-inline: 0 var(--copy-icon-gap, 0.3em); }
:host(:state(icon-only)) .icon { margin: 0; vertical-align: middle; }
@media (hover: hover) {
  :host(:not([disabled]):hover) .icon { opacity: 1; }
  :host(:not([disabled]):not(:state(copied)):not(:state(error)):hover) .icon { color: var(--copy-hover-color, var(--copy-icon-color, inherit)); }
}
:host(:focus-visible) .icon { opacity: 1; }
:host([icon="none" i]) .glyphs { display: none; }
:host([icon="none" i]) .icon { width: 0; margin: 0; }

.glyphs, .glyphs ::slotted(*), .glyphs svg {
  display: block;
  width: 100%;
  height: 100%;
}
.glyph { position: absolute; inset: 0; }
.glyph.success, .glyph.error { opacity: 0; transform: scale(0.6); }
.glyph { transition: opacity var(--_dur) ease, transform var(--_dur) cubic-bezier(0.3, 1.5, 0.6, 1); }
:host(:state(copied)) .glyph.idle, :host(:state(error)) .glyph.idle { opacity: 0; transform: scale(0.6); }
:host(:state(copied)) .glyph.success, :host(:state(error)) .glyph.error { opacity: 1; transform: none; }
:host(:state(copied)) .icon { opacity: 1; color: var(--copy-success-color, var(--_def-success)); }
:host(:state(error)) .icon { opacity: 1; color: var(--copy-error-color, var(--_def-error)); }

/* ---- Tooltip: "Copy" on hover / focus, then "Copied!" ------------------------
   Shown by the script. Where the Popover API exists, the tooltip is a popover:
   it sits in the top layer (never clipped by an overflow: hidden container,
   above modal dialogs), is placed by the script and flips below the element
   when there is no room above. Elsewhere it is positioned above the icon. */
.tooltip {
  box-sizing: border-box;
  padding: 0.3em 0.6em;
  border: 0;
  border-radius: 0.35rem;
  background: var(--copy-tooltip-background, var(--_def-tip-bg));
  color: var(--copy-tooltip-color, var(--_def-tip-fg));
  font-family: system-ui, sans-serif;
  font-size: max(0.75em, 12px);
  font-weight: 500;
  font-style: normal;
  line-height: 1.3;
  letter-spacing: normal;
  text-decoration: none;
  text-transform: none;
  white-space: nowrap;
  pointer-events: none;
  overflow: visible;
}
.tooltip::after {
  content: "";
  position: absolute;
  top: 100%;
  left: var(--_arrow-x, 50%);
  translate: -50% 0;
  border: 0.3rem solid transparent;
  border-top-color: var(--copy-tooltip-background, var(--_def-tip-bg));
}
.tooltip.below::after {
  top: auto;
  bottom: 100%;
  border-top-color: transparent;
  border-bottom-color: var(--copy-tooltip-background, var(--_def-tip-bg));
}
:host(:state(error)) .tooltip { background: var(--copy-error-color, var(--_def-error)); }
:host(:state(error)) .tooltip::after { border-top-color: var(--copy-error-color, var(--_def-error)); }
:host(:state(error)) .tooltip.below::after { border-top-color: transparent; border-bottom-color: var(--copy-error-color, var(--_def-error)); }

/* Popover: in the top layer, at the coordinates computed by the script. */
.tooltip[popover] {
  position: fixed;
  inset: auto;
  top: var(--_y, 0px);
  left: var(--_x, 0px);
  margin: 0;
}
.tooltip[popover]:popover-open {
  transition: opacity var(--_dur) ease, translate var(--_dur) ease;
}
@starting-style {
  .tooltip[popover]:popover-open { opacity: 0; translate: 0 0.25rem; }
  .tooltip.below[popover]:popover-open { translate: 0 -0.25rem; }
}

/* Without the Popover API: above the icon, inside the element. */
.tooltip:not([popover]) {
  position: absolute;
  bottom: calc(100% + 0.5rem);
  left: 50%;
  z-index: 10;
  translate: -50% 0;
  opacity: 0;
  visibility: hidden;
}
.tooltip:not([popover]).open { opacity: 1; visibility: visible; }
/* With a text and no icon, the tooltip is centred on the whole element. */
:host([icon="none" i]) .icon { position: static; }

/* Visually hidden live region: announces "Copied" to screen readers. */
.status {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
textarea {
  position: fixed;
  top: 0;
  left: 0;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  .icon, .glyph, .tooltip, .tooltip[popover]:popover-open { transition: none !important; }
  .glyph.success, .glyph.error, :host(:state(copied)) .glyph.idle, :host(:state(error)) .glyph.idle { transform: none; }
}

@media (forced-colors: active) {
  :host { text-decoration-color: currentColor; }
  :host(:focus-visible) { outline-color: CanvasText; }
  .icon { opacity: 1; }
  :host(:state(copied)) .icon, :host(:state(error)) .icon { color: Highlight; }
  .tooltip, :host(:state(error)) .tooltip { forced-color-adjust: none; background: Canvas; color: CanvasText; border: 1px solid CanvasText; }
  .tooltip::after, :host(:state(error)) .tooltip::after { border-top-color: CanvasText; }
  .tooltip.below::after, :host(:state(error)) .tooltip.below::after { border-top-color: transparent; border-bottom-color: CanvasText; }
  :host([disabled]) { opacity: 1; color: GrayText; }
}
`;

// Two overlapping sheets of paper, the usual "copy" pictogram.
const COPY_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
  + '<rect x="8.5" y="8.5" width="12.5" height="12.5" rx="2.25"/>'
  + '<path d="M15.5 5.25V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8.5a2 2 0 0 0 2 2h.25"/></svg>';
const SUCCESS_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
  + '<path d="M4.5 12.5l5 5 10-11"/></svg>';
const ERROR_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true" focusable="false">'
  + '<path d="M6 6l12 12M18 6L6 18"/></svg>';

let sheet;
function getSheet() {
  if (!sheet) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(STYLES);
  }
  return sheet;
}

const messages = createMessages({
  en: { copy: 'Copy', copied: 'Copied!', failed: 'Copy failed', masked: 'hidden value', image: 'image', svg: 'SVG code' },
  fr: { copy: 'Copier', copied: 'Copié !', failed: 'Échec de la copie', masked: 'la valeur masquée', image: 'l’image', svg: 'le code SVG' },
});

const DEFAULT_FEEDBACK_DURATION = 2000;
const HOVER_DELAY = 400;
const MASK = '••••••••';
const DEFAULT_MASK_VISIBLE = 4;
const SUPPORTS_POPOVER = typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');

// The visible texts depend on the closest `lang`: re-render every connected
// button when a `lang` attribute changes anywhere in the document.
const connected = new Set();
let langObserver;
function watchLang(button) {
  connected.add(button);
  if (!langObserver) {
    langObserver = new MutationObserver(() => { for (const b of connected) b.requestUpdate(); });
    langObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'], subtree: true });
  }
}
function unwatchLang(button) {
  connected.delete(button);
  if (!connected.size && langObserver) {
    langObserver.disconnect();
    langObserver = null;
  }
}

/** Elements whose `value` is what the user sees and wants to copy. */
function hasCopyableValue(el) {
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement
    || el instanceof HTMLSelectElement || el instanceof HTMLOutputElement
    || (el.constructor?.formAssociated === true && typeof el.value === 'string');
}

const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Plain text of an HTML string (no rendering: line breaks of block elements are lost). */
function htmlToText(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return (doc.body.textContent ?? '').trim();
}

/** True for the elements an image can be copied from. */
const isImageSource = (el) => el instanceof HTMLImageElement || el instanceof HTMLCanvasElement || el instanceof SVGSVGElement;

/** The element itself if it is an image source, else its first descendant that is. */
function findImage(el) {
  if (!el) return null;
  if (isImageSource(el)) return el;
  return el.querySelector('img, canvas, svg');
}

function loadImage(src, crossOrigin) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new DOMException(`The image could not be loaded: ${src}`, 'EncodingError'));
    img.src = src;
  });
}

function canvasToPng(canvas) {
  return new Promise((resolve, reject) => {
    // toBlob throws a SecurityError on a canvas tainted by a cross-origin image.
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new DOMException('The image is empty.', 'EncodingError'))), 'image/png');
  });
}

function drawToPng(source, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvasToPng(canvas);
}

/**
 * A PNG Blob of an <img>, <canvas>, <svg> or image URL. The browsers only
 * accept PNG images in the clipboard, so every other type is redrawn.
 * @param {HTMLImageElement | HTMLCanvasElement | SVGSVGElement | string} source
 * @returns {Promise<Blob>}
 */
async function toPng(source) {
  if (typeof source === 'string') source = await loadImage(source, true);
  if (source instanceof HTMLCanvasElement) return canvasToPng(source);
  if (source instanceof SVGSVGElement) {
    const rect = source.getBoundingClientRect();
    const clone = /** @type {SVGSVGElement} */ (source.cloneNode(true));
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(rect.width));
    clone.setAttribute('height', String(rect.height));
    // currentColor would otherwise be black: use the colour the page shows.
    clone.style.color = getComputedStyle(source).color;
    const xml = new XMLSerializer().serializeToString(clone);
    const img = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`, false);
    const scale = Math.max(2, window.devicePixelRatio || 1); // crisp when pasted
    return drawToPng(img, rect.width * scale, rect.height * scale);
  }
  if (source instanceof HTMLImageElement) {
    if (!source.complete || !source.naturalWidth) await source.decode().catch(() => {});
    if (!source.naturalWidth) throw new DOMException('The image is not loaded.', 'EncodingError');
    return drawToPng(source, source.naturalWidth, source.naturalHeight);
  }
  throw new DOMException('Nothing to copy: no <img>, <canvas> or <svg> found.', 'NotFoundError');
}

/**
 * Copies with a hidden <textarea> and `document.execCommand('copy')`: the
 * fallback for pages served over HTTP and older browsers. The textarea is put
 * in the shadow root, so that it works inside a modal <dialog> too. With
 * `html`, the copy event adds the HTML version next to the text.
 * @returns {boolean}
 */
function legacyCopy(text, html, root, host) {
  if (typeof document.execCommand !== 'function') return false;
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.setAttribute('aria-hidden', 'true');
  area.tabIndex = -1;
  if (html != null) {
    area.addEventListener('copy', (event) => {
      if (!event.clipboardData) return;
      event.clipboardData.setData('text/plain', text);
      event.clipboardData.setData('text/html', html);
      event.preventDefault();
    });
  }
  root.append(area);
  const previous = document.activeElement;
  let ok = false;
  try {
    area.focus({ preventScroll: true });
    area.select();
    area.setSelectionRange(0, text.length);
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  } finally {
    area.remove();
    const target = previous instanceof HTMLElement && previous !== document.body ? previous : host;
    target.focus?.({ preventScroll: true });
  }
  return ok;
}

/**
 * A button that copies to the clipboard: its own text by default, the `value`
 * attribute, or the content of the element named by `for`; as plain text,
 * formatted HTML or a PNG image.
 *
 * @tag gc-copy-button
 * @summary Click or press Enter / Space to copy a text, HTML or an image to the clipboard.
 *
 * @attr {string} value - What to copy, instead of the element's own content: a text, an HTML string (format html), an image URL (format image) or SVG code (format svg).
 * @attr {string} for - Id of the element to copy from: the value of a form field, else its text, HTML or image.
 * @attr {'text' | 'html' | 'image' | 'svg'} format - What goes on the clipboard: plain text (default), HTML with a plain-text version, a PNG image, or the source code of an SVG.
 * @attr {boolean} masked - Shows the first characters followed by bullets instead of the text (format text). The full text is still copied.
 * @attr {boolean} disabled - The button cannot be used and is not focusable.
 * @attr {'end' | 'start' | 'none'} icon - Position of the icon, or none. Defaults to end.
 * @attr {number} feedback-duration - How long, in ms, the "Copied!" feedback stays. Defaults to 2000.
 *
 * @fires copy-request - Before copying. Cancelable: preventDefault() cancels the copy. `detail`: `{ format, text, html?, source? }`, whose `text`, `html` and `source` (format image: element or URL) may be changed. Bubbles and is composed.
 * @fires copy-success - The content was copied. `detail`: `{ format, text, html?, blob? }`. Bubbles and is composed.
 * @fires copy-error - The content could not be copied. `detail`: `{ format, text, error }`. Bubbles and is composed.
 *
 * @slot - The visible content. Copied unless `value` or `for` is set. May be empty (icon only).
 * @slot icon - Replaces the copy icon.
 * @slot success-icon - Replaces the check mark shown after a copy.
 * @slot error-icon - Replaces the cross shown when the copy fails.
 *
 * @csspart icon - The icon box (all three icons).
 * @csspart tooltip - The bubble that says "Copy", then "Copied!".
 * @csspart masked - The bullets shown instead of the text with `masked`.
 *
 * @cssprop [--copy-underline=underline dotted 1px] - Text decoration of the text (shorthand).
 * @cssprop [--copy-underline-hover=underline solid 1px] - Text decoration on hover and focus.
 * @cssprop [--copy-underline-offset=0.2em] - Distance between the text and its underline.
 * @cssprop [--copy-icon-size=0.9em] - Size of the icon.
 * @cssprop [--copy-icon-gap=0.3em] - Space between the text and the icon.
 * @cssprop --copy-icon-color - Colour of the icon at rest (defaults to the text colour).
 * @cssprop --copy-hover-color - Text and icon colour on hover.
 * @cssprop --copy-success-color - Icon colour after a successful copy.
 * @cssprop --copy-error-color - Icon and tooltip colour after a failed copy.
 * @cssprop --copy-flash-color - Colour of the ring that pulses around the element after a copy (`transparent` to turn it off).
 * @cssprop --copy-focus-color - Focus ring colour.
 * @cssprop --copy-tooltip-background - Tooltip background.
 * @cssprop --copy-tooltip-color - Tooltip text colour.
 * @cssprop [--copy-duration=150ms] - Animation duration.
 *
 * @cssstate copied - Shown for `feedback-duration` ms after a successful copy.
 * @cssstate error - Shown for `feedback-duration` ms after a failed copy.
 * @cssstate icon-only - The element has no text: only the icon is shown.
 */
export class CopyButton extends HTMLElement {
  static observedAttributes = ['value', 'for', 'disabled', 'icon', 'format', 'masked'];

  /**
   * Adds or overrides the built-in texts for a language, e.g.
   * `CopyButton.registerMessages('de', { copy: 'Kopieren', copied: 'Kopiert!', failed: 'Kopieren fehlgeschlagen' })`.
   * The language comes from the closest `lang` attribute, else the browser.
   * @param {string} lang
   * @param {{ copy?: string, copied?: string, failed?: string, masked?: string, image?: string, svg?: string }} entries
   */
  static registerMessages(lang, entries) {
    messages.register(lang, entries);
    for (const b of connected) b.requestUpdate();
  }

  #internals;
  #icon;
  #slot;
  #tooltip;
  #masked;
  #status;
  #feedback = /** @type {'' | 'copied' | 'error'} */ ('');
  #feedbackTimer = 0;
  #announceTimer = 0;
  #hoverTimer = 0;
  #hovered = false;
  #focusVisible = false;
  #tooltipOpen = false;
  #spacePressed = false;
  #managedTabindex = false;
  #contentObserver;

  constructor() {
    super();
    this.#internals = this.attachInternals();
    this.#internals.role = 'button';
    const root = this.attachShadow({ mode: 'open' });
    root.adoptedStyleSheets = [getSheet()];
    root.innerHTML =
      '<span class="text"><slot></slot></span>' +
      '<span class="masked" part="masked" aria-hidden="true"></span>' +
      '<span class="icon" part="icon">' +
        '<span class="glyphs" aria-hidden="true">' +
          `<span class="glyph idle"><slot name="icon">${COPY_ICON}</slot></span>` +
          `<span class="glyph success"><slot name="success-icon">${SUCCESS_ICON}</slot></span>` +
          `<span class="glyph error"><slot name="error-icon">${ERROR_ICON}</slot></span>` +
        '</span>' +
        '<span class="tooltip" part="tooltip" aria-hidden="true"></span>' +
      '</span>' +
      '<span class="status" role="status"></span>';
    this.#slot = root.querySelector('slot:not([name])');
    this.#icon = root.querySelector('.icon');
    this.#tooltip = root.querySelector('.tooltip');
    this.#masked = root.querySelector('.masked');
    this.#status = root.querySelector('.status');
    if (SUPPORTS_POPOVER) this.#tooltip.popover = 'manual';

    this.#contentObserver = new MutationObserver(() => this.requestUpdate());

    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeyDown);
    this.addEventListener('keyup', this.#onKeyUp);
    this.addEventListener('pointerenter', this.#onPointerEnter);
    this.addEventListener('pointerleave', this.#onPointerLeave);
    this.addEventListener('focus', this.#onFocus);
    this.addEventListener('blur', this.#onBlur);
  }

  connectedCallback() {
    upgradeProperties(this, ['value', 'htmlFor', 'disabled', 'icon', 'format', 'masked', 'feedbackDuration']);
    this.#contentObserver.observe(this, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['alt', 'slot'] });
    watchLang(this);
    this.requestUpdate();
  }

  disconnectedCallback() {
    this.#contentObserver.disconnect();
    unwatchLang(this);
    clearTimeout(this.#hoverTimer);
    this.#hovered = false;
    this.#focusVisible = false;
    this.#setFeedback('');
  }

  attributeChangedCallback() {
    this.requestUpdate();
  }

  // ---- Properties -------------------------------------------------------------

  /**
   * What to copy instead of the element's own content: a text, an HTML string
   * (format html) or an image URL (format image). `null` when the attribute is absent.
   * @type {string | null}
   */
  get value() { return this.getAttribute('value'); }
  set value(v) {
    if (v == null) this.removeAttribute('value');
    else this.setAttribute('value', v);
  }

  /**
   * Id of the element to copy from (reflects the `for` attribute, as `<label>.htmlFor`).
   * @type {string}
   */
  get htmlFor() { return this.getAttribute('for') ?? ''; }
  set htmlFor(v) {
    if (v == null || v === '') this.removeAttribute('for');
    else this.setAttribute('for', v);
  }

  /**
   * What goes on the clipboard: `text` (default), `html`, `image` (PNG) or `svg` (SVG source code).
   * @type {'text' | 'html' | 'image' | 'svg'}
   */
  get format() {
    const v = (this.getAttribute('format') ?? '').toLowerCase();
    return v === 'html' || v === 'image' || v === 'svg' ? v : 'text';
  }
  set format(v) { this.setAttribute('format', v); }

  /**
   * Shows the first characters followed by bullets instead of the text. The full text is still copied.
   * @type {boolean}
   * @default false
   * @reflect
   */
  get masked() { return this.hasAttribute('masked'); }
  set masked(v) { this.toggleAttribute('masked', Boolean(v)); }

  /**
   * @type {boolean}
   * @default false
   * @reflect
   */
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', Boolean(v)); }

  /**
   * Position of the icon: `end` (default), `start` or `none`.
   * @type {'end' | 'start' | 'none'}
   */
  get icon() {
    const v = (this.getAttribute('icon') ?? '').toLowerCase();
    return v === 'start' || v === 'none' ? v : 'end';
  }
  set icon(v) { this.setAttribute('icon', v); }

  /**
   * How long, in milliseconds, the "Copied!" feedback stays.
   * @type {number}
   * @default 2000
   */
  get feedbackDuration() {
    const n = Number.parseFloat(this.getAttribute('feedback-duration') ?? '');
    return Number.isFinite(n) && n >= 0 ? n : DEFAULT_FEEDBACK_DURATION;
  }
  set feedbackDuration(v) { this.setAttribute('feedback-duration', String(v)); }

  /**
   * The element named by `for`, if any (in the same document or shadow root).
   * @type {HTMLElement | null}
   */
  get target() {
    const id = this.getAttribute('for');
    if (!id) return null;
    const root = /** @type {Document | ShadowRoot} */ (this.getRootNode());
    return root.getElementById?.(id) ?? null;
  }

  /**
   * The plain text that a copy would put on the clipboard right now (with
   * format html, the plain-text version; with format svg, the SVG code; with
   * format image, an empty string).
   * @type {string}
   */
  get textToCopy() {
    const format = this.format;
    if (format === 'image') return '';
    if (format === 'html') return this.#htmlPayload().text;
    if (format === 'svg') return this.#svgMarkup();
    const value = this.getAttribute('value');
    if (value != null) return value;
    if (this.hasAttribute('for')) {
      const target = this.target;
      if (!target) return '';
      return hasCopyableValue(target) ? String(target.value) : (target.textContent ?? '').trim();
    }
    return this.#ownText();
  }

  /**
   * The HTML that a copy with format html would put on the clipboard right now.
   * @type {string}
   */
  get htmlToCopy() { return this.#htmlPayload().html; }

  /** The element's own content, without the elements put in the icon slots. */
  #ownNodes() {
    return [...this.childNodes].filter((n) => !(n instanceof Element && n.hasAttribute('slot')));
  }

  #ownText() {
    return this.#ownNodes().map((n) => n.textContent ?? '').join('').trim();
  }

  #ownHtml() {
    const box = document.createElement('div');
    box.append(...this.#ownNodes().map((n) => n.cloneNode(true)));
    return box.innerHTML.trim();
  }

  #htmlPayload() {
    const value = this.getAttribute('value');
    if (value != null) return { html: value, text: htmlToText(value) };
    if (this.hasAttribute('for')) {
      const target = this.target;
      if (!target) return { html: '', text: '' };
      if (hasCopyableValue(target)) {
        const text = String(target.value);
        return { html: escapeHtml(text), text };
      }
      const html = target instanceof HTMLTemplateElement ? target.innerHTML.trim() : target.innerHTML.trim();
      // innerText keeps the line breaks of a rendered element.
      const text = (target instanceof HTMLTemplateElement || !target.isConnected)
        ? htmlToText(html) : (target.innerText ?? target.textContent ?? '').trim();
      return { html, text };
    }
    const html = this.#ownHtml();
    return { html, text: htmlToText(html) };
  }

  /** The source of format image: an element or a URL. */
  #imageSource() {
    const value = this.getAttribute('value');
    if (value != null) return value;
    if (this.hasAttribute('for')) return findImage(this.target);
    for (const n of this.#ownNodes()) {
      if (!(n instanceof Element)) continue;
      const found = findImage(n);
      if (found) return found;
    }
    return null;
  }

  /** The SVG code of format svg: the `value` attribute, else the outer markup
   *  of the <svg> named by `for` (or inside it), else of the element's own <svg>. */
  #svgMarkup() {
    const value = this.getAttribute('value');
    if (value != null) return value;
    let svg = null;
    if (this.hasAttribute('for')) {
      const target = this.target;
      svg = target instanceof SVGSVGElement ? target : target?.querySelector('svg') ?? null;
    } else {
      for (const n of this.#ownNodes()) {
        if (n instanceof SVGSVGElement) { svg = n; break; }
        if (n instanceof Element) { svg = n.querySelector('svg'); if (svg) break; }
      }
    }
    if (!svg) return '';
    const clone = /** @type {SVGSVGElement} */ (svg.cloneNode(true));
    // A standalone file needs the namespace (inline SVG in HTML does not).
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    if (clone.querySelector('[href^="#"], use') && !clone.hasAttribute('xmlns:xlink')) {
      clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
    }
    return new XMLSerializer().serializeToString(clone);
  }

  // ---- Copy -------------------------------------------------------------------

  /**
   * Fires `copy-request` (cancelable), copies to the clipboard (as set by
   * `format`), shows the feedback and fires `copy-success` or `copy-error`. Browsers only allow it during a user
   * action (a click, a key press): call it from such an event handler.
   * Does nothing and resolves to `false` when the button is disabled or the copy-request event is canceled.
   * @returns {Promise<boolean>} Whether the content was copied.
   */
  async copy() {
    if (this.disabled) return false;
    const format = this.format;
    const root = /** @type {ShadowRoot} */ (this.shadowRoot);
    const clipboard = navigator.clipboard;
    const canWriteItems = typeof ClipboardItem === 'function' && typeof clipboard?.write === 'function';
    // What is about to be copied. Listeners of copy-request may change it, or
    // cancel the copy with preventDefault().
    /** @type {{ format: string, text: string, html?: string, source?: unknown }} */
    const request = { format, text: '' };
    if (format === 'html') Object.assign(request, this.#htmlPayload());
    else if (format === 'image') {
      request.source = this.#imageSource();
      if (typeof request.source === 'string') request.text = request.source;
    } else request.text = format === 'svg' ? this.#svgMarkup() : this.textToCopy;
    const allowed = this.dispatchEvent(new CustomEvent('copy-request', {
      bubbles: true, composed: true, cancelable: true, detail: request,
    }));
    if (!allowed) return false;
    const text = String(request.text ?? '');
    const html = request.html == null ? undefined : String(request.html);

    /** @type {{ format: string, text: string, html?: string, blob?: Blob }} */
    const detail = { format, text };
    if (format === 'html') detail.html = html;
    let error = null;
    let ok = false;

    // Every clipboard call starts synchronously, while the user action counts.
    if (format === 'image') {
      const source = /** @type {any} */ (request.source);
      if (!canWriteItems || (typeof ClipboardItem.supports === 'function' && !ClipboardItem.supports('image/png'))) {
        error = new DOMException('This browser cannot copy images.', 'NotSupportedError');
      } else {
        const png = source ? toPng(source) : Promise.reject(new DOMException('No image to copy.', 'NotFoundError'));
        png.catch(() => {}); // reported through clipboard.write
        try {
          await clipboard.write([new ClipboardItem({ 'image/png': png })]);
          detail.blob = await png;
          ok = true;
        } catch (e) {
          error = await png.then(() => e, (pngError) => pngError);
        }
      }
    } else if (format === 'html' || (format === 'svg' && canWriteItems
        && typeof ClipboardItem.supports === 'function' && ClipboardItem.supports('image/svg+xml'))) {
      // html: HTML and plain text. svg: the code as text, plus image/svg+xml
      // where the browser accepts it (pasted as an image in design tools).
      const data = format === 'html'
        ? { 'text/html': new Blob([html ?? ''], { type: 'text/html' }) }
        : { 'image/svg+xml': new Blob([text], { type: 'image/svg+xml' }) };
      data['text/plain'] = new Blob([text], { type: 'text/plain' });
      if (canWriteItems) {
        try {
          await clipboard.write([new ClipboardItem(data)]);
          ok = true;
        } catch (e) {
          error = e;
        }
      }
      if (!ok) {
        ok = legacyCopy(text, format === 'html' ? html ?? '' : null, root, this);
        if (ok) error = null;
      }
    } else {
      // text, and svg as text.
      // The Clipboard API, when the page is allowed to use it…
      if (clipboard?.writeText) {
        try {
          await clipboard.writeText(text);
          ok = true;
        } catch (e) {
          error = e;
        }
      }
      // …else (HTTP page, permission refused, old browser) the legacy way.
      if (!ok) {
        ok = legacyCopy(text, null, root, this);
        if (ok) error = null;
      }
    }

    if (ok) {
      this.#setFeedback('copied');
      this.#pulse();
      this.dispatchEvent(new CustomEvent('copy-success', { bubbles: true, composed: true, detail }));
    } else {
      error ??= new Error('The clipboard is not available.');
      this.#setFeedback('error');
      this.dispatchEvent(new CustomEvent('copy-error', { bubbles: true, composed: true, detail: { ...detail, error } }));
    }
    return ok;
  }

  // ---- Events -----------------------------------------------------------------

  #onClick = (event) => {
    if (this.disabled) return;
    // A mouse drag that selected part of the text is a selection, not a copy request.
    if (event.detail > 0) {
      const selection = this.ownerDocument.getSelection?.();
      if (selection && !selection.isCollapsed && selection.containsNode(this, true)) return;
    }
    this.copy();
  };

  #onKeyDown = (event) => {
    if (this.disabled) return;
    // Ctrl+C / ⌘C on the focused button copies, as users may expect, unless
    // they selected some text: then the browser copies the selection.
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'c') {
      const selection = this.ownerDocument.getSelection?.();
      if (selection && !selection.isCollapsed) return;
      event.preventDefault();
      if (!event.repeat) this.copy();
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === ' ') {
      event.preventDefault(); // no page scroll
      this.#spacePressed = true;
    } else if (event.key === 'Enter') {
      event.preventDefault(); // no implicit form submission
      if (!event.repeat) this.copy();
    } else if (event.key === 'Escape' && this.#tooltipOpen) {
      // WCAG 1.4.13: the tooltip can be dismissed without moving the focus.
      this.#hovered = false;
      this.#focusVisible = false;
      this.#setFeedback('');
    }
  };

  #onKeyUp = (event) => {
    if (event.key === ' ' && this.#spacePressed) {
      this.#spacePressed = false;
      if (!this.disabled) this.copy();
    }
  };

  #onPointerEnter = (event) => {
    if (event.pointerType === 'touch') return;
    clearTimeout(this.#hoverTimer);
    // A short delay, so that the tooltip does not flash when the pointer passes by.
    this.#hoverTimer = setTimeout(() => {
      this.#hovered = true;
      this.#syncTooltip();
    }, HOVER_DELAY);
  };

  #onPointerLeave = () => {
    clearTimeout(this.#hoverTimer);
    this.#hovered = false;
    this.#syncTooltip();
  };

  #onFocus = () => {
    let visible = false;
    try { visible = this.matches(':focus-visible'); } catch { /* old browser */ }
    this.#focusVisible = visible;
    this.#syncTooltip();
  };

  #onBlur = () => {
    this.#spacePressed = false;
    this.#focusVisible = false;
    this.#syncTooltip();
  };

  // ---- Feedback ---------------------------------------------------------------

  #setFeedback(kind) {
    clearTimeout(this.#feedbackTimer);
    clearTimeout(this.#announceTimer);
    this.#feedback = kind;
    if (kind) {
      const message = messages.get(this, kind === 'copied' ? 'copied' : 'failed');
      // Emptied first, so that a second copy is announced again.
      this.#status.textContent = '';
      this.#announceTimer = setTimeout(() => { this.#status.textContent = message; }, 50);
      this.#feedbackTimer = setTimeout(() => this.#setFeedback(''), this.feedbackDuration);
    } else {
      this.#status.textContent = '';
    }
    this.requestUpdate();
  }

  /** A ring that grows and fades around the element after a copy. */
  #pulse() {
    if (typeof this.animate !== 'function') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const color = getComputedStyle(this).getPropertyValue('--_flash').trim();
    if (!color || color === 'transparent' || color === 'none') return;
    this.animate(
      [{ boxShadow: `0 0 0 0 ${color}` }, { boxShadow: '0 0 0 0.45em transparent' }],
      { duration: 650, easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)' },
    );
  }

  // ---- Tooltip ----------------------------------------------------------------

  #syncTooltip() {
    const open = this.isConnected && !this.disabled
      && (this.#hovered || this.#focusVisible || this.#feedback !== '');
    const tip = this.#tooltip;
    if (open === this.#tooltipOpen) {
      if (open) this.#placeTooltip();
      return;
    }
    this.#tooltipOpen = open;
    tip.classList.toggle('open', open);
    if (!SUPPORTS_POPOVER) return;
    if (open) {
      try { tip.showPopover(); } catch { /* not connected */ }
      this.#placeTooltip();
      window.addEventListener('scroll', this.#placeTooltip, { capture: true, passive: true });
      window.addEventListener('resize', this.#placeTooltip, { passive: true });
    } else {
      try { tip.hidePopover(); } catch { /* already hidden */ }
      window.removeEventListener('scroll', this.#placeTooltip, { capture: true });
      window.removeEventListener('resize', this.#placeTooltip);
    }
  }

  /** Places the popover tooltip above the icon (or the text), below when there
   *  is no room above, and inside the viewport horizontally. */
  #placeTooltip = () => {
    if (!SUPPORTS_POPOVER || !this.#tooltipOpen) return;
    const tip = this.#tooltip;
    const iconRect = this.#icon.getBoundingClientRect();
    const anchor = iconRect.width > 0 ? iconRect : (this.getClientRects()[0] ?? this.getBoundingClientRect());
    const { width, height } = tip.getBoundingClientRect();
    const gap = 8;
    const margin = 4;
    const viewport = document.documentElement.clientWidth || window.innerWidth;
    const center = anchor.left + anchor.width / 2;
    const x = Math.min(Math.max(margin, center - width / 2), Math.max(margin, viewport - width - margin));
    let y = anchor.top - height - gap;
    const below = y < margin;
    if (below) y = anchor.bottom + gap;
    tip.classList.toggle('below', below);
    tip.style.setProperty('--_x', `${x}px`);
    tip.style.setProperty('--_y', `${y}px`);
    tip.style.setProperty('--_arrow-x', `${Math.min(Math.max(8, center - x), width - 8)}px`);
  };

  // ---- Rendering --------------------------------------------------------------

  /** Refreshes the accessible name, texts and states. Called automatically;
   *  public so that a page can force it after changing something it cannot see. */
  requestUpdate() {
    const i = this.#internals;
    const disabled = this.disabled;
    const format = this.format;
    const masked = this.masked && format === 'text';
    const visibleText = this.#ownText().replace(/\s+/g, ' ');
    const copyWord = messages.get(this, 'copy');
    const ownContent = !this.hasAttribute('value') && !this.hasAttribute('for');

    // masked: the first characters of the copied text, then bullets.
    let maskedText = '';
    if (masked) {
      const text = this.textToCopy;
      const visible = Number.parseInt(this.getAttribute('masked') ?? '', 10);
      maskedText = text.slice(0, Number.isFinite(visible) && visible >= 0 ? visible : DEFAULT_MASK_VISIBLE) + MASK;
    }
    if (this.#masked.textContent !== maskedText) this.#masked.textContent = maskedText;

    // Name: "Copy ABC-123" when the button copies its own text, otherwise its
    // text ("Copy the link"), or "Copy" when it has none. Never the secret of
    // a masked button. An aria-label attribute on the element takes precedence.
    let name;
    if (masked) {
      name = `${copyWord} ${messages.get(this, 'masked')}`;
    } else if (format === 'svg' && !visibleText) {
      name = `${copyWord} ${messages.get(this, 'svg')}`;
    } else if (format === 'image' && ownContent && !visibleText) {
      const source = this.#imageSource();
      const alt = source instanceof HTMLImageElement ? source.alt.trim() : '';
      name = `${copyWord} ${alt || messages.get(this, 'image')}`;
    } else {
      name = ownContent && visibleText ? `${copyWord} ${visibleText}` : visibleText || copyWord;
    }
    i.ariaLabel = name;
    i.ariaDisabled = disabled ? 'true' : null;

    const tooltip = this.#feedback === 'copied' ? messages.get(this, 'copied')
      : this.#feedback === 'error' ? messages.get(this, 'failed')
      : copyWord;
    if (this.#tooltip.textContent !== tooltip) this.#tooltip.textContent = tooltip;

    const hasContent = Boolean(maskedText) || (!masked && (Boolean(visibleText)
      || this.#ownNodes().some((n) => n instanceof Element)));
    setState(i, 'copied', this.#feedback === 'copied');
    setState(i, 'error', this.#feedback === 'error');
    setState(i, 'icon-only', !hasContent);

    // Icon before or after the text.
    const start = this.icon === 'start';
    this.#icon.classList.toggle('start', start);
    const root = /** @type {ShadowRoot} */ (this.shadowRoot);
    const first = root.querySelector('.text');
    if (start && root.firstElementChild !== this.#icon) root.insertBefore(this.#icon, first);
    else if (!start && root.firstElementChild === this.#icon) this.#masked.after(this.#icon);

    this.#syncTooltip();

    if (!this.isConnected) return;
    if (disabled) {
      if (this.#managedTabindex) {
        this.removeAttribute('tabindex');
        this.#managedTabindex = false;
      }
    } else if (!this.hasAttribute('tabindex')) {
      this.setAttribute('tabindex', '0');
      this.#managedTabindex = true;
    }
  }
}

if (!customElements.get('gc-copy-button')) {
  customElements.define('gc-copy-button', CopyButton);
}
