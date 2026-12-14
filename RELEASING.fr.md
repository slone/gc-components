# Publier un composant sur npm

[English](RELEASING.md) · **Français**

Chaque paquet a sa propre version. Pousser un tag `<paquet>@<version>` (par exemple `gc-copy-button@0.2.0`) lance `.github/workflows/release.yml`, qui publie ce paquet sur npm.

Les commandes se tapent à la racine du dépôt (le dossier qui contient `packages/`), sous Linux, macOS ou WSL.

## A. Première publication d’un nouveau paquet

npm ne permet de configurer la publication automatique (« trusted publishing ») que pour un paquet **qui existe déjà**. La toute première version se publie donc à la main, depuis votre machine. Exemple avec `gc-copy-button` 0.1.0.

### 1. Préparer `main`

```sh
git switch main
git pull
npm ci
```

Le nom doit être libre : `npm view gc-copy-button` doit répondre `404`.

### 2. Dater le changelog

Dans `packages/gc-copy-button/CHANGELOG.md`, remplacer `## [0.1.0] — Unreleased` par la date du jour, par exemple `## [0.1.0] — 2026-12-01`. Puis :

```sh
git commit -am "gc-copy-button 0.1.0"
git push
```

La version de `packages/gc-copy-button/package.json` doit être `0.1.0` (c’est le cas pour un paquet créé par `npm run new`).

### 3. Vérifier le contenu du paquet

```sh
npm pack --dry-run -w packages/gc-copy-button
```

On doit voir : `LICENSE`, `README.md`, `README.fr.md`, `gc-copy-button.js`, `gc-copy-button.d.ts`, `custom-elements.json`, `vscode.html-custom-data.json`, `package.json`. Le script `prepack` intègre `gc-base` dans `gc-copy-button.js`, puis `postpack` remet le fichier source : `git status` doit rester propre.

### 4. Se connecter à npm (une fois par machine)

```sh
npm whoami     # affiche votre nom si vous êtes déjà connecté
npm login      # sinon : ouvre le navigateur pour se connecter
```

### 5. Publier

```sh
npm publish -w packages/gc-copy-button --access public
```

Si npm demande un code à usage unique (double authentification), ajoutez `--otp 123456` avec le code de votre application. Vérifiez ensuite : `npm view gc-copy-button version` doit afficher `0.1.0`.

### 6. Autoriser GitHub Actions à publier les versions suivantes

Sur <https://www.npmjs.com/package/gc-copy-button> → **Settings** → **Trusted Publisher** → **GitHub Actions** :

- Organization or user : `slone`
- Repository : `gc-components`
- Workflow filename : `release.yml`
- Environment : laisser vide
- cocher **Allow npm publish** (sans cette case, la CI échoue avec `E403 OIDC permission denied`)

Enregistrer. Aucun jeton npm n’est stocké dans GitHub.

**Dans les 48 heures**, publiez une version depuis `release.yml` (section B, par exemple une `0.1.1`) : npm ne garde un trusted publisher que si une vraie publication depuis la CI l’a validé. Sinon son statut passe à **Expired** : supprimez-le et recréez-le avec les mêmes valeurs, puis publiez dans les 48 heures.

### 7. Poser le tag et créer la GitHub Release

```sh
git tag gc-copy-button@0.1.0
git push origin gc-copy-button@0.1.0
```

`release.yml` voit que 0.1.0 est déjà sur npm et ne publie rien. Il ne crée donc pas non plus la GitHub Release : créez-la à la main, à partir du changelog.

```sh
node tools/release.mjs notes gc-copy-button@0.1.0 > /tmp/notes.md
gh release create gc-copy-button@0.1.0 --title "gc-copy-button 0.1.0" --notes-file /tmp/notes.md
```

(Sans le CLI `gh` : sur GitHub, **Releases** → **Draft a new release**, choisir le tag et coller la section du changelog.)

C’est fini : le paquet est sur npm et sur jsDelivr (`https://cdn.jsdelivr.net/npm/gc-copy-button@0.1.0/gc-copy-button.js`). La démo est publiée par `pages.yml` à chaque push sur `main`.

## B. Versions suivantes (automatique)

Une fois le trusted publisher configuré (étape A.6), plus rien ne se publie à la main.

```sh
git switch main && git pull

# 1. Écrire la section de la nouvelle version dans packages/gc-copy-button/CHANGELOG.md :
#    ## [0.2.0] — 2026-12-15

# 2. Monter la version dans package.json (sans créer de commit ni de tag)
npm version 0.2.0 -w packages/gc-copy-button --no-git-tag-version

# 3. Commit, tag, push
git commit -am "gc-copy-button 0.2.0"
git tag gc-copy-button@0.2.0
git push origin main gc-copy-button@0.2.0
```

`release.yml` vérifie que le tag correspond au `package.json`, relance toute la CI (tests Chromium, Firefox, WebKit), publie sur npm **avec provenance**, puis crée la GitHub Release à partir du changelog. Suivez-le dans l’onglet **Actions** du dépôt.

Quelle version choisir ? `0.1.0 → 0.1.1` pour une correction, `0.1.0 → 0.2.0` pour un ajout ; tant qu’on est en `0.x`, une rupture de compatibilité monte aussi le deuxième chiffre. Une préversion (`0.2.0-beta.1`) est publiée sous le dist-tag `next` et marquée « pre-release » sur GitHub.

## En cas de problème

| Symptôme | Cause et solution |
|---|---|
| `Tag gc-x@1.2.0, but packages/gc-x/package.json says 1.1.0` | Le tag ne correspond pas au `package.json`. Supprimer le tag (`git tag -d gc-x@1.2.0 && git push origin :refs/tags/gc-x@1.2.0`), corriger, recommencer. |
| `E403 … OIDC permission denied` | Trusted publisher absent ou **Allow npm publish** pas coché (étape A.6). |
| La publication échoue en CI (`E404` ou `E403`) pour un nouveau paquet | Il n’existe pas encore sur npm : faire la première publication à la main (partie A). |
| `No "## [x.y.z]" section in …/CHANGELOG.md` | Ajouter la section de cette version au changelog. |
| `….js.source exists: a previous pack did not finish` | Un `npm pack` / `publish` interrompu : `mv packages/gc-x/gc-x.js.source packages/gc-x/gc-x.js`. |
