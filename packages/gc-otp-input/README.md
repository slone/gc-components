# `<gc-otp-input>`

**English** · [Français](README.fr.md)

An input for **verification codes**: the one-time password (OTP) sent by SMS or e-mail, a 2FA / MFA code from an authenticator app, a PIN or a backup code. Each character has its own box; typing moves to the next box, Backspace goes back, and a pasted or autofilled code fills every box at once. It is a native, form-associated Custom Element with no framework or dependency, part of the [gc-components](https://github.com/slone/gc-components) family with [`<gc-toggle-switch>`](../gc-toggle-switch/), [`<gc-segmented-control>`](../gc-segmented-control/) and [`<gc-copy-button>`](../gc-copy-button/).

Under the boxes there is **a single real `<input>`**, with `autocomplete="one-time-code"`. That is what makes the things that usually break with "one input per box" work: the code received by SMS offered above the iOS keyboard, password managers, paste, undo, the numeric keyboard on phones, and screen readers, which hear one field ("Verification code, 6-digit code"), not six unnamed boxes.

![Preview of the demo page: a "Check your phone" card with six boxes, and variants: groups of 3, a masked PIN, an alphanumeric backup code and a hexadecimal code with placeholders](docs/preview.png)

**Live demo:** <https://slone.github.io/gc-components/gc-otp-input/> (source: [`demo.html`](demo.html), in English and French).

## Installation

With npm and a bundler:

```sh
npm install gc-otp-input
```

```js
import 'gc-otp-input';
```

From the jsDelivr CDN (pin a version in production):

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/gc-otp-input@0.1.0/gc-otp-input.js"></script>
```

Without npm, there is nothing to build: copy `gc-otp-input.js` from the npm package (or jsDelivr) into your project and load it as an ES module. The module defines `<gc-otp-input>` only once, even if it is imported several times.

## Usage

```html
<form action="/verify" method="post">
  <label for="code">Verification code</label>
  <gc-otp-input id="code" name="code" required autosubmit></gc-otp-input>
</form>
```

```html
<!-- 4-digit PIN, shown as bullets -->
<gc-otp-input name="pin" length="4" masked aria-label="PIN"></gc-otp-input>

<!-- 8-character backup code, in two groups: ABCD–1234 -->
<gc-otp-input name="backup" mode="alphanumeric" length="8" group-size="4" aria-label="Backup code"></gc-otp-input>

<!-- Hexadecimal, with a placeholder in the empty boxes -->
<gc-otp-input pattern="[0-9A-Fa-f]" length="5" placeholder="○" aria-label="Pairing code"></gc-otp-input>
```

The form receives `name=value` (`code=123456`), like a text field. Name the field with a `<label for>`, `aria-label` or `aria-labelledby`; without any, it is called "Verification code" ("Code de vérification" in French).

### Behaviour

- **Typing** fills the boxes from left to right; characters that are not allowed (letters in a numeric code, spaces, dashes) are ignored. Once every box is filled, more typing is ignored.
- **Backspace** deletes the previous character. **Arrow keys**, **Home** and **End** move between the boxes; a **click** goes to the box under the pointer (or to the first empty one). Typing over a filled box replaces its character.
- **Paste** anywhere: a whole code fills every box, whatever surrounds it (`123 456`, `123-456`, `Your code: 123456`); a part of a code is inserted at the caret. Full-width digits (Asian keyboards) are converted.
- **Autofill**: Safari on iOS and macOS offers the code received by SMS or e-mail above the keyboard, Android keyboards suggest codes from recent messages, and password managers fill TOTP codes. To fill the code automatically on Android without a tap, see [WebOTP](#webotp-android) below.
- **Enter** submits the form, as in a text field. With `autosubmit`, the form is sent as soon as the last box is filled.
- Codes always read **left to right**, even in a right-to-left page.

## Attributes

| Attribute | Type | Default | Description |
|---|---|---|---|
| `length` | number | `6` | Number of characters (1 to 12). |
| `mode` | `numeric` \| `alphanumeric` | `numeric` | Allowed characters (`0-9`, or `A-Z a-z 0-9`), and the on-screen keyboard. |
| `pattern` | regular expression | — | What **one** character may be, e.g. `[0-9A-F]`. Replaces the characters of `mode` (the keyboard becomes the text one). |
| `value` | string | `""` | The code. Also the default value restored by `form.reset()`. |
| `name` | string | — | Field name in the form. |
| `required` | boolean | `false` | The form is invalid while the code is empty. |
| `disabled` | boolean | `false` | Cannot be used, not submitted. A disabled `<fieldset>` has the same effect. |
| `readonly` | boolean | `false` | Can be focused and selected, not changed. |
| `masked` | boolean | `false` | Shows bullets instead of the characters (the field becomes a password field). |
| `group-size` | number | — | Adds a separator after every group of that many boxes (`3` → `123–456`). |
| `placeholder` | character | — | Shown in the empty boxes, e.g. `○`, `·` or `-`. |
| `autosubmit` | boolean | `false` | Submits the form (`requestSubmit()`) when the user fills the last box. |
| `autocomplete` | string | `one-time-code` | Autofill hint. Change it only for codes that do not come by SMS (`off`). |

An incomplete code (some boxes empty) is always invalid, `required` or not.

## JavaScript properties, methods and events

| Member | Description |
|---|---|
| `value` | The code. Setting it keeps the allowed characters, up to `length`, and fires no event. |
| `defaultValue` | Reflects the `value` attribute. |
| `length`, `mode`, `pattern`, `masked`, `groupSize`, `placeholder`, `autosubmit`, `autocomplete`, `readOnly`, `disabled`, `required`, `name` | Reflect the attributes. |
| `complete` (read-only) | `true` when every box is filled. |
| `form`, `labels`, `validity`, `validationMessage`, `willValidate`, `checkValidity()`, `reportValidity()`, `setCustomValidity()` | As on native form fields. |
| `clear()` | Empties the field and focuses it (after a wrong code, for instance). |
| `select()` | Selects the whole code. |
| `focus()` | Focuses the field. |
| `OtpInput.registerMessages(lang, { label, hintDigits, hintChars, valueMissing, tooShortDigits, tooShortChars })` | Adds or overrides the texts for a language; `{n}` is replaced by the length. |

| Event | When |
|---|---|
| `input` | The user changed the code (typing, paste, autofill). Bubbles and is composed. |
| `change` | The field lost the focus after the user changed the code. Bubbles. |
| `complete` | The user filled the last box. `detail.value` holds the code. Bubbles, composed and **cancelable**: `preventDefault()` stops `autosubmit`. |

No event is fired when the value is set from JavaScript.

### Checking the code with the server

```js
const otp = document.querySelector('gc-otp-input');

otp.addEventListener('complete', async (e) => {
  const ok = await fetch('/api/verify', { method: 'POST', body: e.detail.value }).then((r) => r.ok);
  if (!ok) {
    otp.setCustomValidity('Incorrect code. Check the SMS and try again.');
    otp.reportValidity();
    otp.clear();
  }
});
// A new attempt clears the server error.
otp.addEventListener('input', () => otp.setCustomValidity(''));
```

### WebOTP (Android)

On Chrome for Android, the [WebOTP API](https://developer.mozilla.org/docs/Web/API/WebOTP_API) can read the code from the SMS, after the user agrees, without leaving the page. The SMS must end with `@your-domain.com #123456`. The component does not call it itself, because it needs your SMS format and your domain:

```js
if ('OTPCredential' in window) {
  const abort = new AbortController();
  otp.form?.addEventListener('submit', () => abort.abort());
  navigator.credentials.get({ otp: { transport: ['sms'] }, signal: abort.signal })
    .then((credential) => { otp.value = credential.code; otp.form?.requestSubmit(); })
    .catch(() => { /* the user typed it, or refused */ });
}
```

## Look and customisation

### CSS custom properties

| Property | Default | Role |
|---|---|---|
| `--otp-font-size` | `1.5em` | Size of the characters; the boxes follow it. |
| `--otp-font-family` | inherited | Font of the characters (tabular digits). |
| `--otp-box-width` | `1.65em` | Width of a box. |
| `--otp-box-height` | `2.1em` | Height of a box. |
| `--otp-gap` | `0.5em` | Gap between two boxes. |
| `--otp-group-gap` | `0.75em` | Gap on each side of a separator. |
| `--otp-radius` | `0.3em` | Corner radius of a box. |
| `--otp-border` | `1px solid #8b8f98` / `#6b7079` | Border of a box (shorthand). |
| `--otp-filled-border-color` | `#5b5f68` / `#a3a8b2` | Border colour of a filled box. |
| `--otp-border-color` | as the border | Colour of the separator. |
| `--otp-background` | `#fff` / `#1e2026` | Background of a box. |
| `--otp-color` | inherited | Colour of the characters. |
| `--otp-placeholder-color` | 35 % / 40 % of black / white | Colour of the placeholder. |
| `--otp-active-color` | `#0b57d0` / `#a8c7fa` | Border and caret of the current box. |
| `--otp-error-color` | `#c62828` / `#ff8a80` | Borders when the code is invalid, after the user left the field. |
| `--otp-duration` | `150ms` | Animation duration. |

The pairs are the light / dark defaults: they follow the page's `color-scheme` through `light-dark()`. The boxes shrink when there is not enough room (narrow phones).

```css
/* Underlined boxes */
gc-otp-input.underline { --otp-radius: 0; --otp-background: transparent; }
gc-otp-input.underline::part(box) { border-width: 0 0 2px; }

/* Green once complete */
gc-otp-input:state(complete):not(:state(invalid)) { --otp-filled-border-color: #1a7f37; }
```

### Parts and custom states

| Selector | Targets |
|---|---|
| `::part(boxes)` | The row of boxes. |
| `::part(box)` | Every box. |
| `::part(box-filled)` | The boxes that hold a character. |
| `::part(box-active)` | The current box (where the next character goes), while the field has the focus. |
| `::part(separator)` | The separator between two groups. |
| `:state(complete)` | Every box is filled. |
| `:state(invalid)` | Invalid, once the user has left the field or tried to submit the form (like `:user-invalid`). |
| `:state(disabled)` | Disabled by the attribute or by a `<fieldset>`. |

### Before the script loads

Reserve the space to avoid a layout shift:

```css
gc-otp-input:not(:defined) { display: inline-block; min-height: 3.15em; min-width: 18em; }
```

## Accessibility

- **One field**, not one per box: screen readers announce a text field with its name and a description, "Verification code, 6-digit code" (or "PIN, 4-digit code"), and read the characters as they are typed. The boxes are hidden from assistive technologies.
- **Name**: the field inside the shadow root gets the name from `<label for>`, `aria-label` or `aria-labelledby` on the element, which do not reach it on their own. No ARIA attribute is added to your HTML.
- **Errors**: after the user leaves the field (or tries to submit), an empty or incomplete code sets `aria-invalid="true"` and red borders; the browser's message says what is missing ("Please enter all 6 digits of the code."), in the page's language (English and French built in).
- **Keyboard**: everything works without a pointer; Enter submits the form.
- **Visible focus**: the current box gets a thick border and a caret, in the active colour (contrast 3:1 or more with the background in light and dark).
- **Target size**: boxes are about 40 × 50 px at the default size, larger than 24 × 24 px (WCAG 2.5.8).
- **No time limit, no automatic jump** away from the field: `autosubmit` is opt-in, and a `complete` listener can cancel it.
- **Reduced motion**: the caret does not blink with `prefers-reduced-motion: reduce`.
- **High contrast** (Windows, `forced-colors`): system colours; an invalid code gets dashed borders, not only another colour.
- **Zoom on iOS**: the field keeps a font size of at least 16 px, so Safari does not zoom the page in on focus.

## TypeScript

`gc-otp-input.d.ts` sits next to the module. `document.querySelector('gc-otp-input')` is typed as `OtpInput | null`, and `addEventListener('complete', …)` on it receives a `CustomEvent<{ value: string }>`.

## Browser support

Current versions of Chrome/Edge, Firefox and Safari (2024 and later): Custom Elements, Shadow DOM with `delegatesFocus`, form-associated custom elements (`ElementInternals`), `CustomStateSet` (`:state()`), `adoptedStyleSheets`, `light-dark()`.

## Files

- `gc-otp-input.js`: the component. The published file is a standalone ES module (the shared `gc-base` code is inlined at pack time).
- `demo.html`: demo of every variant, in English and French (`?lang=en` / `?lang=fr`).
- `docs/preview.png`: screenshot used in the READMEs.
- `test/`: Playwright tests (Chromium, Firefox, WebKit) and axe audits.
- `gc-otp-input.d.ts`, `custom-elements.json`, `vscode.html-custom-data.json`: types and editor metadata (the last two are generated by `npm run analyze`).
- `index.html`: redirects to the demo.

## Development

No build step. From the root of the monorepo:

```sh
npm install
npx playwright test packages/gc-otp-input
python3 -m http.server 8000   # then open http://localhost:8000/packages/gc-otp-input/demo.html
```

## License

[MIT](LICENSE) © 2026 Chantraine.net
