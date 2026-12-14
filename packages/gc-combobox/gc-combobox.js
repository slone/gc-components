/**
 * <gc-combobox> — an accessible, dependency-free combobox: a text field with
 * a list of options that filters as the user types (autocomplete), built as a
 * native, form-associated Custom Element.
 *
 * Usage:
 *   <script type="module" src="./gc-combobox.js"></script>
 *   <label for="country">Country</label>
 *   <gc-combobox id="country" name="country" required>
 *     <option value="fr">France</option>
 *     <option value="be">Belgium</option>
 *   </gc-combobox>
 *
 * See README.md for the full documentation.
 *
 * Design: the <option> elements in the light DOM (or the `options` property)
 * are only data. The component renders its own listbox in the shadow root,
 * next to the real <input role="combobox">: aria-activedescendant and
 * aria-controls cannot point across a shadow boundary, so the field and its
 * options must live in the same tree. The listbox is a popover (top layer),
 * so no `overflow: hidden` ancestor can cut it.
 */

import { FormControlMixin, internals, sync, isDisabled, applyValidity } from '../gc-base/form-control.js';
import { upgradeProperties, setState } from '../gc-base/attributes.js';
import { createMessages } from '../gc-base/messages.js';

const STYLES = /* css */ `
:host {
  --_def-border: #8b8f98;
  --_def-bg: #ffffff;
  --_def-fg: #1b1d22;
  --_def-muted: #5a606b;
  --_def-focus: #0b57d0;
  --_def-error: #c62828;
  --_def-active-bg: #e8effc;
  --_def-popup-border: #d0d4db;
  --_def-shadow: 0 6px 20px rgb(0 0 0 / 0.14), 0 1px 3px rgb(0 0 0 / 0.1);

  --_radius: var(--combobox-radius, 0.375em);
  --_focus: var(--combobox-focus-color, var(--_def-focus));
  --_dur: var(--combobox-duration, 120ms);

  display: inline-block;
  box-sizing: border-box;
  width: 16em;
  max-width: 100%;
  vertical-align: middle;
  -webkit-tap-highlight-color: transparent;
}

@supports (color: light-dark(#000, #fff)) {
  :host {
    --_def-border: light-dark(#8b8f98, #6b7079);
    --_def-bg: light-dark(#ffffff, #1e2026);
    --_def-fg: light-dark(#1b1d22, #e6e8ec);
    --_def-muted: light-dark(#5a606b, #a3a9b5);
    --_def-focus: light-dark(#0b57d0, #a8c7fa);
    --_def-error: light-dark(#c62828, #ff8a80);
    --_def-active-bg: light-dark(#e8effc, #2c3a52);
    --_def-popup-border: light-dark(#d0d4db, #3a3f4a);
    --_def-shadow: light-dark(0 6px 20px rgb(0 0 0 / 0.14), 0 6px 20px rgb(0 0 0 / 0.5));
  }
}
@supports not (color: light-dark(#000, #fff)) {
  @media (prefers-color-scheme: dark) {
    :host {
      --_def-border: #6b7079;
      --_def-bg: #1e2026;
      --_def-fg: #e6e8ec;
      --_def-muted: #a3a9b5;
      --_def-focus: #a8c7fa;
      --_def-error: #ff8a80;
      --_def-active-bg: #2c3a52;
      --_def-popup-border: #3a3f4a;
      --_def-shadow: 0 6px 20px rgb(0 0 0 / 0.5);
    }
  }
}

:host([hidden]) { display: none; }

.field {
  position: relative;
  display: flex;
  align-items: center;
  box-sizing: border-box;
  width: 100%;
  border: var(--combobox-border, 1px solid var(--_def-border));
  border-radius: var(--_radius);
  background: var(--combobox-background, var(--_def-bg));
  color: var(--combobox-color, var(--_def-fg));
  transition: border-color var(--_dur) ease, box-shadow var(--_dur) ease;
}
.field:focus-within {
  border-color: var(--_focus);
  box-shadow: 0 0 0 1px var(--_focus);
}
:host(:state(invalid)) .field { border-color: var(--combobox-error-color, var(--_def-error)); }
:host(:state(invalid)) .field:focus-within { box-shadow: 0 0 0 1px var(--combobox-error-color, var(--_def-error)); }

input {
  all: unset;
  flex: 1 1 auto;
  min-width: 0;
  box-sizing: border-box;
  padding: var(--combobox-padding, 0.45em 0.6em);
  padding-inline-end: 0;
  /* At least 16 px, or iOS zooms the page in on focus. */
  font: inherit;
  font-size: max(16px, 1em);
  line-height: 1.4;
  color: inherit;
  cursor: text;
}
input::placeholder { color: var(--combobox-placeholder-color, var(--_def-muted)); opacity: 1; }
input:disabled { cursor: not-allowed; }

.toggle {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  align-self: stretch;
  width: 2em;
  color: var(--combobox-icon-color, var(--_def-muted));
  cursor: pointer;
}
.toggle svg {
  width: 1em;
  height: 1em;
  transition: rotate var(--_dur) ease;
}
:host(:state(open)) .toggle svg { rotate: 180deg; }
:host([readonly]) .toggle, :host(:state(disabled)) .toggle { cursor: inherit; opacity: 0.5; }

/* ---- The list ---- */

.popup {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  border: 1px solid var(--combobox-popup-border-color, var(--_def-popup-border));
  border-radius: var(--_radius);
  background: var(--combobox-popup-background, var(--_def-bg));
  color: var(--combobox-color, var(--_def-fg));
  box-shadow: var(--combobox-popup-shadow, var(--_def-shadow));
  font: inherit;
  overflow: hidden;
  flex-direction: column;
}
.popup[popover] {
  position: fixed;
  inset: auto;
  top: var(--_y, 0);
  left: var(--_x, 0);
  width: var(--_w, auto);
}
.popup[popover]:popover-open { display: flex; }
/* Without the Popover API: below the field, in the page. */
.popup:not([popover]) {
  position: absolute;
  z-index: 1000;
  top: calc(100% + 4px);
  left: -1px;
  right: -1px;
  display: none;
}
.popup:not([popover]).open { display: flex; }

[role="listbox"] {
  position: relative;
  max-height: min(var(--combobox-max-height, 18em), var(--_max, 18em));
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-block: 0.25em;
}
[role="listbox"]:empty { display: none; }

.option {
  display: flex;
  align-items: center;
  gap: 0.5em;
  padding: var(--combobox-option-padding, 0.4em 0.6em);
  cursor: pointer;
  user-select: none;
}
.option .label { flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere; }
.option .check {
  flex: none;
  width: 1em;
  height: 1em;
  visibility: hidden;
  color: var(--_focus);
}
.option.selected .check { visibility: visible; }
.option.active {
  background: var(--combobox-option-active-background, var(--_def-active-bg));
  outline: 1px solid transparent; /* visible in forced colors */
}
.option[aria-disabled="true"] { opacity: 0.5; cursor: not-allowed; }
mark {
  background: var(--combobox-mark-background, transparent);
  color: inherit;
  font-weight: var(--combobox-mark-font-weight, 700);
}

.message {
  padding: 0.5em 0.6em;
  color: var(--combobox-placeholder-color, var(--_def-muted));
  font-style: italic;
}
.message:empty { display: none; }

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

:host([disabled]), :host(:disabled) { opacity: 0.45; }

@media (prefers-reduced-motion: reduce) {
  .field, .toggle svg { transition: none; }
}

@media (forced-colors: active) {
  .field { border-color: CanvasText; }
  .field:focus-within { border-color: Highlight; box-shadow: 0 0 0 1px Highlight; }
  .popup { border-color: CanvasText; }
  .option.active { forced-color-adjust: none; background: Highlight; color: HighlightText; }
  .option.active .check { color: HighlightText; }
  .option[aria-disabled="true"] { color: GrayText; opacity: 1; }
  :host(:state(invalid)) .field { border-style: dashed; }
  :host([disabled]), :host(:disabled) { opacity: 1; color: GrayText; }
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
    resultsOne: '1 result',
    resultsOther: '{n} results',
    noResults: 'No results',
    loading: 'Loading…',
    valueMissing: 'Please select an item in the list.',
    valueMissingCustom: 'Please fill out this field.',
  },
  fr: {
    resultsOne: '1 résultat',
    resultsOther: '{n} résultats',
    noResults: 'Aucun résultat',
    loading: 'Chargement…',
    valueMissing: 'Veuillez sélectionner un élément dans la liste.',
    valueMissingCustom: 'Veuillez renseigner ce champ.',
  },
});

const FILTERS = ['contains', 'starts-with', 'none'];
const DEFAULT_SEARCH_DELAY = 300;
/** Delay before the number of results is announced, so that it is said once typing pauses. */
const ANNOUNCE_DELAY = 500;
const PAGE_STEP = 10;
const SUPPORTS_POPOVER = typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');
/** Global attributes that change the name or the texts of the inner field. */
const NAME_ATTRIBUTES = ['aria-label', 'aria-labelledby', 'lang'];

const CHEVRON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CHECK = '<svg class="check" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/**
 * Folds a text for matching: lower case, no accents ("Évelyne" → "evelyne").
 * Returns the folded text and, for each of its characters, the index of the
 * original character, to highlight the match in the original label.
 * @param {string} text
 */
function fold(text) {
  let folded = '';
  const map = [];
  let i = 0;
  for (const c of text) {
    const f = c.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    for (let k = 0; k < f.length; k++) map.push(i);
    folded += f;
    i += c.length;
  }
  map.push(i);
  return { folded, map };
}

/**
 * @typedef {{ value: string, label: string, disabled?: boolean }} ComboboxOption
 */

/**
 * An accessible, form-associated combobox: a text field with a list of
 * options that is filtered as the user types. Like a `<select>`, its value is
 * one of the options; with `allow-custom`, it can also be any text.
 *
 * @tag gc-combobox
 * @summary Text field with a filterable list of options (autocomplete), submitted with forms.
 *
 * @attr {string} value - Value of the selected option (or the text, with allow-custom). Also sets the default value used by form.reset().
 * @attr {string} name - Field name in the form.
 * @attr {string} placeholder - Text shown in the empty field.
 * @attr {boolean} disabled - Disables the field.
 * @attr {boolean} required - The form is invalid while no option is selected (no text, with allow-custom).
 * @attr {boolean} readonly - The value can be focused and copied, not changed. Property: readOnly.
 * @attr {boolean} allow-custom - Accepts any text, not only the options, like an input with a datalist.
 * @attr {'contains' | 'starts-with' | 'none'} filter - How options are matched against the text. "none" shows every option: the page filters them itself (remote search). Defaults to contains.
 * @attr {number} search-delay - Delay in milliseconds, after typing, before the search event. Defaults to 300.
 * @attr {boolean} loading - Shows "Loading…" in the list and marks it busy, while the page fetches options.
 *
 * @fires input - The value changed by a user action. Bubbles and is composed.
 * @fires change - The value changed by a user action: when an option is chosen, or when the field loses the focus (allow-custom). Bubbles.
 * @fires {CustomEvent<{ query: string }>} search - The user typed; fired after search-delay. Bubbles and is composed. Use it to load options from a server.
 * @fires {Event} toggle - The list opened or closed (see the `open` property). Does not bubble.
 *
 * @csspart field - The box around the text field and the arrow.
 * @csspart input - The text field.
 * @csspart toggle - The arrow that opens the list.
 * @csspart popup - The popup that holds the list and its message.
 * @csspart listbox - The list of options.
 * @csspart option - Each option. Also option-active (highlighted by the keyboard or the pointer), option-selected and option-disabled.
 * @csspart option-active - The highlighted option.
 * @csspart option-selected - The option that is the value.
 * @csspart option-disabled - An option that cannot be chosen.
 * @csspart mark - The part of an option label that matches the text.
 * @csspart check - The check mark of the selected option.
 * @csspart message - "No results" or "Loading…".
 *
 * @cssprop [--combobox-radius=0.375em] - Corner radius of the field and of the list.
 * @cssprop --combobox-border - Border of the field (shorthand).
 * @cssprop --combobox-background - Background of the field.
 * @cssprop --combobox-color - Text colour.
 * @cssprop [--combobox-padding=0.45em 0.6em] - Padding of the text field.
 * @cssprop --combobox-placeholder-color - Colour of the placeholder and of the list message.
 * @cssprop --combobox-icon-color - Colour of the arrow.
 * @cssprop --combobox-focus-color - Border colour of the focused field and colour of the check mark.
 * @cssprop --combobox-error-color - Border colour when the value is invalid, after the user left the field.
 * @cssprop --combobox-popup-background - Background of the list.
 * @cssprop --combobox-popup-border-color - Border colour of the list.
 * @cssprop --combobox-popup-shadow - Shadow of the list.
 * @cssprop [--combobox-max-height=18em] - Maximum height of the list.
 * @cssprop [--combobox-option-padding=0.4em 0.6em] - Padding of an option.
 * @cssprop --combobox-option-active-background - Background of the highlighted option.
 * @cssprop [--combobox-mark-background=transparent] - Background of the matching text.
 * @cssprop [--combobox-mark-font-weight=700] - Weight of the matching text.
 * @cssprop [--combobox-duration=120ms] - Animation duration.
 *
 * @cssstate open - The list is shown.
 * @cssstate invalid - The value is invalid and the user has left the field (or the form was submitted), like :user-invalid.
 * @cssstate disabled - The field is disabled (attribute or disabled fieldset).
 */
export class Combobox extends FormControlMixin(HTMLElement) {
  static observedAttributes = [
    'value', 'placeholder', 'disabled', 'required', 'readonly', 'allow-custom', 'filter', 'loading',
    ...NAME_ATTRIBUTES,
  ];

  /**
   * Adds or overrides the built-in texts for a language, e.g.
   * `Combobox.registerMessages('de', { noResults: 'Keine Treffer', resultsOther: '{n} Treffer' })`.
   * The language comes from the closest `lang` attribute, else the browser.
   * @param {string} lang
   * @param {{ resultsOne?: string, resultsOther?: string, noResults?: string, loading?: string, valueMissing?: string, valueMissingCustom?: string }} entries
   */
  static registerMessages(lang, entries) {
    messages.register(lang, entries);
  }

  /** @type {HTMLInputElement} */
  #input;
  /** @type {HTMLElement} */
  #field;
  /** @type {HTMLElement} */
  #popup;
  /** @type {HTMLElement} */
  #listbox;
  /** @type {HTMLElement} */
  #message;
  /** @type {HTMLElement} */
  #status;

  /** Options given by the `options` property; null: the <option> children. @type {ComboboxOption[] | null} */
  #ownOptions = null;
  /** Current options. @type {ComboboxOption[]} */
  #items = [];
  /** Options shown in the list, after filtering. @type {ComboboxOption[]} */
  #shown = [];
  /** Index in #shown of the highlighted option, or -1. */
  #active = -1;

  #value = '';
  /** Label of the value, shown in the field when it is not being edited. */
  #label = '';
  /** The value was set by the page or the user: the default value no longer applies. */
  #dirty = false;
  /** Text the list is filtered with; null while the field shows the label of the value. @type {string | null} */
  #query = null;
  #open = false;
  /** Value when the field got the focus, to fire `change` on blur (allow-custom). */
  #valueAtFocus = '';
  /** The user has left the field after a change, or the form was submitted: show errors. */
  #touched = false;
  #searchTimer = 0;
  #announceTimer = 0;
  #observer;
  #ids = 0;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open', delegatesFocus: true });
    root.adoptedStyleSheets = [getSheet()];
    root.innerHTML =
      '<div class="field" part="field">' +
        '<input part="input" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="listbox" ' +
          'autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done">' +
        `<span class="toggle" part="toggle" aria-hidden="true">${CHEVRON}</span>` +
      '</div>' +
      '<div class="popup" part="popup">' +
        '<div id="listbox" role="listbox" part="listbox" tabindex="-1"></div>' +
        '<div class="message" part="message"></div>' +
      '</div>' +
      '<span class="visually-hidden" role="status"></span>';
    this.#field = root.querySelector('.field');
    this.#input = root.querySelector('input');
    this.#popup = root.querySelector('.popup');
    this.#listbox = root.querySelector('[role="listbox"]');
    this.#message = root.querySelector('.message');
    this.#status = root.querySelector('[role="status"]');
    if (SUPPORTS_POPOVER) this.#popup.popover = 'manual';

    const input = this.#input;
    input.addEventListener('input', this.#onInput);
    input.addEventListener('change', (e) => e.stopPropagation()); // ours are fired by the component
    input.addEventListener('keydown', this.#onKeyDown);
    input.addEventListener('click', this.#onClick);
    input.addEventListener('focus', this.#onFocus);
    input.addEventListener('blur', this.#onBlur);
    root.querySelector('.toggle').addEventListener('pointerdown', this.#onTogglePointerDown);
    // Clicks in the list must not take the focus from the field.
    this.#popup.addEventListener('pointerdown', (e) => e.preventDefault());
    this.#popup.addEventListener('mousedown', (e) => e.preventDefault());
    this.#listbox.addEventListener('click', this.#onOptionClick);
    this.#listbox.addEventListener('pointermove', this.#onOptionHover);
    // A form submission that finds the value invalid shows the error state.
    this.addEventListener('invalid', () => { this.#touched = true; this[sync](); });

    this.#observer = new MutationObserver(() => this.#readOptions());
  }

  connectedCallback() {
    upgradeProperties(this, [
      'value', 'defaultValue', 'options', 'placeholder', 'disabled', 'required', 'readOnly',
      'allowCustom', 'filter', 'searchDelay', 'loading', 'name',
    ]);
    this.#observer.observe(this, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ['value', 'label', 'disabled', 'selected', 'hidden'],
    });
    this.#readOptions();
  }

  disconnectedCallback() {
    this.#observer.disconnect();
    this.#setOpen(false);
    clearTimeout(this.#searchTimer);
    clearTimeout(this.#announceTimer);
  }

  attributeChangedCallback(name, old, value) {
    switch (name) {
      case 'value':
        // As with <input value>: the attribute is the default value
        // (form.reset()); it also sets the current value, until the user
        // or the page changes it.
        if (!this.#dirty) this.#applyDefault();
        return;
      case 'allow-custom':
      case 'filter':
        if (old !== value) this.#refreshList();
        this[sync]();
        return;
      case 'loading':
        this.#renderList();
        this[sync]();
        return;
      case 'disabled':
      case 'readonly':
        if (this[isDisabled]() || this.readOnly) this.#setOpen(false);
        this[sync]();
        return;
      default:
        this[sync]();
    }
  }

  // ---- Forms ----------------------------------------------------------------

  formResetCallback() {
    this.#touched = false;
    this.#dirty = false;
    this.#setOpen(false);
    this.#applyDefault();
  }

  /** History navigation and autofill restore: value and label. */
  formStateRestoreCallback(state) {
    if (typeof state !== 'string') return;
    try {
      const [value, label] = JSON.parse(state);
      this.#dirty = true;
      this.#select(String(value ?? ''), typeof label === 'string' ? label : undefined);
    } catch { /* not ours */ }
  }

  // ---- Properties -----------------------------------------------------------
  // disabled, required, name, form, labels, validity, validationMessage,
  // willValidate and the validation methods come from FormControlMixin.

  /**
   * Value of the selected option ("" when none), or the text with allow-custom.
   * Setting it fires no event. A value that matches no option is kept (its
   * options may come later, from a server); the field then shows the value itself.
   * @type {string}
   */
  get value() { return this.#value; }
  set value(v) {
    this.#dirty = true;
    this.#select(String(v ?? ''));
  }

  /**
   * Value restored by form.reset(): the `value` attribute, else the value of
   * the first `<option selected>`.
   * @type {string}
   */
  get defaultValue() {
    if (this.hasAttribute('value')) return this.getAttribute('value') ?? '';
    return this.#items.find((o) => o.selected)?.value ?? '';
  }
  set defaultValue(v) { this.setAttribute('value', v ?? ''); }

  /**
   * The options, as `{ value, label, disabled }` objects. By default they are
   * read from the `<option>` children. Setting an array replaces them (the
   * children are then ignored); setting null goes back to the children.
   * @type {ComboboxOption[]}
   */
  get options() { return this.#items.map(({ value, label, disabled }) => ({ value, label, disabled })); }
  set options(list) {
    this.#ownOptions = list == null ? null : Array.from(list, (o) => {
      if (o == null || typeof o !== 'object') return { value: String(o ?? ''), label: String(o ?? ''), disabled: false };
      const value = String(o.value ?? o.label ?? '');
      return { value, label: String(o.label ?? value), disabled: Boolean(o.disabled) };
    });
    this.#readOptions();
  }

  /**
   * The text in the field (the label of the selected option, or what the user typed).
   * @type {string}
   */
  get text() { return this.#input.value; }

  /**
   * The selected option, or null (no value, or a value that matches no option).
   * @type {ComboboxOption | null}
   */
  get selectedOption() {
    const o = this.#find(this.#value);
    return o ? { value: o.value, label: o.label, disabled: Boolean(o.disabled) } : null;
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
  get readOnly() { return this.hasAttribute('readonly'); }
  set readOnly(v) { this.toggleAttribute('readonly', Boolean(v)); }

  /**
   * @type {boolean}
   * @default false
   * @reflect
   */
  get allowCustom() { return this.hasAttribute('allow-custom'); }
  set allowCustom(v) { this.toggleAttribute('allow-custom', Boolean(v)); }

  /**
   * @type {'contains' | 'starts-with' | 'none'}
   * @default 'contains'
   * @reflect
   */
  get filter() {
    const f = (this.getAttribute('filter') || '').toLowerCase();
    return /** @type {any} */ (FILTERS.includes(f) ? f : 'contains');
  }
  set filter(v) { this.#reflect('filter', v); }

  /**
   * Milliseconds between the last keystroke and the search event.
   * @type {number}
   * @default 300
   * @reflect
   */
  get searchDelay() {
    const n = parseInt(this.getAttribute('search-delay') ?? '', 10);
    return Number.isFinite(n) && n >= 0 ? n : DEFAULT_SEARCH_DELAY;
  }
  set searchDelay(v) { this.setAttribute('search-delay', String(v)); }

  /**
   * @type {boolean}
   * @default false
   * @reflect
   */
  get loading() { return this.hasAttribute('loading'); }
  set loading(v) { this.toggleAttribute('loading', Boolean(v)); }

  /**
   * True while the list is shown. Setting it opens or closes the list.
   * @type {boolean}
   */
  get open() { return this.#open; }
  set open(v) {
    if (v && (this[isDisabled]() || this.readOnly)) return;
    if (v) this.#refreshList();
    this.#setOpen(Boolean(v));
  }

  /** @type {'gc-combobox'} */
  get type() { return 'gc-combobox'; }

  /** Opens the list, as `<input>.showPicker()`. */
  showPicker() { this.open = true; }

  /** Empties the field (no value) and focuses it. Fires no event. */
  clear() {
    this.value = '';
    this.focus();
  }

  /** Selects the text of the field, as input.select(). */
  select() { this.#input.select(); }

  #reflect(name, v) {
    if (v == null || v === '') this.removeAttribute(name);
    else this.setAttribute(name, v);
  }

  // ---- Options --------------------------------------------------------------

  /** Reads the options (property or <option> children) and refreshes everything. */
  #readOptions() {
    if (this.#ownOptions) {
      this.#items = this.#ownOptions.map((o) => ({ ...o }));
    } else {
      this.#items = [...this.querySelectorAll('option')]
        .filter((o) => !o.hidden)
        .map((o) => ({
          value: o.value,
          label: o.label.trim() || o.value,
          disabled: o.disabled,
          selected: o.defaultSelected,
        }));
    }
    if (!this.#dirty && this.#query === null) {
      this.#applyDefault();
    } else {
      // The label of the value may only be known now (options loaded later).
      const o = this.#find(this.#value);
      if (o && o.label !== this.#label) {
        this.#label = o.label;
        if (this.#query === null) this.#input.value = o.label;
      }
      this[sync]();
    }
    this.#refreshList();
  }

  /** @param {string} value */
  #find(value) {
    return this.#items.find((o) => o.value === value);
  }

  #applyDefault() {
    this.#select(this.defaultValue);
  }

  /** Sets the value and shows its label in the field, without event. */
  #select(value, label) {
    this.#value = value;
    this.#label = label ?? this.#find(value)?.label ?? value;
    this.#query = null;
    if (this.#input.value !== this.#label) this.#input.value = this.#label;
    this[sync]();
    if (this.#open) this.#refreshList();
  }

  // ---- Filtering ------------------------------------------------------------

  /** Filters the options with the current text and re-renders the list. */
  #refreshList() {
    const query = this.#query;
    const mode = this.filter;
    const activeValue = this.#shown[this.#active]?.value;
    if (query === null || query === '' || mode === 'none') {
      this.#shown = this.#items.map((o) => ({ ...o, match: null }));
    } else {
      const q = fold(query).folded;
      this.#shown = [];
      for (const o of this.#items) {
        const { folded, map } = fold(o.label);
        const at = mode === 'starts-with' ? (folded.startsWith(q) ? 0 : -1) : folded.indexOf(q);
        if (at >= 0) this.#shown.push({ ...o, match: [map[at], map[at + q.length]] });
      }
    }
    // Keep the highlighted option if it is still shown; while the user types,
    // highlight the first option (Enter then chooses it), unless any text is accepted.
    let active = activeValue === undefined ? -1 : this.#shown.findIndex((o) => o.value === activeValue);
    if (active < 0 && query && !this.allowCustom) active = this.#firstEnabled(0, 1);
    this.#active = active;
    this.#renderList();
  }

  /** Index of the first enabled shown option from `start`, going `step`; -1 if none. */
  #firstEnabled(start, step) {
    for (let i = start; i >= 0 && i < this.#shown.length; i += step) {
      if (!this.#shown[i].disabled) return i;
    }
    return -1;
  }

  // ---- Opening and closing --------------------------------------------------

  #setOpen(open) {
    if (open === this.#open) return;
    this.#open = open;
    const popup = this.#popup;
    if (open) {
      popup.classList.add('open');
      if (SUPPORTS_POPOVER) {
        try { popup.showPopover(); } catch { /* not connected */ }
        this.#place();
        window.addEventListener('scroll', this.#place, { capture: true, passive: true });
        window.addEventListener('resize', this.#place, { passive: true });
      }
      this.#scrollToActive();
    } else {
      popup.classList.remove('open');
      if (SUPPORTS_POPOVER) {
        try { popup.hidePopover(); } catch { /* already hidden */ }
        window.removeEventListener('scroll', this.#place, { capture: true });
        window.removeEventListener('resize', this.#place);
      }
      this.#active = -1;
      clearTimeout(this.#announceTimer);
      this.#status.textContent = '';
    }
    this.#renderActive();
    this[sync]();
    this.dispatchEvent(new Event('toggle'));
  }

  /** Places the list below the field, or above when there is more room there. */
  #place = (event) => {
    if (!this.#open || !SUPPORTS_POPOVER) return;
    // Scrolling inside the list itself does not move the field.
    if (event?.type === 'scroll' && event.composedPath?.()[0] === this.#listbox) return;
    const popup = this.#popup;
    const r = this.#field.getBoundingClientRect();
    const gap = 4;
    const margin = 8;
    const viewportW = document.documentElement.clientWidth || window.innerWidth;
    const viewportH = document.documentElement.clientHeight || window.innerHeight;
    const below = viewportH - r.bottom - gap - margin;
    const above = r.top - gap - margin;
    // Natural height of the list, without the room limit.
    popup.style.setProperty('--_max', '100vh');
    popup.style.setProperty('--_w', `${r.width}px`);
    const natural = popup.getBoundingClientRect().height;
    const up = natural > below && above > below;
    const room = Math.max(up ? above : below, 0);
    const chrome = natural - this.#listbox.getBoundingClientRect().height;
    popup.style.setProperty('--_max', `${Math.max(room - chrome, 48)}px`);
    const height = Math.min(natural, popup.getBoundingClientRect().height);
    const width = popup.getBoundingClientRect().width;
    const x = Math.min(Math.max(margin, r.left), Math.max(margin, viewportW - width - margin));
    const y = up ? r.top - gap - height : r.bottom + gap;
    popup.style.setProperty('--_x', `${x}px`);
    popup.style.setProperty('--_y', `${y}px`);
    popup.classList.toggle('above', up);
  };

  // ---- User input -----------------------------------------------------------

  #onInput = (event) => {
    // Our own input event is fired below, or when an option is chosen.
    event.stopPropagation();
    if (this.readOnly) return;
    const text = this.#input.value;
    this.#query = text;
    this.#refreshList();
    this.#setOpen(true);
    this.#announce();

    if (this.allowCustom) {
      // The value follows the text; an exact label match gives the option's value.
      const next = this.#exactMatch(text)?.value ?? text;
      if (next !== this.#value) {
        this.#value = next;
        this.#label = text;
        this.#dirty = true;
        this[sync]();
        this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      }
    }

    clearTimeout(this.#searchTimer);
    this.#searchTimer = setTimeout(() => {
      this.dispatchEvent(new CustomEvent('search', { bubbles: true, composed: true, detail: { query: text } }));
    }, this.searchDelay);
  };

  /** The enabled option whose label is the text (case and accents ignored). */
  #exactMatch(text) {
    const t = fold(text.trim()).folded;
    if (!t) return undefined;
    return this.#items.find((o) => !o.disabled && fold(o.label).folded === t);
  }

  /** The user chose an option, or typed a value: set it, fire the events. */
  #choose(value, label) {
    const changed = value !== this.#value;
    this.#dirty = true;
    this.#select(value, label);
    if (!changed) return;
    this.#touched = true;
    this[sync]();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    // allow-custom: change is fired on blur, as with a text field.
    if (!this.allowCustom) this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /** Chooses the shown option at `index`, closes the list, puts the caret at the end. */
  #chooseShown(index) {
    const o = this.#shown[index];
    if (!o || o.disabled) return;
    this.#choose(o.value, o.label);
    this.#setOpen(false);
    const end = this.#input.value.length;
    try { this.#input.setSelectionRange(end, end); } catch { /* not focused */ }
  }

  /**
   * Ends an edit (blur, Enter, Tab): the typed text becomes a value, or is
   * dropped. `acceptActive`: the highlighted option wins over the text.
   */
  #commitText(acceptActive) {
    if (this.#query === null) return;
    const text = this.#query;
    if (acceptActive && this.#active >= 0) {
      this.#chooseShown(this.#active);
      return;
    }
    if (this.allowCustom) {
      const o = this.#exactMatch(text);
      this.#choose(o ? o.value : text, o ? o.label : text);
      return;
    }
    if (!text.trim()) {
      this.#choose('', '');
      return;
    }
    const o = this.#exactMatch(text);
    if (o) this.#choose(o.value, o.label);
    // Strict: a text that is no option goes back to the label of the value.
    else this.#select(this.#value, this.#label);
  }

  #onKeyDown = (event) => {
    if (event.ctrlKey || event.metaKey || event.isComposing) return;
    const open = this.#open;
    const editable = !this.readOnly && !this[isDisabled]();
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        if (!editable) return;
        event.preventDefault();
        const down = event.key === 'ArrowDown';
        if (event.altKey) {
          if (down) this.open = true;
          else if (open) {
            if (this.#active >= 0) this.#chooseShown(this.#active);
            else this.#setOpen(false);
          }
          return;
        }
        if (!open) {
          this.open = true;
          // Start on the selected option, else on the first (down) or the last (up).
          const selected = this.#shown.findIndex((o) => o.value === this.#value && !o.disabled);
          this.#setActive(selected >= 0 ? selected : down
            ? this.#firstEnabled(0, 1) : this.#firstEnabled(this.#shown.length - 1, -1));
          return;
        }
        this.#move(down ? 1 : -1, true);
        return;
      }
      case 'PageDown':
      case 'PageUp':
        if (!open) return;
        event.preventDefault();
        this.#move(event.key === 'PageDown' ? PAGE_STEP : -PAGE_STEP, false);
        return;
      case 'Home':
      case 'End':
        // In the field, Home and End move the caret, as in any text field.
        return;
      case 'Enter': {
        if (event.altKey || event.shiftKey) return;
        if (open && this.#active >= 0) {
          event.preventDefault();
          this.#chooseShown(this.#active);
          return;
        }
        if (open) {
          event.preventDefault();
          this.#commitText(false);
          this.#setOpen(false);
          return;
        }
        this.#commitText(false);
        // The real <input> is in the shadow root, outside the form: do the
        // implicit submission of a text field ourselves.
        if (this.form && !event.repeat) {
          event.preventDefault();
          this.form.requestSubmit();
        }
        return;
      }
      case 'Escape':
        if (open) {
          event.preventDefault();
          // Close; in strict mode, the typed text goes back to the value's label.
          if (!this.allowCustom && this.#query !== null) this.#select(this.#value, this.#label);
          this.#setOpen(false);
        } else if (editable && this.#input.value) {
          // Second Escape: clear the field, as a search field does.
          event.preventDefault();
          this.#choose('', '');
        }
        return;
      case 'Tab':
        // Leaving the field accepts the option highlighted while typing.
        if (open) this.#commitText(!this.allowCustom);
        return;
      default:
    }
  };

  /** Moves the highlight by `delta` enabled options; `wrap`: from the end to the start. */
  #move(delta, wrap) {
    const n = this.#shown.length;
    if (!n) return;
    const step = Math.sign(delta);
    let i = this.#active;
    if (i < 0) {
      this.#setActive(step > 0 ? this.#firstEnabled(0, 1) : this.#firstEnabled(n - 1, -1));
      return;
    }
    let target = i;
    for (let moved = 0; moved < Math.abs(delta);) {
      i += step;
      if (i < 0 || i >= n) {
        if (!wrap) break;
        i = (i + n) % n;
      }
      if (i === this.#active) break; // went round
      if (!this.#shown[i].disabled) { target = i; moved++; }
    }
    this.#setActive(target);
  }

  #setActive(index) {
    this.#active = index;
    this.#renderActive();
    this.#scrollToActive();
  }

  #onClick = () => {
    if (this.readOnly || this[isDisabled]()) return;
    if (!this.#open) this.open = true;
  };

  #onTogglePointerDown = (event) => {
    event.preventDefault();
    if (this.readOnly || this[isDisabled]()) return;
    this.#input.focus();
    this.open = !this.#open;
  };

  #onOptionClick = (event) => {
    const el = /** @type {Element} */ (event.target).closest('[role="option"]');
    if (!el) return;
    this.#chooseShown(Number(el.dataset.index));
    this.#input.focus();
  };

  #onOptionHover = (event) => {
    const el = /** @type {Element} */ (event.target).closest('[role="option"]');
    if (!el) return;
    const index = Number(el.dataset.index);
    if (index !== this.#active && !this.#shown[index]?.disabled) {
      this.#active = index;
      this.#renderActive();
    }
  };

  #onFocus = () => {
    this.#valueAtFocus = this.#value;
    this.#updateName();
  };

  #onBlur = () => {
    // Leaving the page or the window keeps the edit as it is.
    if (this.shadowRoot.activeElement === this.#input) return;
    this.#commitText(false);
    this.#setOpen(false);
    if (this.#value !== this.#valueAtFocus) {
      this.#touched = true;
      this[sync]();
      if (this.allowCustom) this.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  // ---- Accessibility --------------------------------------------------------

  /** Announces the number of results once typing pauses. */
  #announce() {
    clearTimeout(this.#announceTimer);
    this.#announceTimer = setTimeout(() => {
      if (!this.#open || this.loading) return;
      const n = this.#shown.length;
      this.#status.textContent = n === 0 ? messages.get(this, 'noResults')
        : messages.get(this, n === 1 ? 'resultsOne' : 'resultsOther').replace('{n}', String(n));
    }, ANNOUNCE_DELAY);
  }

  /** The real field is in the shadow root, where <label for> and aria-label of
   *  the element do not reach: give it the element's name. */
  #updateName() {
    let name = this.getAttribute('aria-label')?.trim();
    if (!name) {
      const ids = (this.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean);
      const root = /** @type {Document | ShadowRoot} */ (this.getRootNode());
      name = ids.map((id) => root.getElementById?.(id)?.textContent?.trim() ?? '').filter(Boolean).join(' ');
    }
    if (!name) {
      name = [...(this[internals].labels ?? [])].map((l) => l.textContent.trim()).filter(Boolean).join(' ');
    }
    for (const el of [this.#input, this.#listbox]) {
      if (name) el.setAttribute('aria-label', name);
      else el.removeAttribute('aria-label');
    }
  }

  [sync]() {
    const i = this[internals];
    const input = this.#input;
    const disabled = this[isDisabled]();

    input.disabled = disabled;
    input.readOnly = this.readOnly;
    input.placeholder = this.placeholder;
    input.ariaRequired = this.required ? 'true' : null;
    input.setAttribute('aria-expanded', String(this.#open));
    this.#listbox.ariaBusy = this.loading ? 'true' : null;
    this.#updateName();

    const value = this.#value;
    i.setFormValue(value, JSON.stringify([value, this.#label]));
    const missing = this.required && !value;
    const message = messages.get(this, this.allowCustom ? 'valueMissingCustom' : 'valueMissing');
    this[applyValidity](missing, message, input);

    const invalid = this.#touched && !disabled && !i.validity.valid;
    input.ariaInvalid = invalid ? 'true' : null;
    setState(i, 'invalid', invalid);
    setState(i, 'open', this.#open);
    setState(i, 'disabled', disabled);
  }

  // ---- Rendering ------------------------------------------------------------

  #renderList() {
    const list = this.#listbox;
    const prefix = `o${++this.#ids}-`;
    const fragment = document.createDocumentFragment();
    this.#shown.forEach((o, index) => {
      const el = document.createElement('div');
      el.id = prefix + index;
      el.className = 'option';
      el.setAttribute('role', 'option');
      el.dataset.index = String(index);
      if (o.disabled) el.setAttribute('aria-disabled', 'true');
      const label = document.createElement('span');
      label.className = 'label';
      if (o.match) {
        const [start, end] = o.match;
        const mark = document.createElement('mark');
        mark.setAttribute('part', 'mark');
        mark.textContent = o.label.slice(start, end);
        label.append(o.label.slice(0, start), mark, o.label.slice(end));
      } else {
        label.textContent = o.label;
      }
      el.append(label);
      el.insertAdjacentHTML('beforeend', CHECK);
      el.lastElementChild.setAttribute('part', 'check');
      fragment.append(el);
    });
    list.replaceChildren(fragment);

    let message = '';
    if (this.loading) message = messages.get(this, 'loading');
    else if (!this.#shown.length && !(this.allowCustom && this.#query)) message = messages.get(this, 'noResults');
    this.#message.textContent = message;
    this.#renderActive();
    if (this.#open) {
      this.#place();
      this.#scrollToActive();
    }
  }

  /** Refreshes aria-activedescendant and the selected / highlighted marks. */
  #renderActive() {
    const active = this.#open ? this.#active : -1;
    let activeId = '';
    for (const el of /** @type {HTMLCollectionOf<HTMLElement>} */ (this.#listbox.children)) {
      const index = Number(el.dataset.index);
      const o = this.#shown[index];
      const isActive = index === active;
      const isSelected = o.value === this.#value;
      el.classList.toggle('active', isActive);
      el.classList.toggle('selected', isSelected);
      // In a combobox, aria-selected marks the option the keyboard is on (ARIA 1.2 pattern).
      el.setAttribute('aria-selected', String(isActive));
      el.setAttribute('part', `option${isActive ? ' option-active' : ''}${isSelected ? ' option-selected' : ''}${o.disabled ? ' option-disabled' : ''}`);
      if (isActive) activeId = el.id;
    }
    if (activeId) this.#input.setAttribute('aria-activedescendant', activeId);
    else this.#input.removeAttribute('aria-activedescendant');
  }

  #scrollToActive() {
    if (!this.#open || this.#active < 0) return;
    const el = /** @type {HTMLElement | undefined} */ (this.#listbox.children[this.#active]);
    if (!el) return;
    const list = this.#listbox;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  }
}

if (!customElements.get('gc-combobox')) {
  customElements.define('gc-combobox', Combobox);
}
