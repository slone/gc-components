/**
 * Type definitions for <gc-copy-button>.
 * Importing "./gc-copy-button.js" also registers the element, so that
 * `document.querySelector('gc-copy-button')` is typed.
 */

export type CopyButtonIcon = 'end' | 'start' | 'none';

export interface CopyButtonMessages {
  /** Tooltip at rest, and first word of the accessible name. English: "Copy". */
  copy?: string;
  /** Tooltip and announcement after a copy. English: "Copied!". */
  copied?: string;
  /** Tooltip and announcement when the copy fails. English: "Copy failed". */
  failed?: string;
}

export interface CopySuccessDetail {
  /** The text put on the clipboard. */
  text: string;
}

export interface CopyErrorDetail {
  /** The text that could not be copied. */
  text: string;
  /** Why: usually a DOMException "NotAllowedError". */
  error: unknown;
}

export declare class CopyButton extends HTMLElement {
  static readonly observedAttributes: string[];

  /** Adds or overrides the built-in texts for a language (closest `lang` attribute, else the browser). */
  static registerMessages(lang: string, entries: CopyButtonMessages): void;

  /** Text to copy instead of the element's own text; null when the attribute is absent. */
  get value(): string | null;
  set value(value: string | null);

  /** Reflects the `for` attribute: id of the element to copy from. */
  get htmlFor(): string;
  set htmlFor(value: string | null);

  /** Reflects the `disabled` attribute. */
  get disabled(): boolean;
  set disabled(value: boolean);

  /** Position of the icon (reflects the `icon` attribute). */
  get icon(): CopyButtonIcon;
  set icon(value: CopyButtonIcon);

  /** How long, in ms, the "Copied!" feedback stays (reflects `feedback-duration`). Default 2000. */
  get feedbackDuration(): number;
  set feedbackDuration(value: number);

  /** The element named by `for`, if it exists. */
  readonly target: HTMLElement | null;

  /** The text that a copy would put on the clipboard right now. */
  readonly textToCopy: string;

  /**
   * Copies `textToCopy`, shows the feedback and fires `copy-success` or `copy-error`.
   * Call it during a user action (click, key press). Resolves to whether the text was copied.
   */
  copy(): Promise<boolean>;

  /** Refreshes the accessible name, texts and states (normally automatic). */
  requestUpdate(): void;

  addEventListener<K extends keyof CopyButtonEventMap>(type: K, listener: (this: CopyButton, ev: CopyButtonEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;
  removeEventListener<K extends keyof CopyButtonEventMap>(type: K, listener: (this: CopyButton, ev: CopyButtonEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
}

export interface CopyButtonEventMap extends HTMLElementEventMap {
  'copy-success': CustomEvent<CopySuccessDetail>;
  'copy-error': CustomEvent<CopyErrorDetail>;
}

declare global {
  interface HTMLElementTagNameMap {
    'gc-copy-button': CopyButton;
  }
  interface HTMLElementEventMap {
    'copy-success': CustomEvent<CopySuccessDetail>;
    'copy-error': CustomEvent<CopyErrorDetail>;
  }
}
