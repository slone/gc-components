/**
 * <gc-copy-button> — an accessible, dependency-free "copy to clipboard"
 * button built as a native Custom Element. By default it copies its own text
 * and looks like a dotted-underlined word followed by a small copy icon.
 *
 * Usage:
 *   <script type="module" src="./gc-copy-button.js"></script>
 *   <gc-copy-button>ABC-123-XYZ</gc-copy-button>
 *   <gc-copy-button value="https://example.com/invite/42">Copy the link</gc-copy-button>
 *   <gc-copy-button for="snippet" aria-label="Copy the code"></gc-copy-button>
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

/* ---- Tooltip: "Copy" on hover / focus, then "Copied!" ------------------------ */
.tooltip {
  position: absolute;
  bottom: calc(100% + 0.5rem);
  left: 50%;
  z-index: 10;
  translate: -50% 0.25rem;
  box-sizing: border-box;
  padding: 0.3em 0.6em;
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
  opacity: 0;
  visibility: hidden;
  transition: opacity var(--_dur) ease, translate var(--_dur) ease, visibility 0s linear var(--_dur);
}
.tooltip::after {
  content: "";
  position: absolute;
  top: 100%;
  left: 50%;
  translate: -50% 0;
  border: 0.3rem solid transparent;
  border-top-color: var(--copy-tooltip-background, var(--_def-tip-bg));
}
/* With a text and no icon, the tooltip is centred on the whole element. */
:host([icon="none" i]) .icon { position: static; }

@media (hover: hover) {
  /* A short delay, so that the tooltip does not flash when the pointer passes by
     (but none for the feedback that follows a click). */
  :host(:not([disabled]):not(:state(copied)):not(:state(error)):hover) .tooltip {
    opacity: 1;
    translate: -50% 0;
    visibility: visible;
    transition-delay: 400ms;
  }
}
:host(:focus-visible) .tooltip,
:host(:state(copied)) .tooltip,
:host(:state(error)) .tooltip {
  opacity: 1;
  translate: -50% 0;
  visibility: visible;
  transition-delay: 0s;
}
:host(:state(error)) .tooltip { background: var(--copy-error-color, var(--_def-error)); }
:host(:state(error)) .tooltip::after { border-top-color: var(--copy-error-color, var(--_def-error)); }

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
  .icon, .glyph, .tooltip { transition: none !important; }
  .glyph.success, .glyph.error, :host(:state(copied)) .glyph.idle, :host(:state(error)) .glyph.idle { transform: none; }
  .tooltip, :host(:focus-visible) .tooltip { translate: -50% 0; }
}

@media (forced-colors: active) {
  :host { text-decoration-color: currentColor; }
  :host(:focus-visible) { outline-color: CanvasText; }
  .icon { opacity: 1; }
  :host(:state(copied)) .icon, :host(:state(error)) .icon { color: Highlight; }
  .tooltip, :host(:state(error)) .tooltip { forced-color-adjust: none; background: Canvas; color: CanvasText; border: 1px solid CanvasText; }
  .tooltip::after, :host(:state(error)) .tooltip::after { border-top-color: CanvasText; }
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
  en: { copy: 'Copy', copied: 'Copied!', failed: 'Copy failed' },
  fr: { copy: 'Copier', copied: 'Copié !', failed: 'Échec de la copie' },
});

const DEFAULT_FEEDBACK_DURATION = 2000;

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

/**
 * Copies `text` with a hidden <textarea> and `document.execCommand('copy')`:
 * the fallback for pages served over HTTP and older browsers. The textarea is
 * put in the shadow root, so that it works inside a modal <dialog> too.
 * @returns {boolean}
 */
function legacyCopy(text, root, host) {
  if (typeof document.execCommand !== 'function') return false;
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.setAttribute('aria-hidden', 'true');
  area.tabIndex = -1;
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
 * A button that copies a text to the clipboard: its own text by default, the
 * `value` attribute, or the content of the element named by `for`.
 *
 * @tag gc-copy-button
 * @summary Click or press Enter / Space to copy a text to the clipboard.
 *
 * @attr {string} value - Text to copy, instead of the element's own text.
 * @attr {string} for - Id of an element whose value (form fields) or text content is copied.
 * @attr {boolean} disabled - The button cannot be used and is not focusable.
 * @attr {'end' | 'start' | 'none'} icon - Position of the icon, or none. Defaults to end.
 * @attr {number} feedback-duration - How long, in ms, the "Copied!" feedback stays. Defaults to 2000.
 *
 * @fires copy-success - The text was copied. `detail.text` is the copied text. Bubbles and is composed.
 * @fires copy-error - The text could not be copied. `detail.text`, `detail.error`. Bubbles and is composed.
 *
 * @slot - The visible text. Copied unless `value` or `for` is set. May be empty (icon only).
 * @slot icon - Replaces the copy icon.
 * @slot success-icon - Replaces the check mark shown after a copy.
 * @slot error-icon - Replaces the cross shown when the copy fails.
 *
 * @csspart icon - The icon box (all three icons).
 * @csspart tooltip - The bubble that says "Copy", then "Copied!".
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
  static observedAttributes = ['value', 'for', 'disabled', 'icon'];

  /**
   * Adds or overrides the built-in texts for a language, e.g.
   * `CopyButton.registerMessages('de', { copy: 'Kopieren', copied: 'Kopiert!', failed: 'Kopieren fehlgeschlagen' })`.
   * The language comes from the closest `lang` attribute, else the browser.
   * @param {string} lang
   * @param {{ copy?: string, copied?: string, failed?: string }} entries
   */
  static registerMessages(lang, entries) {
    messages.register(lang, entries);
    for (const b of connected) b.requestUpdate();
  }

  #internals;
  #icon;
  #slot;
  #tooltip;
  #status;
  #feedback = /** @type {'' | 'copied' | 'error'} */ ('');
  #feedbackTimer = 0;
  #announceTimer = 0;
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
      '<slot></slot>' +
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
    this.#status = root.querySelector('.status');

    this.#contentObserver = new MutationObserver(() => this.requestUpdate());

    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeyDown);
    this.addEventListener('keyup', this.#onKeyUp);
    this.addEventListener('blur', () => { this.#spacePressed = false; });
  }

  connectedCallback() {
    upgradeProperties(this, ['value', 'htmlFor', 'disabled', 'icon', 'feedbackDuration']);
    this.#contentObserver.observe(this, { childList: true, characterData: true, subtree: true });
    watchLang(this);
    this.requestUpdate();
  }

  disconnectedCallback() {
    this.#contentObserver.disconnect();
    unwatchLang(this);
    this.#setFeedback('');
  }

  attributeChangedCallback() {
    this.requestUpdate();
  }

  // ---- Properties -------------------------------------------------------------

  /**
   * Text to copy instead of the element's own text. `null` when the attribute is absent.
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
   * The text that a copy would put on the clipboard right now.
   * @type {string}
   */
  get textToCopy() {
    const value = this.getAttribute('value');
    if (value != null) return value;
    if (this.hasAttribute('for')) {
      const target = this.target;
      if (!target) return '';
      return hasCopyableValue(target) ? String(target.value) : (target.textContent ?? '').trim();
    }
    return (this.textContent ?? '').trim();
  }

  // ---- Copy -------------------------------------------------------------------

  /**
   * Copies `textToCopy` to the clipboard, shows the feedback and fires
   * `copy-success` or `copy-error`. Browsers only allow it during a user
   * action (a click, a key press): call it from such an event handler.
   * Does nothing and resolves to `false` when the button is disabled.
   * @returns {Promise<boolean>} Whether the text was copied.
   */
  async copy() {
    if (this.disabled) return false;
    const text = this.textToCopy;
    let error = null;
    let ok = false;
    // The Clipboard API, when the page is allowed to use it…
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch (e) {
        error = e;
      }
    }
    // …else (HTTP page, permission refused, old browser) the legacy way.
    if (!ok) {
      ok = legacyCopy(text, /** @type {ShadowRoot} */ (this.shadowRoot), this);
      if (ok) error = null;
    }
    if (ok) {
      this.#setFeedback('copied');
      this.dispatchEvent(new CustomEvent('copy-success', { bubbles: true, composed: true, detail: { text } }));
    } else {
      error ??= new Error('The clipboard is not available.');
      this.#setFeedback('error');
      this.dispatchEvent(new CustomEvent('copy-error', { bubbles: true, composed: true, detail: { text, error } }));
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
    if (event.altKey || event.ctrlKey || event.metaKey || this.disabled) return;
    if (event.key === ' ') {
      event.preventDefault(); // no page scroll
      this.#spacePressed = true;
    } else if (event.key === 'Enter') {
      event.preventDefault(); // no implicit form submission
      if (!event.repeat) this.copy();
    }
  };

  #onKeyUp = (event) => {
    if (event.key === ' ' && this.#spacePressed) {
      this.#spacePressed = false;
      if (!this.disabled) this.copy();
    }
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
    // A click right after the pointer arrived: the tooltip may still be waiting
    // for its hover delay. The feedback shows at once.
    if (kind) for (const a of this.#tooltip.getAnimations()) a.finish();
  }

  // ---- Rendering --------------------------------------------------------------

  /** Refreshes the accessible name, texts and states. Called automatically;
   *  public so that a page can force it after changing something it cannot see. */
  requestUpdate() {
    const i = this.#internals;
    const disabled = this.disabled;
    const visibleText = (this.textContent ?? '').trim().replace(/\s+/g, ' ');
    const copyWord = messages.get(this, 'copy');

    // Name: "Copy ABC-123" when the button copies its own text, otherwise its
    // text ("Copy the link"), or "Copy" when it has none. An aria-label
    // attribute on the element takes precedence over this default.
    const ownText = !this.hasAttribute('value') && !this.hasAttribute('for');
    i.ariaLabel = ownText && visibleText ? `${copyWord} ${visibleText}` : visibleText || copyWord;
    i.ariaDisabled = disabled ? 'true' : null;

    const tooltip = this.#feedback === 'copied' ? messages.get(this, 'copied')
      : this.#feedback === 'error' ? messages.get(this, 'failed')
      : copyWord;
    if (this.#tooltip.textContent !== tooltip) this.#tooltip.textContent = tooltip;

    setState(i, 'copied', this.#feedback === 'copied');
    setState(i, 'error', this.#feedback === 'error');
    setState(i, 'icon-only', !visibleText && !this.#slot.assignedElements().length);

    // Icon before or after the text.
    const start = this.icon === 'start';
    this.#icon.classList.toggle('start', start);
    const root = /** @type {ShadowRoot} */ (this.shadowRoot);
    if (start && this.#icon.nextElementSibling !== this.#slot) root.insertBefore(this.#icon, this.#slot);
    else if (!start && this.#slot.nextElementSibling !== this.#icon) this.#slot.after(this.#icon);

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
