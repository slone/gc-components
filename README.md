# gc-components

**English** · [Français](README.fr.md)

Accessible web components with no framework or runtime dependency: native, form-associated Custom Elements. Each component is its own npm package and a single self-contained ES module.

| Component | npm | Demo |
|---|---|---|
| [`<gc-toggle-switch>`](packages/gc-toggle-switch#readme) | [`gc-toggle-switch`](https://www.npmjs.com/package/gc-toggle-switch) | [demo](https://slone.github.io/gc-components/gc-toggle-switch/) |
| [`<gc-segmented-control>`](packages/gc-segmented-control#readme) | [`gc-segmented-control`](https://www.npmjs.com/package/gc-segmented-control) | [demo](https://slone.github.io/gc-components/gc-segmented-control/) |
| [`<gc-copy-button>`](packages/gc-copy-button#readme) | [`gc-copy-button`](https://www.npmjs.com/package/gc-copy-button) | [demo](https://slone.github.io/gc-components/gc-copy-button/) |
| [`<gc-otp-input>`](packages/gc-otp-input#readme) | [`gc-otp-input`](https://www.npmjs.com/package/gc-otp-input) | [demo](https://slone.github.io/gc-components/gc-otp-input/) |
| [`<gc-combobox>`](packages/gc-combobox#readme) | [`gc-combobox`](https://www.npmjs.com/package/gc-combobox) | [demo](https://slone.github.io/gc-components/gc-combobox/) |

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/gc-toggle-switch@1/gc-toggle-switch.js"></script>
```

## Repository layout

```
packages/
  gc-base/            shared helpers (not published: inlined into each component)
    messages.js         localised messages (closest lang, then browser; registerMessages)
    attributes.js       upgradeProperties(), setState()
    form-control.js     FormControlMixin: form, validity, setCustomValidity, fieldset disabled…
    test/fixtures.js    shared Playwright fixtures
  gc-toggle-switch/   one folder per published package
  gc-segmented-control/
  gc-copy-button/
  gc-otp-input/
  gc-combobox/
custom-elements-manifest.config.mjs
playwright.config.js
tools/                pack (inline gc-base), release, site, new component
.github/workflows/    ci.yml, release.yml, pages.yml
```

Sources run as they are in the browser: no build in development. A component imports gc-base with a relative path (`../gc-base/form-control.js`); when the package is packed, `tools/pack.mjs` inlines gc-base into the published file with Rollup (no minification, comments kept), then puts the source back. Use `npm/` jsDelivr URLs, not `gh/` URLs to this repository.

## Development

Node.js 22 or later.

```sh
npm install
npx playwright install        # browsers, once
npm test                      # every package, Chromium, Firefox and WebKit
npm run test:chromium
npx playwright test packages/gc-toggle-switch
npm run analyze               # regenerate custom-elements.json and vscode.html-custom-data.json
```

To view a demo, serve the repository root over HTTP (`python3 -m http.server 8000`) and open <http://localhost:8000/packages/gc-toggle-switch/demo.html>.

The tests load each component as a native ES module from a fake origin (no server) and cover forms, keyboard, pointer, events, the ARIA state exposed through `ElementInternals`, and axe WCAG audits.

`custom-elements.json` and `vscode.html-custom-data.json` are generated from the component's JSDoc (`@attr`, `@fires`, `@slot`, `@csspart`, `@cssprop`, `@cssstate`) and committed; CI fails when they are out of date. The `.d.ts` files are still written by hand.

## Adding a component

```sh
npm run new -- gc-rating "Accessible star rating"
npm install
```

This creates `packages/gc-rating` with package.json, component, types, bilingual READMEs, changelog, demo and a test. Check that the npm name is free first (`npm view gc-rating`).

## Releasing

Versions are independent; a tag `<package>@<version>` publishes that package. The step-by-step procedure, including the first release of a new package (published by hand, because npm trusted publishing needs the package to exist), is in **[RELEASING.md](RELEASING.md)**.

One-time setup: **GitHub Pages**: Settings → Pages → Source: *GitHub Actions*. `pages.yml` publishes a catalogue at <https://slone.github.io/gc-components/> and each demo at `/<package>/`.

## History

`gc-toggle-switch` was developed in [slone/gc-toggle-switch](https://github.com/slone/gc-toggle-switch) up to 1.4.1. Its history was imported here under `packages/gc-toggle-switch`, with tags renamed from `v1.x.y` to `gc-toggle-switch@1.x.y`. The old repository stays read-only, so its tags, its jsDelivr `gh/` URLs and its demo keep working.

## License

[MIT](LICENSE) © 2026 Chantraine.net
