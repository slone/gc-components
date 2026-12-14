# Changelog

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [0.1.1] — 2026-12-14

### Changed

- First version published from GitHub Actions (`release.yml`) through npm trusted publishing, with a provenance statement. The component itself is unchanged.

## [0.1.0] — 2026-12-14

### Added

- First version of `<gc-otp-input>`, an input for verification codes (one-time password, 2FA code, PIN): one box per character over a single real `<input>` (`autocomplete="one-time-code"`, so SMS autofill, password managers, paste and undo work, and screen readers hear one named field); typing moves to the next box, Backspace goes back, arrow keys / Home / End / click move between boxes, typing over a filled box replaces it; a pasted or autofilled code is cleaned (`123 456`, `Code: 123-456`, full-width digits) and fills every box; `length` (1–12), `mode` (`numeric`, `alphanumeric`), `pattern` (one character), `masked`, `group-size`, `placeholder`, `readonly`, `autosubmit`, `autocomplete`; form-associated with `required`, `disabled`, `<fieldset disabled>`, `form.reset()`, `valueMissing` and `tooShort` validity in English and French (`registerMessages()` for other languages), `setCustomValidity()`; Enter submits the form; `input`, `change` and cancelable `complete` events; `clear()` and `select()`; accessible name from `<label for>`, `aria-label` or `aria-labelledby` and a "6-digit code" description; `aria-invalid` and `:state(invalid)` after interaction; `:state(complete)`, `:state(disabled)`; `boxes`, `box`, `box-filled`, `box-active` and `separator` parts; `--otp-*` CSS custom properties; light/dark defaults, reduced motion and forced-colors support; TypeScript definitions, bilingual README and demo, Playwright tests, Custom Elements Manifest and VS Code data.
