/**
 * Type definitions for <gc-otp-input>.
 * Importing "./gc-otp-input.js" also registers the element, so that
 * `document.querySelector('gc-otp-input')` is typed.
 */

export type OtpInputMode = 'numeric' | 'alphanumeric';

export interface OtpInputMessages {
  /** Default accessible name, when the element has no label. English: "Verification code". */
  label?: string;
  /** Description of a numeric code; {n} is the length. English: "{n}-digit code". */
  hintDigits?: string;
  /** Description of any other code. English: "{n}-character code". */
  hintChars?: string;
  /** Message of valueMissing (required and empty). English: "Please enter the code.". */
  valueMissing?: string;
  /** Message of tooShort, numeric code. English: "Please enter all {n} digits of the code.". */
  tooShortDigits?: string;
  /** Message of tooShort, other codes. English: "Please enter all {n} characters of the code.". */
  tooShortChars?: string;
}

export interface OtpCompleteDetail {
  /** The complete code. */
  value: string;
}

export declare class OtpInput extends HTMLElement {
  static readonly formAssociated: true;
  static readonly observedAttributes: string[];

  /** Adds or overrides the built-in texts for a language (closest `lang` attribute, else the browser). */
  static registerMessages(lang: string, entries: OtpInputMessages): void;

  /** The code. Setting it keeps only the allowed characters, up to `length`, and fires no event. */
  get value(): string;
  set value(value: string);

  /** Value restored by form.reset() (reflects the `value` attribute). */
  get defaultValue(): string;
  set defaultValue(value: string);

  /** Number of characters, 1 to 12 (reflects `length`). Default 6. */
  get length(): number;
  set length(value: number);

  /** Allowed characters and on-screen keyboard (reflects `mode`). Default "numeric". */
  get mode(): OtpInputMode;
  set mode(value: OtpInputMode);

  /** Regular expression that one character must match, e.g. "[0-9A-F]" (reflects `pattern`). Overrides `mode`'s characters. */
  get pattern(): string;
  set pattern(value: string);

  /** Shows bullets instead of the characters (reflects `masked`). */
  get masked(): boolean;
  set masked(value: boolean);

  /** Boxes per group, with a separator between groups; 0 for none (reflects `group-size`). */
  get groupSize(): number;
  set groupSize(value: number);

  /** Character shown in the empty boxes (reflects `placeholder`). */
  get placeholder(): string;
  set placeholder(value: string);

  /** Submits the form as soon as the code is complete (reflects `autosubmit`). */
  get autosubmit(): boolean;
  set autosubmit(value: boolean);

  /** Autofill hint of the field (reflects `autocomplete`). Default "one-time-code". */
  get autocomplete(): AutoFill;
  set autocomplete(value: AutoFill);

  /** True when every box is filled. */
  readonly complete: boolean;

  get disabled(): boolean;
  set disabled(value: boolean);
  get required(): boolean;
  set required(value: boolean);
  get readOnly(): boolean;
  set readOnly(value: boolean);
  get name(): string;
  set name(value: string);

  readonly type: 'gc-otp-input';
  readonly form: HTMLFormElement | null;
  readonly labels: NodeListOf<HTMLLabelElement>;
  readonly validity: ValidityState;
  readonly validationMessage: string;
  readonly willValidate: boolean;
  checkValidity(): boolean;
  reportValidity(): boolean;
  /** Sets a custom error, such as "Incorrect code" from the server; "" clears it. */
  setCustomValidity(message: string): void;

  /** Empties the field and focuses it. Fires no event. */
  clear(): void;
  /** Selects the whole code. */
  select(): void;

  addEventListener<K extends keyof OtpInputEventMap>(type: K, listener: (this: OtpInput, ev: OtpInputEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;
  removeEventListener<K extends keyof OtpInputEventMap>(type: K, listener: (this: OtpInput, ev: OtpInputEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
}

export interface OtpInputEventMap extends HTMLElementEventMap {
  /** The user filled the last box. Cancelable: preventDefault() stops autosubmit. */
  complete: CustomEvent<OtpCompleteDetail>;
}

declare global {
  interface HTMLElementTagNameMap {
    'gc-otp-input': OtpInput;
  }
}
