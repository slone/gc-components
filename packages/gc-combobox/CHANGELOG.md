# Changelog

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [0.1.1] — 2026-12-14

### Changed

- First version published from GitHub Actions (`release.yml`) through npm trusted publishing, with a provenance statement. The component itself is unchanged.

## [0.1.0] — 2026-12-14

### Added

- First version of `<gc-combobox>`, a text field with a list of options filtered as the user types (ARIA 1.2 combobox pattern with `aria-activedescendant`): options from `<option>` children (`value`, `label`, `disabled`, `selected`, `hidden`, changes picked up live) or from the `options` property (array of `{ value, label, disabled }` or strings); matching that ignores case and accents, `filter` `contains` (default), `starts-with` or `none`, with the matching text in `<mark>`; strict value by default (one of the options, like `<select>`), any text with `allow-custom`; the first match is highlighted while typing so Enter or Tab chooses it; ArrowUp / ArrowDown (wrapping, skipping disabled options), PageUp / PageDown, Alt+ArrowDown / Alt+ArrowUp, Enter, Escape (close, then clear); click on the field or the arrow opens the list; the list is a popover (top layer) placed below the field or above it when there is more room, the width of the field; remote search with the `search` event (`search-delay`, default 300 ms) and the `loading` attribute; results announced ("3 results", "No results") in English and French; form-associated with `required`, `disabled`, `readonly`, `<fieldset disabled>`, `form.reset()`, state restore, `valueMissing` in English and French (`registerMessages()` for other languages), `setCustomValidity()`; Enter on a closed list submits the form; `input`, `change`, `search` and `toggle` events; `value`, `defaultValue`, `options`, `text`, `selectedOption`, `open`, `showPicker()`, `clear()`, `select()`; accessible name from `<label for>`, `aria-label` or `aria-labelledby`; `aria-invalid` and `:state(invalid)` after interaction, `:state(open)`, `:state(disabled)`; `field`, `input`, `toggle`, `popup`, `listbox`, `option`, `option-active`, `option-selected`, `option-disabled`, `mark`, `check` and `message` parts; `--combobox-*` CSS custom properties; light/dark defaults, reduced motion and forced-colors support; TypeScript definitions, bilingual README and demo, Playwright tests, Custom Elements Manifest and VS Code data.
