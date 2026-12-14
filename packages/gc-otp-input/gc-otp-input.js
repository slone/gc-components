/**
 * <gc-otp-input> — an accessible, dependency-free input for one-time codes
 * (verification code, PIN, 2FA code), shown as one box per character, built
 * as a native, form-associated Custom Element.
 *
 * Usage:
 *   <script type="module" src="./gc-otp-input.js"></script>
 *   <label for="code">Verification code</label>
 *   <gc-otp-input id="code" name="code" required></gc-otp-input>
 *
 * See README.md for the full documentation.
 *
 * Design: the boxes are only a picture. A single real <input> lies on top of
 * them, with transparent text. That is what makes SMS autofill
 * (autocomplete="one-time-code"), password managers, paste, undo, the
 * numeric keyboard and screen readers work as with any text field: one
 * field, "Verification code, 6-digit code", not six unnamed boxes.
 */

import { FormControlMixin, internals, sync, isDisabled, applyValidity } from '../gc-base/form-control.js';
import { upgradeProperties, setState } from '../gc-base/attributes.js';
import { createMessages } from '../gc-base/messages.js';

const STYLES = /* css */ `
:host {
  /* ---- Public API (can be overridden from the page) ----
     --otp-box-width         width of a box
     --otp-box-height        height of a box
     --otp-gap               gap between two boxes
     --otp-group-gap         gap around a separator (group-size)
     --otp-font-size         size of the characters
     --otp-font-family       font of the characters
     --otp-radius            corner radius of a box
     --otp-border            border of an empty box (shorthand)
     --otp-filled-border-color  border colour of a filled box
     --otp-background        background of a box
     --otp-color             colour of the characters
     --otp-placeholder-color colour of the placeholder character
     --otp-active-color      border and caret colour of the current box
     --otp-error-color       border colour when invalid (after interaction)
     --otp-success-color     border colour with :state(complete)… if set
     --otp-duration          animation duration                          */

  --_def-border: #8b8f98;
  --_def-filled: #5b5f68;
  --_def-bg: #ffffff;
  --_def-active: #0b57d0;
  --_def-error: #c62828;
  --_def-placeholder: rgb(0 0 0 / 0.35);

  --_w: var(--otp-box-width, 1.65em);
  --_h: var(--otp-box-height, 2.1em);
  --_radius: var(--otp-radius, 0.3em);
  --_active: var(--otp-active-color, var(--_def-active));
  --_dur: var(--otp-duration, 150ms);

  display: inline-block;
  box-sizing: border-box;
  vertical-align: middle;
  max-width: 100%;
  -webkit-tap-highlight-color: transparent;
}

@supports (color: light-dark(#000, #fff)) {
  :host {
    --_def-border: light-dark(#8b8f98, #6b7079);
    --_def-filled: light-dark(#5b5f68, #a3a8b2);
    --_def-bg: light-dark(#ffffff, #1e2026);
    --_def-active: light-dark(#0b57d0, #a8c7fa);
    --_def-error: light-dark(#c62828, #ff8a80);
    --_def-placeholder: light-dark(rgb(0 0 0 / 0.35), rgb(255 255 255 / 0.4));
  }
}
@supports not (color: light-dark(#000, #fff)) {
  @media (prefers-color-scheme: dark) {
    :host {
      --_def-border: #6b7079;
      --_def-filled: #a3a8b2;
      --_def-bg: #1e2026;
      --_def-active: #a8c7fa;
      --_def-error: #ff8a80;
      --_def-placeholder: rgb(255 255 255 / 0.4);
    }
  }
}

:host([hidden]) { display: none; }

.field {
  position: relative;
  display: inline-block;
  max-width: 100%;
  vertical-align: top;
}

.boxes {
  display: flex;
  align-items: center;
  gap: var(--otp-gap, 0.5em);
  /* Codes read left to right, even in right-to-left pages. */
  direction: ltr;
  font-size: var(--otp-font-size, 1.5em);
  font-family: var(--otp-font-family, inherit);
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.box {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 1 var(--_w);
  box-sizing: border-box;
  width: var(--_w);
  min-width: 0.9em;
  height: var(--_h);
  border: var(--otp-border, 1px solid var(--_def-border));
  border-radius: var(--_radius);
  background: var(--otp-background, var(--_def-bg));
  color: var(--otp-color, inherit);
  transition: border-color var(--_dur) ease, box-shadow var(--_dur) ease;
}
.box.filled { border-color: var(--otp-filled-border-color, var(--_def-filled)); }
.box .placeholder { color: var(--otp-placeholder-color, var(--_def-placeholder)); }

/* The current box, while the field has the focus. */
.field:focus-within .box.active {
  border-color: var(--_active);
  box-shadow: 0 0 0 1px var(--_active);
}
/* Fake caret in the current empty box. */
.field:focus-within .box.active.empty::after {
  content: "";
  position: absolute;
  width: 2px;
  height: 1em;
  border-radius: 1px;
  background: var(--_active);
  animation: blink 1.1s steps(1) infinite;
}
.field:focus-within .box.active.empty .placeholder { visibility: hidden; }
@keyframes blink { 50% { opacity: 0; } }

.separator {
  flex: none;
  width: 0.45em;
  height: 2px;
  margin-inline: calc(var(--otp-group-gap, 0.75em) / 2 - var(--otp-gap, 0.5em) / 2);
  border-radius: 1px;
  background: var(--otp-border-color, var(--_def-border));
}

:host(:state(invalid)) .box {
  border-color: var(--otp-error-color, var(--_def-error));
}
:host(:state(invalid)) .field:focus-within .box.active {
  box-shadow: 0 0 0 1px var(--otp-error-color, var(--_def-error));
}

/* The real field: on top of the boxes, receives taps, clicks, typing and
   paste, but shows nothing of its own. */
input {
  all: unset;
  position: absolute;
  inset: 0;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  /* At least 16 px, or iOS zooms the page in on focus. */
  font-size: max(16px, 1em);
  color: transparent;
  -webkit-text-fill-color: transparent;
  caret-color: transparent;
  background: transparent;
  letter-spacing: 1em;
  cursor: text;
  outline: none;
  /* Kept above the boxes, but behind the autofill paint of Chrome. */
  transition: background-color 600000s 0s;
}
input::selection { background: transparent; color: transparent; }
input:disabled { cursor: not-allowed; }

:host([disabled]), :host(:disabled) { opacity: 0.45; }

@media (prefers-reduced-motion: reduce) {
  .box { transition: none; }
  .field:focus-within .box.active.empty::after { animation: none; }
}

@media (forced-colors: active) {
  .box { forced-color-adjust: none; background: Canvas; color: CanvasText; border-color: CanvasText; }
  .box .placeholder { color: GrayText; }
  .field:focus-within .box.active { border-color: Highlight; box-shadow: 0 0 0 1px Highlight; }
  .field:focus-within .box.active.empty::after { background: Highlight; }
  .separator { forced-color-adjust: none; background: CanvasText; }
  :host(:state(invalid)) .box { border-style: dashed; }
  :host([disabled]) .box, :host(:disabled) .box { color: GrayText; border-color: GrayText; }
  :host([disabled]), :host(:disabled) { opacity: 1; }
}
`;

let sheet;
function getSheet() {
  if (!sheet) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(STYLES);
  }
  return sheet;
}

const messages = createMessages({
  en: {
    label: 'Verification code',
    hintDigits: '{n}-digit code',
    hintChars: '{n}-character code',
    valueMissing: 'Please enter the code.',
    tooShortDigits: 'Please enter all {n} digits of the code.',
    tooShortChars: 'Please enter all {n} characters of the code.',
  },
  fr: {
    label: 'Code de vérification',
    hintDigits: 'Code à {n} chiffres',
    hintChars: 'Code à {n} caractères',
    valueMissing: 'Veuillez saisir le code.',
    tooShortDigits: 'Veuillez saisir les {n} chiffres du code.',
    tooShortChars: 'Veuillez saisir les {n} caractères du code.',
  },
});

const DEFAULT_LENGTH = 6;
const MAX_LENGTH = 12;
const MODES = {
  numeric: /^[0-9]$/,
  alphanumeric: /^[A-Za-z0-9]$/,
};
const MASK = '\u2022'; // •
/** Global attributes that change the name or the texts of the inner field. */
const NAME_ATTRIBUTES = ['aria-label', 'aria-labelledby', 'lang'];

/**
 * An accessible, form-associated input for one-time codes: verification code,
 * PIN, 2FA code (OTP). One box per character; typing moves to the next box,
 * Backspace goes back, a pasted or autofilled code fills every box.
 *
 * @tag gc-otp-input
 * @summary Verification code (OTP, PIN, 2FA) input with one box per character, submitted with forms.
 *
 * @attr {number} length - Number of characters. Defaults to 6 (1 to 12).
 * @attr {'numeric' | 'alphanumeric'} mode - Allowed characters and on-screen keyboard. Defaults to numeric.
 * @attr {string} pattern - Regular expression that one character must match, e.g. "[0-9A-F]". Overrides the characters of mode.
 * @attr {string} value - The code. Also sets the default value used by form.reset().
 * @attr {string} name - Field name in the form.
 * @attr {boolean} disabled - Disables the field.
 * @attr {boolean} required - The form is invalid while the code is empty.
 * @attr {boolean} readonly - The code can be focused and copied, not changed. Property: readOnly.
 * @attr {boolean} masked - Shows bullets instead of the characters, like a password (PIN).
 * @attr {number} group-size - Puts a separator after every group of that many boxes, e.g. 3 for "123–456".
 * @attr {string} placeholder - A character shown in the empty boxes, e.g. "○" or "-".
 * @attr {boolean} autosubmit - Submits the form as soon as the code is complete.
 * @attr {string} autocomplete - Autofill hint of the field. Defaults to one-time-code (SMS codes on iOS and macOS, password managers).
 *
 * @fires input - The user changed the code. Bubbles and is composed.
 * @fires change - The field lost the focus after the user changed the code. Bubbles.
 * @fires {CustomEvent<{ value: string }>} complete - The user filled the last box (typing, paste or autofill). Bubbles, composed and cancelable: preventDefault() stops autosubmit.
 *
 * @csspart boxes - The row of boxes.
 * @csspart box - Each box. Filled ones also have the part box-filled, the current one box-active.
 * @csspart box-filled - A box that holds a character.
 * @csspart box-active - The box where the next character goes (or the selected one).
 * @csspart separator - The separator between two groups (group-size).
 *
 * @cssprop [--otp-box-width=1.65em] - Width of a box (in units of --otp-font-size).
 * @cssprop [--otp-box-height=2.1em] - Height of a box.
 * @cssprop [--otp-gap=0.5em] - Gap between two boxes.
 * @cssprop [--otp-group-gap=0.75em] - Gap on each side of a separator.
 * @cssprop [--otp-font-size=1.5em] - Size of the characters (and of the boxes).
 * @cssprop --otp-font-family - Font of the characters.
 * @cssprop [--otp-radius=0.3em] - Corner radius of a box.
 * @cssprop --otp-border - Border of a box (shorthand).
 * @cssprop --otp-border-color - Colour of the separator.
 * @cssprop --otp-filled-border-color - Border colour of a filled box.
 * @cssprop --otp-background - Background of a box.
 * @cssprop --otp-color - Colour of the characters.
 * @cssprop --otp-placeholder-color - Colour of the placeholder character.
 * @cssprop --otp-active-color - Border and caret colour of the current box.
 * @cssprop --otp-error-color - Border colour when the code is invalid, after the user left the field.
 * @cssprop [--otp-duration=150ms] - Animation duration.
 *
 * @cssstate complete - Every box is filled.
 * @cssstate invalid - The code is invalid and the user has left the field (or the form was submitted), like :user-invalid.
 * @cssstate disabled - The field is disabled (attribute or disabled fieldset).
 */
export class OtpInput extends FormControlMixin(HTMLElement) {
  static observedAttributes = [
    'value', 'length', 'mode', 'pattern', 'disabled', 'required', 'readonly', 'masked',
    'group-size', 'placeholder', 'autocomplete', ...NAME_ATTRIBUTES,
  ];

  /**
   * Adds or overrides the built-in texts for a language, e.g.
   * `OtpInput.registerMessages('de', { label: 'Bestätigungscode', hintDigits: '{n}-stelliger Code' })`.
   * `{n}` is replaced by the length. The language comes from the closest `lang` attribute, else the browser.
   * @param {string} lang
   * @param {{ label?: string, hintDigits?: string, hintChars?: string, valueMissing?: string, tooShortDigits?: string, tooShortChars?: string }} entries
   */
  static registerMessages(lang, entries) {
    messages.register(lang, entries);
  }

  /** @type {HTMLInputElement} */
  #input;
  #boxes;
  #hint;
  #value = '';
  #defaultValue = '';
  /** Value when the field got the focus, to fire `change` on blur. */
  #valueAtFocus = '';
  /** The user has left the field after a change, or the form was submitted: show errors. */
  #touched = false;
  #renderedLayout = '';

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open', delegatesFocus: true });
    root.adoptedStyleSheets = [getSheet()];
    root.innerHTML =
      '<div class="field">' +
        '<div class="boxes" part="boxes" aria-hidden="true"></div>' +
        '<input dir="ltr" spellcheck="false" autocapitalize="off" autocorrect="off" enterkeyhint="done" aria-describedby="hint">' +
        '<span id="hint" hidden></span>' +
      '</div>';
    this.#input = root.querySelector('input');
    this.#boxes = root.querySelector('.boxes');
    this.#hint = root.querySelector('#hint');

    const input = this.#input;
    input.addEventListener('beforeinput', this.#onBeforeInput);
    input.addEventListener('input', this.#onInput);
    input.addEventListener('change', (e) => e.stopPropagation()); // ours is fired on blur
    input.addEventListener('paste', this.#onPaste);
    input.addEventListener('keydown', this.#onKeyDown);
    input.addEventListener('click', this.#onClick);
    input.addEventListener('focus', this.#onFocus);
    input.addEventListener('blur', this.#onBlur);
    for (const type of ['select', 'selectionchange', 'keyup', 'mouseup']) {
      input.addEventListener(type, () => this.#render());
    }
    // A form submission that finds the code invalid shows the error state.
    this.addEventListener('invalid', () => { this.#touched = true; this[sync](); });
  }

  connectedCallback() {
    upgradeProperties(this, [
      'value', 'defaultValue', 'length', 'mode', 'pattern', 'disabled', 'required', 'readOnly',
      'masked', 'groupSize', 'placeholder', 'autosubmit', 'autocomplete', 'name',
    ]);
    this[sync]();
  }

  attributeChangedCallback(name, _old, value) {
    switch (name) {
      case 'value':
        // As with <input value>: the attribute is the default value
        // (form.reset()); it also sets the current value.
        this.#defaultValue = this.#clean(value);
        this.#setValue(value);
        return;
      case 'length':
      case 'mode':
      case 'pattern':
        // Fewer or other allowed characters: drop what no longer fits.
        this.#setValue(this.#value);
        return;
      default:
        this[sync]();
    }
  }

  // ---- Forms ----------------------------------------------------------------

  formResetCallback() {
    this.#touched = false;
    this.#setValue(this.#defaultValue);
  }

  /** One-time codes expire: the browser does not get the code back on history navigation. */
  formStateRestoreCallback() {}

  // ---- Properties -----------------------------------------------------------
  // disabled, required, name, form, labels, validity, validationMessage,
  // willValidate and the validation methods come from FormControlMixin.

  /**
   * The code. Setting it keeps only the allowed characters, up to `length`, and fires no event.
   * @type {string}
   */
  get value() { return this.#value; }
  set value(v) { this.#setValue(v); }

  /**
   * Value restored by form.reset() (the `value` attribute).
   * @type {string}
   */
  get defaultValue() { return this.#defaultValue; }
  set defaultValue(v) { this.setAttribute('value', v ?? ''); }

  /**
   * Number of characters (1 to 12).
   * @type {number}
   * @default 6
   * @reflect
   */
  get length() {
    const n = parseInt(this.getAttribute('length') ?? '', 10);
    return Number.isFinite(n) ? Math.min(Math.max(n, 1), MAX_LENGTH) : DEFAULT_LENGTH;
  }
  set length(v) { this.setAttribute('length', String(v)); }

  /**
   * @type {'numeric' | 'alphanumeric'}
   * @default 'numeric'
   * @reflect
   */
  get mode() {
    return (this.getAttribute('mode') || '').toLowerCase() === 'alphanumeric' ? 'alphanumeric' : 'numeric';
  }
  set mode(v) { this.#reflect('mode', v); }

  /**
   * Regular expression for one character (e.g. "[0-9A-F]"), or "" for the characters of `mode`.
   * @type {string}
   * @reflect
   */
  get pattern() { return this.getAttribute('pattern') ?? ''; }
  set pattern(v) { this.#reflect('pattern', v); }

  /**
   * @type {boolean}
   * @default false
   * @reflect
   */
  get readOnly() { return this.hasAttribute('readonly'); }
  set readOnly(v) { this.toggleAttribute('readonly', Boolean(v)); }

  /**
   * @type {boolean}
   * @default false
   * @reflect
   */
  get masked() { return this.hasAttribute('masked'); }
  set masked(v) { this.toggleAttribute('masked', Boolean(v)); }

  /**
   * Boxes per group, with a separator between groups; 0 for no separator.
   * @type {number}
   * @default 0
   * @reflect
   */
  get groupSize() {
    const n = parseInt(this.getAttribute('group-size') ?? '', 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }
  set groupSize(v) {
    if (!v) this.removeAttribute('group-size');
    else this.setAttribute('group-size', String(v));
  }

  /**
   * @type {string}
   * @reflect
   */
  get placeholder() { return this.getAttribute('placeholder') ?? ''; }
  set placeholder(v) { this.#reflect('placeholder', v); }

  /**
   * @type {boolean}
   * @default false
   * @reflect
   */
  get autosubmit() { return this.hasAttribute('autosubmit'); }
  set autosubmit(v) { this.toggleAttribute('autosubmit', Boolean(v)); }

  /**
   * @type {string}
   * @default 'one-time-code'
   * @reflect
   */
  get autocomplete() { return this.getAttribute('autocomplete') || 'one-time-code'; }
  set autocomplete(v) { this.#reflect('autocomplete', v); }

  /**
   * True when every box is filled.
   * @type {boolean}
   */
  get complete() { return this.#value.length === this.length; }

  /** @type {'gc-otp-input'} */
  get type() { return 'gc-otp-input'; }

  /** Empties the field and focuses it. Fires no event. */
  clear() {
    this.#setValue('');
    this.focus();
  }

  /** Selects the whole code, as input.select(). */
  select() {
    this.#input.select();
    this.#render();
  }

  #reflect(name, v) {
    if (v == null || v === '') this.removeAttribute(name);
    else this.setAttribute(name, v);
  }

  // ---- Value ----------------------------------------------------------------

  #charTest() {
    const pattern = this.pattern;
    if (pattern) {
      try { return new RegExp(`^(?:${pattern})$`, 'u'); } catch { /* invalid: use the mode */ }
    }
    return MODES[this.mode];
  }

  /** Keeps the allowed characters of `text`, up to `length`. Full-width digits
   *  and letters (Japanese keyboards…) become ASCII through NFKC. */
  #clean(text) {
    const test = this.#charTest();
    const max = this.length;
    let out = '';
    for (const c of String(text ?? '').normalize('NFKC')) {
      // One UTF-16 unit per box, so that box i is value[i].
      if (c.length === 1 && test.test(c)) out += c;
      if (out.length === max) break;
    }
    return out;
  }

  /** Sets the value without event (property, attribute, reset). */
  #setValue(v) {
    this.#value = this.#clean(v);
    if (this.#input.value !== this.#value) this.#input.value = this.#value;
    this[sync]();
  }

  /** The user changed the value: refresh, fire the events, place the caret. */
  #commit(value, caret) {
    const changed = value !== this.#value;
    this.#value = value;
    if (this.#input.value !== value) this.#input.value = value;
    this.#selectBox(caret);
    this[sync]();
    if (!changed) return;
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    if (this.complete) {
      const go = this.dispatchEvent(new CustomEvent('complete', {
        bubbles: true, composed: true, cancelable: true, detail: { value },
      }));
      if (go && this.autosubmit && this.form && this.#value === value) this.form.requestSubmit();
    }
  }

  // ---- Caret ----------------------------------------------------------------
  // The caret is on one box: collapsed after the last character, or selecting
  // the character of the box the user went back to, so that typing replaces
  // it. When every box is filled, the caret after the last character shows
  // on the last box, and more typing is ignored, as with maxlength.

  #selectBox(index) {
    const input = this.#input;
    const len = this.#value.length;
    const i = Math.min(Math.max(index, 0), len);
    try {
      if (i < len) input.setSelectionRange(i, i + 1, 'forward');
      else input.setSelectionRange(i, i);
    } catch { /* not focusable yet */ }
    this.#render();
  }

  /** Index of the current box (start of the selection). */
  #caret() {
    return this.#input.selectionStart ?? this.#value.length;
  }

  // ---- User input -----------------------------------------------------------

  #onBeforeInput = (event) => {
    // Typed characters that are not allowed do nothing: no flicker.
    if (event.inputType !== 'insertText' || event.data == null) return;
    const input = this.#input;
    const full = this.complete && input.selectionStart === input.selectionEnd;
    if (full || !this.#clean(event.data)) event.preventDefault();
  };

  #onInput = (event) => {
    // Our own input event is fired by #commit, once the value is clean.
    event.stopPropagation();
    const input = this.#input;
    const raw = input.value;
    const caret = input.selectionStart ?? raw.length;
    const value = this.#clean(raw);
    // Characters kept before the caret: where the caret goes back.
    const at = value === raw ? caret : this.#clean(raw.slice(0, caret)).length;
    this.#commit(value, at);
  };

  #onPaste = (event) => {
    if (this.readOnly || this[isDisabled]()) return;
    event.preventDefault();
    const text = event.clipboardData?.getData('text') ?? '';
    const pasted = this.#clean(text);
    if (!pasted) return;
    let value;
    let caret;
    if (pasted.length === this.length) {
      // A whole code ("123 456", "Your code: 123-456"): replaces everything.
      value = pasted;
      caret = value.length;
    } else {
      const input = this.#input;
      const start = input.selectionStart ?? this.#value.length;
      const end = input.selectionEnd ?? start;
      value = this.#clean(this.#value.slice(0, start) + pasted + this.#value.slice(end));
      caret = Math.min(start + pasted.length, value.length);
    }
    this.#commit(value, caret);
  };

  #onKeyDown = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Enter') {
      // The real <input> is in the shadow root, outside the form: do the
      // implicit submission of a text field ourselves.
      if (this.form && !event.repeat) {
        event.preventDefault();
        this.form.requestSubmit();
      }
      return;
    }
    if (event.shiftKey) return; // keep the native selection keys
    const len = this.#value.length;
    let target;
    switch (event.key) {
      case 'ArrowLeft': target = this.#caret() - 1; break;
      case 'ArrowRight': target = this.#caret() + 1; break;
      case 'Home': case 'ArrowUp': case 'PageUp': target = 0; break;
      case 'End': case 'ArrowDown': case 'PageDown': target = len; break;
      default: return;
    }
    event.preventDefault();
    this.#selectBox(Math.max(target, 0));
  };

  /** A click goes to the box under the pointer (or the first empty one). */
  #onClick = (event) => {
    const input = this.#input;
    if (input.selectionEnd - input.selectionStart > 1) return; // the user dragged a selection
    const boxes = [...this.#boxes.querySelectorAll('.box')];
    let index = boxes.length - 1;
    for (let i = 0; i < boxes.length; i++) {
      const r = boxes[i].getBoundingClientRect();
      if (event.clientX < r.right + 4) { index = i; break; }
    }
    this.#selectBox(index);
  };

  #onFocus = () => {
    this.#valueAtFocus = this.#value;
    this.#updateName();
    this.#selectBox(this.#value.length);
  };

  #onBlur = () => {
    if (this.#value !== this.#valueAtFocus) {
      this.#touched = true;
      this[sync]();
      this.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      this.#render();
    }
  };

  // ---- Accessibility --------------------------------------------------------

  /** The real field is in the shadow root, where <label for> and aria-label of
   *  the element do not reach: give it the element's name. */
  #updateName() {
    const input = this.#input;
    let name = this.getAttribute('aria-label')?.trim();
    if (!name) {
      const ids = (this.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean);
      const root = /** @type {Document | ShadowRoot} */ (this.getRootNode());
      name = ids.map((id) => root.getElementById?.(id)?.textContent?.trim() ?? '').filter(Boolean).join(' ');
    }
    if (!name) {
      name = [...(this[internals].labels ?? [])].map((l) => l.textContent.trim()).filter(Boolean).join(' ');
    }
    input.setAttribute('aria-label', name || messages.get(this, 'label'));
    const numeric = !this.pattern && this.mode === 'numeric';
    this.#hint.textContent = messages.get(this, numeric ? 'hintDigits' : 'hintChars').replace('{n}', String(this.length));
  }

  [sync]() {
    const i = this[internals];
    const input = this.#input;
    const disabled = this[isDisabled]();
    const numeric = !this.pattern && this.mode === 'numeric';

    input.disabled = disabled;
    input.readOnly = this.readOnly;
    input.type = this.masked ? 'password' : 'text';
    input.inputMode = numeric ? 'numeric' : 'text';
    input.autocomplete = this.autocomplete;
    input.ariaRequired = this.required ? 'true' : null;
    this.#updateName();

    const value = this.#value;
    i.setFormValue(value);
    const n = String(this.length);
    const tooShort = value.length > 0 && value.length < this.length;
    const message = tooShort
      ? messages.get(this, numeric ? 'tooShortDigits' : 'tooShortChars').replace('{n}', n)
      : messages.get(this, 'valueMissing');
    this[applyValidity]({ valueMissing: this.required && !value, tooShort }, message, input);

    const invalid = this.#touched && !disabled && !i.validity.valid;
    input.ariaInvalid = invalid ? 'true' : null;
    setState(i, 'invalid', invalid);
    setState(i, 'complete', this.complete);
    setState(i, 'disabled', disabled);
    this.#render();
  }

  // ---- Rendering ------------------------------------------------------------

  #render() {
    const length = this.length;
    const group = this.groupSize;
    const layout = `${length}/${group}`;
    if (layout !== this.#renderedLayout) {
      this.#renderedLayout = layout;
      let html = '';
      for (let k = 0; k < length; k++) {
        if (group && k > 0 && k % group === 0) html += '<span class="separator" part="separator"></span>';
        html += '<span class="box" part="box"></span>';
      }
      this.#boxes.innerHTML = html;
    }

    const input = this.#input;
    const value = this.#value;
    const focused = this.shadowRoot.activeElement === input;
    const start = input.selectionStart ?? value.length;
    const end = input.selectionEnd ?? start;
    const placeholder = [...this.placeholder][0] ?? '';
    const boxes = this.#boxes.children;
    let k = 0;
    for (const box of boxes) {
      if (!box.classList.contains('box')) continue;
      const char = value[k] ?? '';
      const active = focused && (start === end ? k === Math.min(start, length - 1) : k >= start && k < end);
      const shown = char ? (this.masked ? MASK : char) : '';
      if (box.dataset.char !== shown || box.dataset.ph !== placeholder) {
        box.dataset.char = shown;
        box.dataset.ph = placeholder;
        box.replaceChildren();
        if (shown) box.textContent = shown;
        else if (placeholder) {
          const ph = document.createElement('span');
          ph.className = 'placeholder';
          ph.textContent = placeholder;
          box.append(ph);
        }
      }
      box.classList.toggle('filled', Boolean(char));
      box.classList.toggle('empty', !char);
      box.classList.toggle('active', active);
      box.setAttribute('part', `box${char ? ' box-filled' : ''}${active ? ' box-active' : ''}`);
      k++;
    }
  }
}

if (!customElements.get('gc-otp-input')) {
  customElements.define('gc-otp-input', OtpInput);
}
