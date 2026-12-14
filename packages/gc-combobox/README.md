# `<gc-combobox>`

**English** · [Français](README.fr.md)

A **combobox** (autocomplete, searchable select, typeahead): a text field with a list of options that is filtered as the user types. Like a `<select>`, its value is one of the options and is sent with the form; unlike a `<select>`, the user finds an option among hundreds by typing a few letters, with or without accents. It is a native, form-associated Custom Element with no framework or dependency, from the [gc-components](https://github.com/slone/gc-components) family with [`<gc-toggle-switch>`](../gc-toggle-switch/), [`<gc-segmented-control>`](../gc-segmented-control/), [`<gc-copy-button>`](../gc-copy-button/) and [`<gc-otp-input>`](../gc-otp-input/).

It follows the [ARIA 1.2 combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) (list autocomplete with automatic selection): the focus stays in the text field, the arrow keys move a highlight through the list, and screen readers announce the highlighted option and the number of results.

![Demo page: a "Country" field with "uni" typed and a list below it, Réunion, Tunisia, United Arab Emirates, United Kingdom, United States, with "uni" in bold in each name](docs/preview.png)

**Demo:** <https://slone.github.io/gc-components/gc-combobox/> (source: [`demo.html`](demo.html), in English and French).

## Installation

With npm and a bundler:

```sh
npm install gc-combobox
```

```js
import 'gc-combobox';
```

From the jsDelivr CDN (pin a version in production):

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/gc-combobox@0.1.0/gc-combobox.js"></script>
```

Without npm, there is nothing to build: copy `gc-combobox.js` from the npm package (or jsDelivr) into your project and load it as an ES module. The module defines `<gc-combobox>` only once, even if it is imported several times.

## Usage

```html
<form action="/order" method="post">
  <label for="fruit">Fruit</label>
  <gc-combobox id="fruit" name="fruit" placeholder="Search…" required>
    <option value="apple">Apple</option>
    <option value="banana">Banana</option>
    <option value="blueberry" disabled>Blueberry (out of season)</option>
    <option value="cherry" selected>Cherry</option>
  </gc-combobox>
</form>
```

The form receives the **value** of the chosen option (`fruit=cherry`), the field shows its **label**. Options are read like those of a `<select>`: `value` (else the text), `label` (else the text), `disabled`, `selected` (default value) and `hidden`. Changes to the options (added, removed, renamed) are picked up at once.

Long or generated lists can be given as an array instead:

```js
const country = document.querySelector('#country');
country.options = [
  { value: 'FR', label: 'France' },
  { value: 'BE', label: 'Belgium' },
  { value: 'CH', label: 'Switzerland', disabled: true },
];
// Strings work too: ['Arial', 'Georgia', 'Verdana'] (value = label).
// country.options = null goes back to the <option> children.
```

Name the field with a `<label for>`, `aria-label` or `aria-labelledby`.

### Behaviour

- **Typing** opens the list and keeps the options whose label contains the text (`filter="contains"`, the default) or starts with it (`filter="starts-with"`). Case and accents are ignored: "eve" finds "Évelyne", "cote" finds "Côte d’Ivoire". The matching text is in bold (`<mark>`).
- **The first match is highlighted** while typing, so that **Enter** or **Tab** chooses it.
- **ArrowDown / ArrowUp** open the list (on the selected option, else the first or the last) and move the highlight, wrapping around and skipping disabled options. **PageDown / PageUp** move by 10. **Alt+ArrowDown** opens the list, **Alt+ArrowUp** chooses the highlighted option and closes it.
- **Enter** chooses the highlighted option. When the list is closed, it submits the form, as in a text field.
- **Escape** closes the list and puts back the label of the value; a second **Escape** empties the field.
- **A click** on the field or on the arrow opens the list; a click on an option chooses it; a click elsewhere closes it.
- **Strict value** (default): the value is always one of the options, like a `<select>`. When the user leaves the field, a text that is exactly the label of an option chooses it, an empty text clears the value, any other text goes back to the label of the value.
- **`allow-custom`**: any text is accepted, like an `<input list>` with a `<datalist>`. The value is the text, or the value of the option whose label is exactly the text. Nothing is highlighted while typing, so Enter keeps what was typed.
- **The list** opens in the top layer (Popover API), so no `overflow: hidden` ancestor cuts it; it is as wide as the field, below it, or above it when there is more room there.

### Options from a server

With `filter="none"`, the component shows every option it has, and the page does the search: it listens to the `search` event, fired `search-delay` milliseconds after the last key (300 by default), sets `loading` while it waits, then replaces `options`.

```html
<label for="city">City</label>
<gc-combobox id="city" name="city" filter="none" placeholder="Type 2 letters or more"></gc-combobox>
```

```js
const city = document.querySelector('#city');
let last = '';
city.addEventListener('search', async (e) => {
  const query = (last = e.detail.query);
  if (query.trim().length < 2) { city.options = []; return; }
  city.loading = true;
  const response = await fetch(`/api/cities?q=${encodeURIComponent(query)}`);
  const results = await response.json(); // [{ value: '75056', label: 'Paris' }, …]
  if (query !== last) return; // an older answer, arriving late
  city.options = results;
  city.loading = false;
});
```

The text the user typed is kept when the options change. A value set before its options arrive (`value="75056"`, or after a page reload) is kept, and shows its label as soon as an option with that value appears.

## Attributes

| Attribute | Type | Default | Description |
|---|---|---|---|
| `value` | string | `""` | Value of the selected option. Also the default value restored by `form.reset()`. Without it, the first `<option selected>`. |
| `name` | string | — | Field name in the form. |
| `placeholder` | string | — | Text shown in the empty field. |
| `required` | boolean | `false` | The form is invalid while no option is chosen (no text, with `allow-custom`). |
| `disabled` | boolean | `false` | Unusable and not submitted. A disabled `<fieldset>` does the same. |
| `readonly` | boolean | `false` | Can be focused and copied, not changed; the list does not open. |
| `allow-custom` | boolean | `false` | Accepts any text, not only the options. |
| `filter` | `contains` \| `starts-with` \| `none` | `contains` | How the options are matched against the text. `none`: every option is shown, the page filters. |
| `search-delay` | number | `300` | Milliseconds between the last key and the `search` event. |
| `loading` | boolean | `false` | Shows "Loading…" in the list and marks it busy (`aria-busy`). |

## JavaScript properties, methods and events

| Member | Description |
|---|---|
| `value` | Value of the selected option (`""` when none), or the text with `allow-custom`. Setting it fires no event. |
| `defaultValue` | The `value` attribute, else the value of the first `<option selected>`. |
| `options` | The options, as `{ value, label, disabled }` objects. Setting an array replaces the `<option>` children; `null` goes back to them. |
| `text` (read-only) | The text in the field. |
| `selectedOption` (read-only) | `{ value, label, disabled }` of the selected option, or `null`. |
| `open` | `true` while the list is shown. Setting it opens or closes the list. |
| `placeholder`, `allowCustom`, `filter`, `searchDelay`, `loading`, `readOnly`, `disabled`, `required`, `name` | Reflect the attributes. |
| `form`, `labels`, `validity`, `validationMessage`, `willValidate`, `checkValidity()`, `reportValidity()`, `setCustomValidity()` | As on native form fields. |
| `showPicker()` | Opens the list. |
| `clear()` | Empties the field and focuses it. |
| `select()` | Selects the text of the field. |
| `focus()` | Focuses the field. |
| `Combobox.registerMessages(lang, { resultsOne, resultsOther, noResults, loading, valueMissing, valueMissingCustom })` | Adds or overrides the texts for a language; `{n}` is replaced by the number of results. |

| Event | When |
|---|---|
| `input` | The value changed by a user action. Bubbles and is composed. |
| `change` | The user chose an option (or, with `allow-custom`, left the field after changing the text). Bubbles. |
| `search` | The user typed; fired after `search-delay`. `detail.query` holds the text. Bubbles and is composed. |
| `toggle` | The list opened or closed (read `open`). Does not bubble. |

No `input` or `change` event is fired when the value is set from JavaScript.

## Look and customisation

### CSS custom properties

| Property | Default | Role |
|---|---|---|
| `--combobox-radius` | `0.375em` | Corner radius of the field and of the list. |
| `--combobox-border` | `1px solid #8b8f98` / `#6b7079` | Border of the field (shorthand). |
| `--combobox-background` | `#fff` / `#1e2026` | Background of the field. |
| `--combobox-color` | `#1b1d22` / `#e6e8ec` | Text colour. |
| `--combobox-padding` | `0.45em 0.6em` | Padding of the text field. |
| `--combobox-placeholder-color` | `#5a606b` / `#a3a9b5` | Placeholder and list message. |
| `--combobox-icon-color` | as the placeholder | Arrow. |
| `--combobox-focus-color` | `#0b57d0` / `#a8c7fa` | Border of the focused field, check mark. |
| `--combobox-error-color` | `#c62828` / `#ff8a80` | Border when the value is invalid, after the user left the field. |
| `--combobox-popup-background` | as the field | Background of the list. |
| `--combobox-popup-border-color` | `#d0d4db` / `#3a3f4a` | Border of the list. |
| `--combobox-popup-shadow` | soft shadow | Shadow of the list. |
| `--combobox-max-height` | `18em` | Maximum height of the list (less when the window is short). |
| `--combobox-option-padding` | `0.4em 0.6em` | Padding of an option. |
| `--combobox-option-active-background` | `#e8effc` / `#2c3a52` | Highlighted option. |
| `--combobox-mark-background` | `transparent` | Background of the matching text. |
| `--combobox-mark-font-weight` | `700` | Weight of the matching text. |
| `--combobox-duration` | `120ms` | Animation duration. |

The pairs are the light / dark defaults: they follow the page's `color-scheme` through `light-dark()`. The element is `16em` wide by default: set `width` on it like on any field (`gc-combobox { width: 100%; }`).

```css
/* Rounded, brand colour */
gc-combobox.pill { --combobox-radius: 999px; --combobox-padding: .45em 1em; --combobox-focus-color: #8250df; }
gc-combobox.pill::part(popup) { border-radius: .9em; }

/* Highlighter-style matches */
gc-combobox { --combobox-mark-background: #fff3a3; --combobox-mark-font-weight: inherit; }
```

### Parts and custom states

| Selector | Targets |
|---|---|
| `::part(field)` | The box around the text field and the arrow. |
| `::part(input)` | The text field. |
| `::part(toggle)` | The arrow. |
| `::part(popup)` | The popup that holds the list and its message. |
| `::part(listbox)` | The list of options. |
| `::part(option)` | Every option. |
| `::part(option-active)` | The highlighted option (keyboard or pointer). |
| `::part(option-selected)` | The option that is the value. |
| `::part(option-disabled)` | The options that cannot be chosen. |
| `::part(mark)` | The matching text in an option. |
| `::part(check)` | The check mark of the selected option. |
| `::part(message)` | "No results" or "Loading…". |
| `:state(open)` | The list is shown. |
| `:state(invalid)` | Invalid, once the user has left the field or tried to submit the form (like `:user-invalid`). |
| `:state(disabled)` | Disabled by the attribute or by a `<fieldset>`. |

### Before the script loads

The `<option>` texts would show as plain text until the element is defined. Hide them and reserve the space:

```css
gc-combobox:not(:defined) { display: inline-block; width: 16em; height: 2.4em; visibility: hidden; }
```

## Accessibility

- **Combobox pattern (ARIA 1.2)**: the text field has `role="combobox"`, `aria-autocomplete="list"`, `aria-expanded` and `aria-controls`; the list is a `listbox` with the same name as the field; the highlighted option is given by `aria-activedescendant`, so the focus never leaves the text field. The options are rendered inside the shadow root because these references cannot cross a shadow boundary; the `<option>` elements you write are only data.
- **Name**: the text field gets the name from `<label for>`, `aria-label` or `aria-labelledby` on the element, which do not reach the shadow root on their own. No ARIA attribute is added to your HTML.
- **Announcements**: once typing pauses, the number of results ("3 results", "No results") is announced through a polite live region, in the page language (English and French built in).
- **Errors**: after the user leaves the field (or tries to submit), a missing value sets `aria-invalid="true"` and a red border; the browser's message ("Please select an item in the list.") is in the page language.
- **Keyboard**: everything works without a pointer (see Behaviour). The focus stays in the field.
- **Visible focus**: thick border in the focus colour (contrast 3:1 or more in light and dark); the highlighted option has a background, the selected one a check mark, not only a colour.
- **Target size**: options are about 35 px high at the default size (WCAG 2.5.8).
- **Reduced motion**: the arrow does not turn with `prefers-reduced-motion: reduce`.
- **High contrast** (Windows, `forced-colors`): system colours; the highlighted option uses `Highlight`; an invalid field gets a dashed border.
- **Zoom on iOS**: the field keeps a font size of at least 16 px, so Safari does not zoom the page in on focus.

## Not in this version

Several values with chips, option groups (`<optgroup>`), and rich content in the options (icons, two lines) are not supported yet.

## TypeScript

`gc-combobox.d.ts` sits next to the module. `document.querySelector('gc-combobox')` is typed as `Combobox | null`, `options` as `ComboboxOption[]`, and `addEventListener('search', …)` receives a `CustomEvent<{ query: string }>`.

## Browser support

Current versions of Chrome/Edge, Firefox and Safari (2024 and later): Custom Elements, Shadow DOM with `delegatesFocus`, form-associated custom elements (`ElementInternals`), `CustomStateSet` (`:state()`), `adoptedStyleSheets`, `light-dark()`, Popover API (without it, the list opens below the field, inside the page).

## Files

- `gc-combobox.js`: the component. The published file is a standalone ES module (the shared `gc-base` code is inlined at pack time).
- `demo.html`: demo of every variant, in English and French (`?lang=en` / `?lang=fr`).
- `docs/preview.png`: screenshot used in the READMEs.
- `test/`: Playwright tests (Chromium, Firefox, WebKit) and axe audits.
- `gc-combobox.d.ts`, `custom-elements.json`, `vscode.html-custom-data.json`: types and editor metadata (the last two are generated by `npm run analyze`).
- `index.html`: redirects to the demo.

## Development

No build step. From the root of the monorepo:

```sh
npm install
npx playwright test packages/gc-combobox
python3 -m http.server 8000   # then open http://localhost:8000/packages/gc-combobox/demo.html
```

## License

[MIT](LICENSE) © 2026 Chantraine.net
