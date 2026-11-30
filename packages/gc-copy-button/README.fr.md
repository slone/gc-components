# `<gc-copy-button>`

[English](README.md) · **Français**

Un bouton qui copie un texte dans le presse-papiers en un clic : Custom Element natif (le préfixe `gc-` évite les conflits de noms avec d’autres bibliothèques), sans framework ni dépendance, accessible, avec un retour visuel et vocal. Il fait partie de la famille [gc-components](https://github.com/slone/gc-components), avec [`<gc-toggle-switch>`](../gc-toggle-switch/README.fr.md) et [`<gc-segmented-control>`](../gc-segmented-control/README.fr.md), et en suit les conventions.

Par défaut, il se fond dans le texte : un soulignement pointillé et une petite icône « copier » (deux feuilles superposées). Au survol ou au focus clavier, une infobulle indique « Copier » ; après un clic, l’icône devient une coche et l’infobulle affiche « Copié ! ». Il sait aussi copier du HTML mis en forme ou une image, et masquer un secret tout en le copiant en entier.

![Aperçu de la page de démonstration : codes, adresse e-mail et couleurs avec leur icône de copie, un champ de clé d’API, un bloc de code et des variantes stylées](docs/preview.png)

**Démo en ligne :** <https://slone.github.io/gc-components/gc-copy-button/?lang=fr> (source : [`demo.html`](demo.html), en anglais et en français).

## Installation

Avec npm et un bundler :

```sh
npm install gc-copy-button
```

```js
import 'gc-copy-button';
```

Depuis le CDN jsDelivr (fixez une version en production) :

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/gc-copy-button@0.1.0/gc-copy-button.js"></script>
```

Sans npm, il n’y a rien à construire. Copiez `gc-copy-button.js` depuis le paquet npm (ou jsDelivr) dans votre projet et importez-le comme module ES :

```html
<script type="module" src="./gc-copy-button.js"></script>
```

ou, depuis un autre module :

```js
import { CopyButton } from './gc-copy-button.js';
```

Le module ne définit `<gc-copy-button>` qu’une fois, même si le fichier est importé plusieurs fois.

## Utilisation

```html
<!-- Copie son propre texte -->
<p>Votre numéro de commande est <gc-copy-button>FR-2026-11-4821</gc-copy-button>.</p>

<!-- Copie un autre texte que celui affiché -->
<gc-copy-button value="https://example.com/invite/7Gk2pQ">Copier le lien d’invitation</gc-copy-button>

<!-- Copie la valeur actuelle d’un champ, ou le texte d’un élément (par id) -->
<input id="api-key" value="sk_live_51HxQ2e">
<gc-copy-button for="api-key" aria-label="Copier la clé d’API"></gc-copy-button>

<pre id="install"><code>npm install gc-copy-button</code></pre>
<gc-copy-button for="install" aria-label="Copier la commande"></gc-copy-button>
```

Ce qui est copié, dans cet ordre :

1. l’attribut `value`, s’il est présent ;
2. sinon, avec `for="id"`, l’élément de cet id dans le même document ou la même shadow root : la **valeur** d’un `<input>`, `<textarea>`, `<select>`, `<output>` ou d’un custom element associé aux formulaires, le **texte** (sans espaces aux extrémités) de tout autre élément ;
3. sinon le texte de l’élément lui-même, sans espaces aux extrémités.

Sans texte, l’élément n’affiche que l’icône, avec une cible de 24 × 24 px : donnez-lui un `aria-label`.

### Formats : texte, HTML, image, SVG

`format` détermine ce qui va dans le presse-papiers :

| `format` | Presse-papiers | Source |
|---|---|---|
| `text` (par défaut) | texte brut | comme ci-dessus |
| `html` | HTML **et** une version texte brut : collé dans un mail ou un traitement de texte, le contenu garde gras, liens et tableaux ; collé dans un champ simple, il donne un texte propre | le contenu de l’élément, celui de l’élément désigné par `for` (ou d’un `<template>`), ou une chaîne HTML dans `value` |
| `image` | une image PNG | une `<img>`, un `<canvas>` ou un `<svg>` dans l’élément ou désigné par `for` (ou son premier descendant de ces types), ou l’URL d’une image dans `value` |
| `svg` | le **code source** d’un SVG, en texte (et en `image/svg+xml` là où le navigateur l’accepte : les outils de design le collent alors comme une image) | un `<svg>` dans l’élément ou désigné par `for` (ou contenu dedans), ou du code SVG dans `value` ; l’espace de noms `xmlns` est ajouté pour que le code fonctionne comme fichier `.svg` autonome |

```html
<div id="card"><strong>Ada Lovelace</strong><br><a href="https://example.com/ada">example.com/ada</a></div>
<gc-copy-button format="html" for="card">Copier la carte</gc-copy-button>

<canvas id="chart" width="480" height="240"></canvas>
<gc-copy-button format="image" for="chart" aria-label="Copier le graphique"></gc-copy-button>

<gc-copy-button format="image"><img src="logo.png" alt="Notre logo"></gc-copy-button>

<gc-copy-button format="svg" for="logo">Copier le code SVG</gc-copy-button>
```

Les images sont toujours copiées en PNG, le seul type d’image que tous les navigateurs acceptent dans le presse-papiers (Chrome, Edge, Safari et Firefox actuels) : JPEG, WebP, SVG et canvas sont redessinés. Un `<svg>` est dessiné à deux fois sa taille affichée, avec son `currentColor` ; les styles venant des feuilles de style de la page ne suivent pas, stylez-le donc par attributs. Une image d’une autre origine doit être servie avec CORS (attribut `crossorigin` sur l’`<img>`), sinon le navigateur interdit de la lire. Il n’y a pas de solution de repli pour les images : sans `ClipboardItem` (anciens navigateurs, pages en HTTP simple), le bouton affiche l’état d’erreur. Le HTML, lui, en a une.

### Valeurs masquées

`masked` affiche les 4 premiers caractères suivis de puces (`sk_l••••••••`) au lieu du texte ; `masked="2"` en affiche 2. Le texte complet est bien copié. Les lecteurs d’écran entendent « Copier la valeur masquée », jamais le secret. Le texte reste dans le DOM de la page : cela le cache aux regards, ce n’est pas une protection.

```html
<gc-copy-button masked>sk_live_51HxQ2eLkd93ZpQ</gc-copy-button>
```

## Attributs

| Attribut | Type | Défaut | Description |
|---|---|---|---|
| `value` | texte | — | Ce qu’il faut copier à la place du contenu de l’élément : un texte, une chaîne HTML (`format="html"`), l’URL d’une image (`format="image"`) ou du code SVG (`format="svg"`). |
| `for` | id | — | Copie depuis cet élément : la valeur d’un champ, sinon son texte, son HTML ou son image. |
| `format` | `text` \| `html` \| `image` \| `svg` | `text` | Ce qui va dans le presse-papiers (voir [Formats](#formats--texte-html-image-svg)). |
| `masked` | booléen (ou un nombre) | `false` | Affiche les 4 premiers caractères (ou ce nombre) et des puces au lieu du texte. |
| `disabled` | booléen | `false` | Inutilisable ; ne reçoit pas le focus. |
| `icon` | `end` \| `start` \| `none` | `end` | Position de l’icône, ou pas d’icône. |
| `feedback-duration` | nombre (ms) | `2000` | Durée du retour « Copié ! ». |
| `aria-label` | texte | — | Remplace le nom accessible par défaut (voir [Accessibilité](#accessibilité)). |

## Propriétés et méthodes JavaScript

| Membre | Description |
|---|---|
| `value` | Reflète `value` (`null` en son absence). |
| `htmlFor` | Reflète `for`, comme `<label>.htmlFor`. |
| `disabled`, `icon`, `feedbackDuration` | Reflètent les attributs. |
| `target` (lecture seule) | L’élément désigné par `for`, ou `null`. |
| `format`, `masked` | Reflètent les attributs. |
| `textToCopy` (lecture seule) | Le texte brut qu’une copie mettrait maintenant dans le presse-papiers (la version texte avec `html`, `""` avec `image`). |
| `htmlToCopy` (lecture seule) | Le HTML qu’une copie avec `format="html"` mettrait maintenant dans le presse-papiers. |
| `copy()` | Déclenche `copy-request`, copie, affiche le retour, déclenche `copy-success` ou `copy-error`. Renvoie une `Promise<boolean>` (`false` si désactivé ou annulé). Les navigateurs ne l’autorisent que pendant une action de l’utilisateur (dans un gestionnaire `click` ou `keydown`). |
| `CopyButton.registerMessages(lang, { copy, copied, failed, masked, image, svg })` | Ajoute ou remplace les textes d’une langue. |

```js
// Textes allemands, pour tous les boutons de la page en lang="de"
customElements.get('gc-copy-button').registerMessages('de', {
  copy: 'Kopieren', copied: 'Kopiert!', failed: 'Kopieren fehlgeschlagen',
});
```

## Événements

Tous remontent (bubbles) et traversent les shadow roots (composed).

| Événement | `detail` | Quand |
|---|---|---|
| `copy-request` | `{ format, text, html?, source? }` | Juste avant la copie. **Annulable** : `preventDefault()` l’annule (pas de copie, pas de retour, pas d’autre événement). Les écouteurs peuvent modifier `detail.text`, `detail.html` (format html) ou `detail.source` (format image : un élément ou une URL). |
| `copy-success` | `{ format, text, html?, blob? }` | Le contenu est dans le presse-papiers. `html` avec `format="html"`, `blob` (le PNG) avec `format="image"`. |
| `copy-error` | `{ format, text, error }` | Le navigateur a refusé (pas de permission, pas d’action de l’utilisateur, pas de presse-papiers, image non chargée ou d’une autre origine sans CORS). |

```js
document.addEventListener('copy-success', (e) => analytics.track('copy', { text: e.detail.text }));

// Ajouter un paramètre de suivi aux liens copiés, ou refuser la copie
share.addEventListener('copy-request', (e) => {
  if (!user.signedIn) return e.preventDefault();
  e.detail.text += '?ref=partage';
});
```

`copy-request` est envoyé de façon synchrone : modifiez le détail dans l’écouteur lui-même, pas après un `await` (le navigateur n’autorise la copie que pendant l’action de l’utilisateur).

## Apparence et personnalisation

### Propriétés CSS

| Propriété | Défaut | Rôle |
|---|---|---|
| `--copy-underline` | `underline dotted 1px` (65 % de la couleur du texte) | Décoration du texte (raccourci `text-decoration`) ; `none` pour l’enlever. |
| `--copy-underline-hover` | `underline solid 1px` | Décoration au survol et au focus clavier. |
| `--copy-underline-offset` | `0.2em` | Distance entre le texte et son soulignement. |
| `--copy-icon-size` | `0.9em` | Taille de l’icône. |
| `--copy-icon-gap` | `0.3em` | Espace entre le texte et l’icône. |
| `--copy-icon-color` | couleur du texte | Couleur de l’icône au repos. |
| `--copy-hover-color` | couleur du texte | Couleur du texte et de l’icône au survol. |
| `--copy-success-color` | vert `#1a7f37` / `#3fb950` | Coche après une copie. |
| `--copy-error-color` | rouge `#c62828` / `#ff8a80` | Croix et infobulle après un échec. |
| `--copy-flash-color` | couleur de succès à 45 % | Anneau qui pulse autour de l’élément après une copie ; `transparent` le désactive. |
| `--copy-focus-color` | `#0b57d0` / `#a8c7fa` | Anneau de focus. |
| `--copy-tooltip-background` | `#1b1d22` / `#e6e8ec` | Fond de l’infobulle. |
| `--copy-tooltip-color` | `#fff` / `#16181d` | Texte de l’infobulle. |
| `--copy-duration` | `150ms` | Durée des animations. |

Les paires sont les valeurs claires / sombres : elles suivent le `color-scheme` de la page grâce à `light-dark()`.

```css
/* Pastille de code, sans soulignement */
gc-copy-button.chip {
  padding: .1em .5em;
  border-radius: .35em;
  background: #eceef2;
  font-family: ui-monospace, monospace;
  --copy-underline: none;
  --copy-underline-hover: none;
}

/* Couleur de marque */
gc-copy-button.brand {
  --copy-underline: underline dashed 1.5px #8250df;
  --copy-icon-color: #8250df;
  --copy-tooltip-background: #8250df;
}
```

### Parts et états

| Sélecteur | Cible |
|---|---|
| `::part(icon)` | La boîte de l’icône (icônes copie, coche et croix). |
| `::part(tooltip)` | La bulle « Copier » / « Copié ! ». `gc-copy-button::part(tooltip) { display: none }` la supprime. |
| `::part(masked)` | Les caractères et puces affichés avec `masked`. |
| `:state(copied)` | Pendant `feedback-duration` ms après une copie. |
| `:state(error)` | Pendant `feedback-duration` ms après un échec. |
| `:state(icon-only)` | L’élément n’a pas de texte. |

```css
gc-copy-button:state(copied) { background: #dafbe1; }
```

### Slots

| Slot | Contenu |
|---|---|
| (par défaut) | Le texte visible. |
| `icon` | Remplace l’icône de copie. |
| `success-icon` | Remplace la coche. |
| `error-icon` | Remplace la croix. |

```html
<gc-copy-button>ABC-123<svg slot="icon" viewBox="0 0 24 24">…</svg></gc-copy-button>
```

### Avant le chargement du script

Tant que le module n’est pas chargé, le navigateur affiche le texte seul. Pour garder l’aspect dès le premier affichage :

```css
gc-copy-button:not(:defined) { text-decoration: underline dotted; text-underline-offset: .2em; }
```

## Accessibilité

- **Rôle et nom** : `role="button"` via `ElementInternals`, sans ajouter d’attribut ARIA au DOM. Le nom par défaut dit ce que fait le bouton et reprend le texte visible (WCAG 2.5.3, *Étiquette dans le nom*) : « Copier FR-2026-11-4821 » s’il copie son propre texte, son texte (« Copier le lien d’invitation ») s’il copie autre chose, « Copier » s’il n’a pas de texte. Un `aria-label` sur l’élément le remplace.
- **Clavier** : dans l’ordre de tabulation (`tabindex="0"`, sauf si la page en fixe un) ; **Entrée** copie à l’appui, **Espace** au relâchement, comme un bouton natif. Entrée n’envoie pas le formulaire englobant et Espace ne fait pas défiler la page. **Ctrl+C / ⌘C** copie aussi quand le bouton a le focus, sauf si du texte est sélectionné (le navigateur copie alors la sélection). **Échap** masque l’infobulle (WCAG 1.4.13).
- **Retour pour tous** : visuel (coche, couleur et infobulle « Copié ! », pas seulement la couleur) et vocal : une région live polie (`role="status"`) annonce « Copié ! » ou « Échec de la copie », à nouveau à chaque copie. Les textes suivent l’attribut `lang` le plus proche (anglais et français intégrés) et se mettent à jour quand il change.
- **Indication** : l’infobulle « Copier » apparaît au survol (après 400 ms, pour ne pas clignoter) et au focus clavier. Elle n’est pas nécessaire pour comprendre le bouton : le nom le dit déjà. Là où l’API Popover existe (navigateurs actuels), l’infobulle s’affiche dans la top layer : elle n’est jamais coupée par un conteneur en `overflow: hidden`, passe au-dessus des dialogues modaux, se place sous l’élément s’il n’y a pas de place au-dessus, et reste dans la fenêtre horizontalement.
- **Après une copie**, en plus de la coche et de l’infobulle, un anneau pulse brièvement autour de l’élément (`--copy-flash-color`).
- **Sélection de texte** préservée : sélectionner une partie du texte à la souris ne le copie pas.
- **Focus visible** : un anneau pour la navigation au clavier uniquement (`:focus-visible`), et le soulignement devient plein.
- **Taille de cible** : les boutons sans texte font au moins 24 × 24 px (WCAG 2.5.8). Dans une phrase, la cible est le texte lui-même (exception « en ligne »).
- **Contraste** : l’infobulle est en `#fff` sur `#1b1d22` (16:1), et en `#16181d` sur `#e6e8ec` en mode sombre (14:1).
- **Mouvement réduit** : avec `prefers-reduced-motion: reduce`, icônes et infobulle changent sans animation.
- **Contraste élevé** (Windows, `forced-colors`) : couleurs système, l’infobulle reçoit une bordure.
- **Désactivé** : `aria-disabled="true"`, retiré de l’ordre de tabulation.

## Fonctionnement de la copie

Pour le texte, le composant utilise l’API Clipboard asynchrone (`navigator.clipboard.writeText`) ; pour le HTML et les images, `navigator.clipboard.write` avec un `ClipboardItem`. Si elle manque (page servie en HTTP simple, ancien navigateur) ou est refusée, texte et HTML se rabattent sur un `<textarea>` caché, sélectionné et copié avec `document.execCommand('copy')` (avec le HTML, l’événement `copy` ajoute la version HTML). Le textarea est placé dans la shadow root de l’élément : le repli fonctionne aussi dans un `<dialog>` modal, et le focus est rendu ensuite. Si les deux échouent, le bouton affiche l’état d’erreur et déclenche `copy-error`.

Les navigateurs n’autorisent l’écriture dans le presse-papiers que pendant une action de l’utilisateur : les clics et touches sur le bouton conviennent, ainsi que les appels à `copy()` depuis votre propre gestionnaire `click`. Un appel à `copy()` depuis un minuteur ou après une requête réseau peut être refusé (Safari, Firefox).

## TypeScript

`gc-copy-button.d.ts` est à côté du module et est pris en compte à l’import. `document.querySelector('gc-copy-button')` est alors typé `CopyButton | null`, et `addEventListener('copy-success', …)` reçoit un `CustomEvent<CopySuccessDetail>`.

## Navigateurs

Versions actuelles de Chrome/Edge, Firefox et Safari (2024 et après) : Custom Elements, Shadow DOM, `ElementInternals` avec reflet ARIA, `CustomStateSet` (`:state()`), `adoptedStyleSheets`, `light-dark()`, `color-mix()` ; l’API Popover pour l’infobulle (sans elle, l’infobulle se place au-dessus de l’icône, dans l’élément) ; `ClipboardItem` pour le HTML et les images.

## Fichiers

- `gc-copy-button.js` : le composant. Le fichier publié est un module ES autonome (le code partagé `gc-base` y est intégré à la création du paquet) : c’est le seul fichier à copier dans un projet, depuis npm ou jsDelivr.
- `demo.html` : démo de toutes les variantes, en anglais et en français (`?lang=en` / `?lang=fr`).
- `docs/preview.png` : capture utilisée dans les README.
- `test/` : tests Playwright (Chromium, Firefox, WebKit), avec un faux presse-papiers.
- `gc-copy-button.d.ts`, `custom-elements.json`, `vscode.html-custom-data.json` : types et métadonnées pour les éditeurs (les deux derniers sont générés par `npm run analyze`).
- `index.html` : redirige vers la démo.
- `README.md` (anglais), `README.fr.md` (ce document), `CHANGELOG.md`.

## Développement

Pas d’étape de build. Depuis la racine du monorepo :

```sh
npm install
npx playwright test packages/gc-copy-button
python3 -m http.server 8000   # puis ouvrir http://localhost:8000/packages/gc-copy-button/demo.html
```

## Licence

[MIT](LICENSE) © 2026 Chantraine.net
