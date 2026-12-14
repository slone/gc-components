# Publishing a component to npm

**English** · [Français](RELEASING.fr.md)

Each package has its own version. Pushing a tag `<package>@<version>` (for example `gc-copy-button@0.2.0`) runs `.github/workflows/release.yml`, which publishes that package to npm.

Run the commands at the root of the repository (the folder that holds `packages/`), on Linux, macOS or WSL.

## A. First release of a new package

npm lets you set up automatic publishing ("trusted publishing") only for a package that **already exists**. The very first version is therefore published by hand, from your machine. Example with `gc-copy-button` 0.1.0.

### 1. Prepare `main`

```sh
git switch main
git pull
npm ci
```

The name must be free: `npm view gc-copy-button` must answer `404`.

### 2. Date the changelog

In `packages/gc-copy-button/CHANGELOG.md`, replace `## [0.1.0] — Unreleased` with today's date, for example `## [0.1.0] — 2026-12-01`. Then:

```sh
git commit -am "gc-copy-button 0.1.0"
git push
```

The version in `packages/gc-copy-button/package.json` must be `0.1.0` (it is for a package created by `npm run new`).

### 3. Check the package contents

```sh
npm pack --dry-run -w packages/gc-copy-button
```

Expected: `LICENSE`, `README.md`, `README.fr.md`, `gc-copy-button.js`, `gc-copy-button.d.ts`, `custom-elements.json`, `vscode.html-custom-data.json`, `package.json`. The `prepack` script inlines `gc-base` into `gc-copy-button.js`, then `postpack` puts the source file back: `git status` must stay clean.

### 4. Sign in to npm (once per machine)

```sh
npm whoami     # prints your name if you are signed in
npm login      # otherwise: opens the browser to sign in
```

### 5. Publish

```sh
npm publish -w packages/gc-copy-button --access public
```

If npm asks for a one-time password (two-factor authentication), add `--otp 123456` with the code from your app. Then check: `npm view gc-copy-button version` must print `0.1.0`.

### 6. Allow GitHub Actions to publish the next versions

On <https://www.npmjs.com/package/gc-copy-button> → **Settings** → **Trusted Publisher** → **GitHub Actions**:

- Organization or user: `slone`
- Repository: `gc-components`
- Workflow filename: `release.yml`
- Environment: leave empty
- tick **Allow npm publish** (without it, CI fails with `E403 OIDC permission denied`)

Save. No npm token is stored in GitHub.

**Within 48 hours**, publish one version from `release.yml` (section B, e.g. a `0.1.1`): npm only keeps a trusted publisher that a real CI publish has validated. Otherwise its status turns to **Expired**: delete it and create it again, with the same values, then publish within 48 hours.

### 7. Push the tag and create the GitHub Release

```sh
git tag gc-copy-button@0.1.0
git push origin gc-copy-button@0.1.0
```

`release.yml` sees that 0.1.0 is already on npm and publishes nothing, so it does not create the GitHub Release either: create it by hand, from the changelog.

```sh
node tools/release.mjs notes gc-copy-button@0.1.0 > /tmp/notes.md
gh release create gc-copy-button@0.1.0 --title "gc-copy-button 0.1.0" --notes-file /tmp/notes.md
```

(Without the `gh` CLI: on GitHub, **Releases** → **Draft a new release**, pick the tag and paste the changelog section.)

Done: the package is on npm and jsDelivr (`https://cdn.jsdelivr.net/npm/gc-copy-button@0.1.0/gc-copy-button.js`). The demo is published by `pages.yml` on every push to `main`.

## B. Next versions (automatic)

Once the trusted publisher is set up (step A.6), nothing is published by hand any more.

```sh
git switch main && git pull

# 1. Write the section of the new version in packages/gc-copy-button/CHANGELOG.md:
#    ## [0.2.0] — 2026-12-15

# 2. Bump the version in package.json (no commit, no tag)
npm version 0.2.0 -w packages/gc-copy-button --no-git-tag-version

# 3. Commit, tag, push
git commit -am "gc-copy-button 0.2.0"
git tag gc-copy-button@0.2.0
git push origin main gc-copy-button@0.2.0
```

`release.yml` checks that the tag matches `package.json`, runs the whole CI again (Chromium, Firefox, WebKit tests), publishes to npm **with provenance**, then creates the GitHub Release from the changelog. Follow it in the repository's **Actions** tab.

Which version? `0.1.0 → 0.1.1` for a fix, `0.1.0 → 0.2.0` for a feature; while in `0.x`, a breaking change also bumps the second number. A pre-release (`0.2.0-beta.1`) is published under the `next` dist-tag and marked as a pre-release on GitHub.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `Tag gc-x@1.2.0, but packages/gc-x/package.json says 1.1.0` | The tag does not match `package.json`. Delete the tag (`git tag -d gc-x@1.2.0 && git push origin :refs/tags/gc-x@1.2.0`), fix, start again. |
| `E403 … OIDC permission denied` | No trusted publisher, or **Allow npm publish** not ticked (step A.6). |
| Publishing fails in CI (`E404` or `E403`) for a new package | It does not exist on npm yet: do the first release by hand (part A). |
| `No "## [x.y.z]" section in …/CHANGELOG.md` | Add the section of that version to the changelog. |
| `….js.source exists: a previous pack did not finish` | An interrupted `npm pack` / `publish`: `mv packages/gc-x/gc-x.js.source packages/gc-x/gc-x.js`. |
