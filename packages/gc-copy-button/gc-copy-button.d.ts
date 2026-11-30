/**
 * Type definitions for <gc-copy-button>.
 * Importing "./gc-copy-button.js" also registers the element, so that
 * `document.querySelector('gc-copy-button')` is typed.
 */

export type CopyButtonIcon = 'end' | 'start' | 'none';
export type CopyButtonFormat = 'text' | 'html' | 'image' | 'svg';

export interface CopyButtonMessages {
  /** Tooltip at rest, and first word of the accessible name. English: "Copy". */
  copy?: string;
  /** Tooltip and announcement after a copy. English: "Copied!". */
  copied?: string;
  /** Tooltip and announcement when the copy fails. English: "Copy failed". */
  failed?: string;
  /** Accessible name of a masked button, after `copy`. English: "hidden value". */
  masked?: string;
  /** Accessible name of an image button without alt text, after `copy`. English: "image". */
  image?: string;
  /** Accessible name of an svg button without text, after `copy`. English: "SVG code". */
  svg?: string;
}

/** Detail of `copy-request`: change it in the listener, or call preventDefault() to cancel. */
export interface CopyRequestDetail {
  readonly format: CopyButtonFormat;
  /** The plain text about to be copied (the SVG code with format svg). */
  text: string;
  /** With format html: the HTML about to be copied. */
  html?: string;
  /** With format image: the element or URL the PNG is made from. */
  source?: HTMLImageElement | HTMLCanvasElement | SVGSVGElement | string | null;
}

export interface CopySuccessDetail {
  format: CopyButtonFormat;
  /** The plain text put on the clipboard ("" for an image, or its URL when it came from `value`). */
  text: string;
  /** With format html: the HTML put on the clipboard. */
  html?: string;
  /** With format image: the PNG put on the clipboard. */
  blob?: Blob;
}

export interface CopyErrorDetail {
  format: CopyButtonFormat;
  /** The plain text that could not be copied. */
  text: string;
  html?: string;
  /** Why: usually a DOMException "NotAllowedError". */
  error: unknown;
}

export declare class CopyButton extends HTMLElement {
  static readonly observedAttributes: string[];

  /** Adds or overrides the built-in texts for a language (closest `lang` attribute, else the browser). */
  static registerMessages(lang: string, entries: CopyButtonMessages): void;

  /** What to copy instead of the element's own content (text, HTML string or image URL); null when absent. */
  get value(): string | null;
  set value(value: string | null);

  /** Reflects the `for` attribute: id of the element to copy from. */
  get htmlFor(): string;
  set htmlFor(value: string | null);

  /** What goes on the clipboard (reflects `format`). Unknown values read as "text". */
  get format(): CopyButtonFormat;
  set format(value: CopyButtonFormat);

  /** Reflects the `masked` attribute: shows the first characters and bullets, copies the whole text. */
  get masked(): boolean;
  set masked(value: boolean);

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

  /** The plain text that a copy would put on the clipboard right now ("" with format image). */
  readonly textToCopy: string;

  /** The HTML that a copy with format html would put on the clipboard right now. */
  readonly htmlToCopy: string;

  /**
   * Fires `copy-request` (cancelable), copies (as set by `format`), shows the feedback and fires `copy-success` or `copy-error`.
   * Call it during a user action (click, key press). Resolves to whether the content was copied (false when disabled or canceled).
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
  'copy-request': CustomEvent<CopyRequestDetail>;
  'copy-success': CustomEvent<CopySuccessDetail>;
  'copy-error': CustomEvent<CopyErrorDetail>;
}

declare global {
  interface HTMLElementTagNameMap {
    'gc-copy-button': CopyButton;
  }
  interface HTMLElementEventMap {
    'copy-request': CustomEvent<CopyRequestDetail>;
    'copy-success': CustomEvent<CopySuccessDetail>;
    'copy-error': CustomEvent<CopyErrorDetail>;
  }
}
