# Changelog

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [0.1.0] — Unreleased

### Added

- First version of `<gc-copy-button>`: copies its own text, the `value` attribute or the content of the element named by `for` (form field value or text); Clipboard API with an `execCommand('copy')` fallback (HTTP pages, refused permission, modal dialogs); click, Enter and Space, no copy when the user is selecting part of the text; `role="button"` and accessible name ("Copy ABC-123") through `ElementInternals`; feedback with a check mark, a "Copied!" tooltip and a polite live region, in English and French (`registerMessages()` for other languages); hover / focus hint; `copy-success` and `copy-error` events and a `copy()` method; `icon` (end, start, none) and `feedback-duration` attributes; icon slots; `icon` and `tooltip` parts; `--copy-*` CSS custom properties; `:state(copied)`, `:state(error)`, `:state(icon-only)`; 24 × 24 px target when icon only; light/dark defaults, reduced motion and forced-colors support; `format` attribute: plain text, HTML with a plain-text version (with an `execCommand` fallback) or PNG image from an `<img>`, `<canvas>`, `<svg>` or URL; `masked` attribute (first characters and bullets shown, whole text copied, "Copy hidden value" name); Ctrl+C / ⌘C copies when the button has the focus; Escape hides the tooltip; tooltip shown in the top layer with the Popover API, flipped below when there is no room above; pulsing ring after a copy (`--copy-flash-color`); `masked` part; TypeScript definitions, bilingual README and demo, Playwright tests, Custom Elements Manifest and VS Code data.
