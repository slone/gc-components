# `<gc-copy-button>`

**English** · [Français](README.fr.md)

A button that copies a text to the clipboard in one click: a native Custom Element (the `gc-` prefix avoids name clashes with other libraries), with no framework or dependency, accessible, with visual and spoken feedback. It is part of the [gc-components](https://github.com/slone/gc-components) family, with [`<gc-toggle-switch>`](../gc-toggle-switch/) and [`<gc-segmented-control>`](../gc-segmented-control/), and follows the same conventions.

By default it blends into the text: a dotted underline and a small "copy" icon (two overlapping sheets). On hover or keyboard focus, a tooltip says "Copy"; after a click, the icon turns into a check mark and the tooltip says "Copied!". It can also copy formatted HTML or an image, and mask a secret while copying it whole.

![Preview of the demo page: codes, e-mail address and colours with their copy icon, an API key field, a code block and styled variants](docs/preview.png)

**Live demo:** <https://slone.github.io/gc-components/gc-copy-button/> (source: [`demo.html`](demo.html), in English and French).

## Installation

With npm and a bundler:

```sh
npm install gc-copy-button
```

```js
import 'gc-copy-button';
```

From the jsDelivr CDN (pin a version in production):

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/gc-copy-button@0.1.0/gc-copy-button.js"></script>
```

Without npm, there is nothing to build. Copy `gc-copy-button.js` from the npm package (or jsDelivr) into your project and import it as an ES module:

```html
<script type="module" src="./gc-copy-button.js"></script>
```

or, from another module:

```js
import { CopyButton } from './gc-copy-button.js';
```

The module defines `<gc-copy-button>` only once, even if the file is imported several times.

## Usage

```html
<!-- Copies its own text -->
<p>Your order number is <gc-copy-button>FR-2026-11-4821</gc-copy-button>.</p>

<!-- Copies another text than the one shown -->
<gc-copy-button value="https://example.com/invite/7Gk2pQ">Copy the invitation link</gc-copy-button>

<!-- Copies the current value of a field, or the text of an element (by id) -->
<input id="api-key" value="sk_live_51HxQ2e">
<gc-copy-button for="api-key" aria-label="Copy the API key"></gc-copy-button>

<pre id="install"><code>npm install gc-copy-button</code></pre>
<gc-copy-button for="install" aria-label="Copy the command"></gc-copy-button>
```

What is copied, in this order:

1. the `value` attribute, if present;
2. else, with `for="id"`, the element with that id in the same document or shadow root: the **value** of an `<input>`, `<textarea>`, `<select>`, `<output>` or form-associated custom element, the **text content** (trimmed) of any other element;
3. else the element's own text content, trimmed.

Without text, the element shows only the icon, with a 24 × 24 px target: give it an `aria-label`.

### Formats: text, HTML, image, SVG

`format` sets what goes on the clipboard:

| `format` | Clipboard | Source |
|---|---|---|
| `text` (default) | plain text | as above |
| `html` | HTML **and** a plain-text version: pasting into a mail or a word processor keeps bold, links and tables; pasting into a plain field gives clean text | the element's own content, the content of the element named by `for` (or of a `<template>`), or an HTML string in `value` |
| `image` | a PNG image | an `<img>`, `<canvas>` or `<svg>` inside the element or named by `for` (or its first descendant of these types), or an image URL in `value` |
| `svg` | the **source code** of an SVG, as text (and as `image/svg+xml` where the browser accepts it, so design tools paste it as an image) | an `<svg>` inside the element or named by `for` (or inside it), or SVG code in `value`; the `xmlns` namespace is added so the code works as a standalone `.svg` file |

```html
<div id="card"><strong>Ada Lovelace</strong><br><a href="https://example.com/ada">example.com/ada</a></div>
<gc-copy-button format="html" for="card">Copy the card</gc-copy-button>

<canvas id="chart" width="480" height="240"></canvas>
<gc-copy-button format="image" for="chart" aria-label="Copy the chart"></gc-copy-button>

<gc-copy-button format="image"><img src="logo.png" alt="Our logo"></gc-copy-button>

<gc-copy-button format="svg" for="logo">Copy the SVG code</gc-copy-button>
```

Images are always copied as PNG, the only image type all browsers accept in the clipboard (current Chrome, Edge, Safari and Firefox): JPEG, WebP, SVG and canvases are redrawn. An `<svg>` is drawn at twice its displayed size, with its `currentColor`; styles from the page's stylesheets are not carried over, so style it with attributes. An image from another origin must be served with CORS (`crossorigin` attribute on the `<img>`), or the browser forbids reading it. There is no fallback for images: without `ClipboardItem` (old browsers, plain-HTTP pages), the button shows the error state. HTML does have a fallback.

### Masked values

`masked` shows the first 4 characters followed by bullets (`sk_l••••••••`) instead of the text; `masked="2"` shows 2. The full text is still copied. Screen readers hear "Copy hidden value", never the secret. The text stays in the page's DOM: this hides it from people looking at the screen, it is not a protection.

```html
<gc-copy-button masked>sk_live_51HxQ2eLkd93ZpQ</gc-copy-button>
```

## Attributes

| Attribute | Type | Default | Description |
|---|---|---|---|
| `value` | string | — | What to copy instead of the element's own content: a text, an HTML string (`format="html"`), an image URL (`format="image"`) or SVG code (`format="svg"`). |
| `for` | id | — | Copies from that element: a form field's value, else its text, HTML or image. |
| `format` | `text` \| `html` \| `image` \| `svg` | `text` | What goes on the clipboard (see [Formats](#formats-text-html-image-svg)). |
| `masked` | boolean (or a number) | `false` | Shows the first 4 (or that number of) characters and bullets instead of the text. |
| `disabled` | boolean | `false` | Cannot be used; not focusable. |
| `icon` | `end` \| `start` \| `none` | `end` | Position of the icon, or no icon. |
| `feedback-duration` | number (ms) | `2000` | How long the "Copied!" feedback stays. |
| `aria-label` | string | — | Replaces the default accessible name (see [Accessibility](#accessibility)). |

## JavaScript properties and methods

| Member | Description |
|---|---|
| `value` | Reflects `value` (`null` when absent). |
| `htmlFor` | Reflects `for`, as `<label>.htmlFor`. |
| `disabled`, `icon`, `feedbackDuration` | Reflect the attributes. |
| `target` (read-only) | The element named by `for`, or `null`. |
| `format`, `masked` | Reflect the attributes. |
| `textToCopy` (read-only) | The plain text a copy would put on the clipboard now (the plain-text version with `html`, `""` with `image`). |
| `htmlToCopy` (read-only) | The HTML a copy with `format="html"` would put on the clipboard now. |
| `copy()` | Fires `copy-request`, copies, shows the feedback, fires `copy-success` or `copy-error`. Returns a `Promise<boolean>` (`false` when disabled or canceled). Browsers only allow it during a user action (in a `click` or `keydown` handler). |
| `CopyButton.registerMessages(lang, { copy, copied, failed, masked, image, svg })` | Adds or overrides the texts for a language. |

```js
// German texts, for every button of the page in lang="de"
customElements.get('gc-copy-button').registerMessages('de', {
  copy: 'Kopieren', copied: 'Kopiert!', failed: 'Kopieren fehlgeschlagen',
});
```

## Events

All bubble and are composed (they cross shadow roots).

| Event | `detail` | When |
|---|---|---|
| `copy-request` | `{ format, text, html?, source? }` | Just before the copy. **Cancelable**: `preventDefault()` cancels it (no copy, no feedback, no other event). Listeners may change `detail.text`, `detail.html` (format html) or `detail.source` (format image: an element or a URL). |
| `copy-success` | `{ format, text, html?, blob? }` | The content is on the clipboard. `html` with `format="html"`, `blob` (the PNG) with `format="image"`. |
| `copy-error` | `{ format, text, error }` | The browser refused (no permission, no user action, no clipboard, image not loaded or from another origin without CORS). |

```js
document.addEventListener('copy-success', (e) => analytics.track('copy', { text: e.detail.text }));

// Add a tracking parameter to copied links, or refuse the copy
share.addEventListener('copy-request', (e) => {
  if (!user.signedIn) return e.preventDefault();
  e.detail.text += '?ref=share';
});
```

`copy-request` is dispatched synchronously: change the detail in the listener itself, not after an `await` (the browser only allows the copy during the user's action).

## Look and customisation

### CSS custom properties

| Property | Default | Role |
|---|---|---|
| `--copy-underline` | `underline dotted 1px` (65 % of the text colour) | Text decoration of the text (`text-decoration` shorthand); `none` to remove it. |
| `--copy-underline-hover` | `underline solid 1px` | Text decoration on hover and keyboard focus. |
| `--copy-underline-offset` | `0.2em` | Distance between the text and its underline. |
| `--copy-icon-size` | `0.9em` | Size of the icon. |
| `--copy-icon-gap` | `0.3em` | Space between the text and the icon. |
| `--copy-icon-color` | text colour | Colour of the icon at rest. |
| `--copy-hover-color` | text colour | Text and icon colour on hover. |
| `--copy-success-color` | green `#1a7f37` / `#3fb950` | Check mark after a copy. |
| `--copy-error-color` | red `#c62828` / `#ff8a80` | Cross and tooltip after a failure. |
| `--copy-flash-color` | success colour at 45 % | Ring that pulses around the element after a copy; `transparent` turns it off. |
| `--copy-focus-color` | `#0b57d0` / `#a8c7fa` | Focus ring. |
| `--copy-tooltip-background` | `#1b1d22` / `#e6e8ec` | Tooltip background. |
| `--copy-tooltip-color` | `#fff` / `#16181d` | Tooltip text. |
| `--copy-duration` | `150ms` | Animation duration. |

The pairs are the light / dark defaults: they follow the page's `color-scheme` through `light-dark()`.

```css
/* A code chip, without underline */
gc-copy-button.chip {
  padding: .1em .5em;
  border-radius: .35em;
  background: #eceef2;
  font-family: ui-monospace, monospace;
  --copy-underline: none;
  --copy-underline-hover: none;
}

/* Brand colour */
gc-copy-button.brand {
  --copy-underline: underline dashed 1.5px #8250df;
  --copy-icon-color: #8250df;
  --copy-tooltip-background: #8250df;
}
```

### Parts and custom states

| Selector | Targets |
|---|---|
| `::part(icon)` | The icon box (copy, check mark and cross icons). |
| `::part(tooltip)` | The "Copy" / "Copied!" bubble. `gc-copy-button::part(tooltip) { display: none }` removes it. |
| `::part(masked)` | The characters and bullets shown with `masked`. |
| `:state(copied)` | For `feedback-duration` ms after a copy. |
| `:state(error)` | For `feedback-duration` ms after a failure. |
| `:state(icon-only)` | The element has no text. |

```css
gc-copy-button:state(copied) { background: #dafbe1; }
```

### Slots

| Slot | Content |
|---|---|
| (default) | The visible text. |
| `icon` | Replaces the copy icon. |
| `success-icon` | Replaces the check mark. |
| `error-icon` | Replaces the cross. |

```html
<gc-copy-button>ABC-123<svg slot="icon" viewBox="0 0 24 24">…</svg></gc-copy-button>
```

### Before the script loads

Until the module is loaded, the browser shows the text alone. To keep the look from the first paint:

```css
gc-copy-button:not(:defined) { text-decoration: underline dotted; text-underline-offset: .2em; }
```

## Accessibility

- **Role and name**: `role="button"` through `ElementInternals`, without adding ARIA attributes to the DOM. The default name says what the button does and keeps the visible text (WCAG 2.5.3, *Label in Name*): "Copy FR-2026-11-4821" when it copies its own text, its text ("Copy the invitation link") when it copies something else, "Copy" when it has no text. An `aria-label` on the element replaces it.
- **Keyboard**: in the tab order (`tabindex="0"`, unless the page sets its own); **Enter** copies on key press, **Space** on release, as a native button. Enter does not submit the surrounding form and Space does not scroll. **Ctrl+C / ⌘C** also copies while the button has the focus, unless some text is selected (the browser then copies the selection). **Escape** hides the tooltip (WCAG 1.4.13).
- **Feedback for everyone**: visual (check mark, colour and "Copied!" tooltip, not colour alone) and spoken: a polite live region (`role="status"`) announces "Copied!" or "Copy failed", and again on each new copy. The texts follow the closest `lang` attribute (English and French built in), and update when it changes.
- **Hint**: the "Copy" tooltip appears on hover (after 400 ms, so it does not flash) and on keyboard focus. It is not needed to understand the button: the name already says it. Where the Popover API exists (current browsers), the tooltip is shown in the top layer: it is never cut off by a container with `overflow: hidden`, shows above modal dialogs, moves below the element when there is no room above, and stays inside the window horizontally.
- **After a copy**, besides the check mark and the tooltip, a ring pulses briefly around the element (`--copy-flash-color`).
- **Text selection** is preserved: selecting part of the text with the mouse does not copy it.
- **Visible focus**: a ring for keyboard navigation only (`:focus-visible`), and the underline becomes solid.
- **Target size**: icon-only buttons are at least 24 × 24 px (WCAG 2.5.8). Inside a sentence, the target is the text itself (inline exception).
- **Contrast**: the tooltip is `#fff` on `#1b1d22` (16:1) and `#16181d` on `#e6e8ec` in dark mode (14:1).
- **Reduced motion**: with `prefers-reduced-motion: reduce`, icons and tooltip switch without animation.
- **High contrast** (Windows, `forced-colors`): system colours, the tooltip gets a border.
- **Disabled**: `aria-disabled="true"`, removed from the tab order.

## How the copy works

For text, the component uses the asynchronous Clipboard API (`navigator.clipboard.writeText`); for HTML and images, `navigator.clipboard.write` with a `ClipboardItem`. When it is missing (page served over plain HTTP, old browser) or refused, text and HTML fall back to a hidden `<textarea>` selected and copied with `document.execCommand('copy')` (with HTML, the `copy` event adds the HTML version). The textarea is placed in the element's shadow root, so the fallback also works inside a modal `<dialog>` and gives the focus back afterwards. When both fail, the button shows the error state and fires `copy-error`.

Browsers allow writing to the clipboard only during a user action: clicks and key presses on the button qualify, as do calls to `copy()` from your own `click` handler. A `copy()` call from a timer or after a network request may be refused (Safari, Firefox).

## TypeScript

`gc-copy-button.d.ts` sits next to the module and is picked up when you import it. `document.querySelector('gc-copy-button')` is then typed as `CopyButton | null`, and `addEventListener('copy-success', …)` receives a `CustomEvent<CopySuccessDetail>`.

## Browser support

Current versions of Chrome/Edge, Firefox and Safari (2024 and later): Custom Elements, Shadow DOM, `ElementInternals` with ARIA reflection, `CustomStateSet` (`:state()`), `adoptedStyleSheets`, `light-dark()`, `color-mix()`; the Popover API for the tooltip (without it, the tooltip is placed above the icon, inside the element); `ClipboardItem` for HTML and images.

## Files

- `gc-copy-button.js`: the component. The published file is a standalone ES module (the shared `gc-base` code is inlined at pack time): it is the only file to copy into a project, from npm or jsDelivr.
- `demo.html`: demo of every variant, in English and French (`?lang=en` / `?lang=fr`).
- `docs/preview.png`: screenshot used in the READMEs.
- `test/`: Playwright tests (Chromium, Firefox, WebKit), with a fake clipboard.
- `gc-copy-button.d.ts`, `custom-elements.json`, `vscode.html-custom-data.json`: types and editor metadata (the last two are generated by `npm run analyze`).
- `index.html`: redirects to the demo.
- `README.md` (this document), `README.fr.md` (French), `CHANGELOG.md`.

## Development

No build step. From the root of the monorepo:

```sh
npm install
npx playwright test packages/gc-copy-button
python3 -m http.server 8000   # then open http://localhost:8000/packages/gc-copy-button/demo.html
```

## License

[MIT](LICENSE) © 2026 Chantraine.net
