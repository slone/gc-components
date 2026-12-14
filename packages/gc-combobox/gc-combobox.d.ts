/**
 * Type definitions for <gc-combobox>.
 * Importing "./gc-combobox.js" also registers the element, so that
 * `document.querySelector('gc-combobox')` is typed.
 */

export type ComboboxFilter = 'contains' | 'starts-with' | 'none';

/** An option, as read and set through the `options` property. */
export interface ComboboxOption {
  /** Value sent with the form. */
  value: string;
  /** Text shown in the list and in the field. Defaults to the value. */
  label: string;
  /** Shown, but cannot be chosen. */
  disabled?: boolean;
}

/** What `options` accepts: objects (`value` and `label` are converted to strings) or plain strings. */
export type ComboboxOptionInput =
  | string
  | number
  | { value?: string | number; label?: string; disabled?: boolean };

export interface ComboboxMessages {
  /** Announced when one option matches. English: "1 result". */
  resultsOne?: string;
  /** Announced when several options match; {n} is their number. English: "{n} results". */
  resultsOther?: string;
  /** Shown and announced when nothing matches. English: "No results". */
  noResults?: string;
  /** Shown while `loading` is set. English: "Loading…". */
  loading?: string;
  /** Message of valueMissing (required, no option chosen). English: "Please select an item in the list.". */
  valueMissing?: string;
  /** Message of valueMissing with allow-custom. English: "Please fill out this field.". */
  valueMissingCustom?: string;
}

export interface ComboboxSearchDetail {
  /** The text in the field. */
  query: string;
}

export declare class Combobox extends HTMLElement {
  static readonly formAssociated: true;
  static readonly observedAttributes: string[];

  /** Adds or overrides the built-in texts for a language (closest `lang` attribute, else the browser). */
  static registerMessages(lang: string, entries: ComboboxMessages): void;

  /** Value of the selected option ("" when none), or the text with allow-custom. Setting it fires no event. */
  get value(): string;
  set value(value: string);

  /** Value restored by form.reset(): the `value` attribute, else the first `<option selected>`. */
  get defaultValue(): string;
  set defaultValue(value: string);

  /** The options. Read from the `<option>` children unless an array was set; null goes back to the children. */
  get options(): ComboboxOption[];
  set options(value: ComboboxOptionInput[] | null);

  /** The text in the field. */
  readonly text: string;

  /** The selected option, or null. */
  readonly selectedOption: ComboboxOption | null;

  /** Text shown in the empty field (reflects `placeholder`). */
  get placeholder(): string;
  set placeholder(value: string);

  /** Accepts any text, not only the options (reflects `allow-custom`). */
  get allowCustom(): boolean;
  set allowCustom(value: boolean);

  /** How options are matched (reflects `filter`). Default "contains"; "none" lets the page filter. */
  get filter(): ComboboxFilter;
  set filter(value: ComboboxFilter);

  /** Milliseconds between the last keystroke and the `search` event (reflects `search-delay`). Default 300. */
  get searchDelay(): number;
  set searchDelay(value: number);

  /** Shows "Loading…" in the list (reflects `loading`). */
  get loading(): boolean;
  set loading(value: boolean);

  /** True while the list is shown; setting it opens or closes the list. */
  get open(): boolean;
  set open(value: boolean);

  get disabled(): boolean;
  set disabled(value: boolean);
  get required(): boolean;
  set required(value: boolean);
  get readOnly(): boolean;
  set readOnly(value: boolean);
  get name(): string;
  set name(value: string);

  readonly type: 'gc-combobox';
  readonly form: HTMLFormElement | null;
  readonly labels: NodeListOf<HTMLLabelElement>;
  readonly validity: ValidityState;
  readonly validationMessage: string;
  readonly willValidate: boolean;
  checkValidity(): boolean;
  reportValidity(): boolean;
  /** Sets a custom error; "" clears it. */
  setCustomValidity(message: string): void;

  /** Opens the list. */
  showPicker(): void;
  /** Empties the field (no value) and focuses it. Fires no event. */
  clear(): void;
  /** Selects the text of the field. */
  select(): void;

  addEventListener<K extends keyof ComboboxEventMap>(type: K, listener: (this: Combobox, ev: ComboboxEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;
  removeEventListener<K extends keyof ComboboxEventMap>(type: K, listener: (this: Combobox, ev: ComboboxEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
}

export interface ComboboxEventMap extends HTMLElementEventMap {
  /** The user typed; fired after `search-delay`. */
  search: CustomEvent<ComboboxSearchDetail>;
}

declare global {
  interface HTMLElementTagNameMap {
    'gc-combobox': Combobox;
  }
}
