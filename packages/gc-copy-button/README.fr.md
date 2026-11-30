# `<gc-copy-button>`

[English](README.md) · **Français**

Un bouton qui copie un texte dans le presse-papiers en un clic : Custom Element natif (le préfixe `gc-` évite les conflits de noms avec d’autres bibliothèques), sans framework ni dépendance, accessible, avec un retour visuel et vocal. Il fait partie de la famille [gc-components](https://github.com/slone/gc-components), avec [`<gc-toggle-switch>`](../gc-toggle-switch/README.fr.md) et [`<gc-segmented-control>`](../gc-segmented-control/README.fr.md), et en suit les conventions.

Par défaut, il se fond dans le texte : un soulignement pointillé et une petite icône « copier » (deux feuilles superposées). Au survol ou au focus clavier, une infobulle indique « Copier » ; après un clic, l’icône devient une coche et l’infobulle affiche « Copié ! ».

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

## Attributs

| Attribut | Type | Défaut | Description |
|---|---|---|---|
| `value` | texte | — | Texte à copier à la place du texte de l’élément. |
| `for` | id | — | Copie la valeur ou le texte de cet élément. |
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
| `textToCopy` (lecture seule) | Le texte qu’une copie mettrait maintenant dans le presse-papiers. |
| `copy()` | Copie, affiche le retour, déclenche les événements. Renvoie une `Promise<boolean>`. Les navigateurs ne l’autorisent que pendant une action de l’utilisateur (dans un gestionnaire `click` ou `keydown`). |
| `CopyButton.registerMessages(lang, { copy, copied, failed })` | Ajoute ou remplace les textes d’une langue. |

```js
// Textes allemands, pour tous les boutons de la page en lang="de"
customElements.get('gc-copy-button').registerMessages('de', {
  copy: 'Kopieren', copied: 'Kopiert!', failed: 'Kopieren fehlgeschlagen',
});
```

## Événements

Les deux remontent (bubbles) et traversent les shadow roots (composed).

| Événement | `detail` | Quand |
|---|---|---|
| `copy-success` | `{ text }` | Le texte est dans le presse-papiers. |
| `copy-error` | `{ text, error }` | Le navigateur a refusé (pas de permission, pas d’action de l’utilisateur, pas de presse-papiers). |

```js
document.addEventListener('copy-success', (e) => analytics.track('copy', { text: e.detail.text }));
```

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
- **Clavier** : dans l’ordre de tabulation (`tabindex="0"`, sauf si la page en fixe un) ; **Entrée** copie à l’appui, **Espace** au relâchement, comme un bouton natif. Entrée n’envoie pas le formulaire englobant et Espace ne fait pas défiler la page.
- **Retour pour tous** : visuel (coche, couleur et infobulle « Copié ! », pas seulement la couleur) et vocal : une région live polie (`role="status"`) annonce « Copié ! » ou « Échec de la copie », à nouveau à chaque copie. Les textes suivent l’attribut `lang` le plus proche (anglais et français intégrés) et se mettent à jour quand il change.
- **Indication** : l’infobulle « Copier » apparaît au survol (après 400 ms, pour ne pas clignoter) et au focus clavier. Elle n’est pas nécessaire pour comprendre le bouton : le nom le dit déjà.
- **Sélection de texte** préservée : sélectionner une partie du texte à la souris ne le copie pas.
- **Focus visible** : un anneau pour la navigation au clavier uniquement (`:focus-visible`), et le soulignement devient plein.
- **Taille de cible** : les boutons sans texte font au moins 24 × 24 px (WCAG 2.5.8). Dans une phrase, la cible est le texte lui-même (exception « en ligne »).
- **Contraste** : l’infobulle est en `#fff` sur `#1b1d22` (16:1), et en `#16181d` sur `#e6e8ec` en mode sombre (14:1).
- **Mouvement réduit** : avec `prefers-reduced-motion: reduce`, icônes et infobulle changent sans animation.
- **Contraste élevé** (Windows, `forced-colors`) : couleurs système, l’infobulle reçoit une bordure.
- **Désactivé** : `aria-disabled="true"`, retiré de l’ordre de tabulation.

## Fonctionnement de la copie

Le composant utilise l’API Clipboard asynchrone (`navigator.clipboard.writeText`). Si elle manque (page servie en HTTP simple, ancien navigateur) ou est refusée, il se rabat sur un `<textarea>` caché, sélectionné et copié avec `document.execCommand('copy')`. Le textarea est placé dans la shadow root de l’élément : le repli fonctionne aussi dans un `<dialog>` modal, et le focus est rendu ensuite. Si les deux échouent, le bouton affiche l’état d’erreur et déclenche `copy-error`.

Les navigateurs n’autorisent l’écriture dans le presse-papiers que pendant une action de l’utilisateur : les clics et touches sur le bouton conviennent, ainsi que les appels à `copy()` depuis votre propre gestionnaire `click`. Un appel à `copy()` depuis un minuteur ou après une requête réseau peut être refusé (Safari, Firefox).

## TypeScript

`gc-copy-button.d.ts` est à côté du module et est pris en compte à l’import. `document.querySelector('gc-copy-button')` est alors typé `CopyButton | null`, et `addEventListener('copy-success', …)` reçoit un `CustomEvent<{ text: string }>`.

## Navigateurs

Versions actuelles de Chrome/Edge, Firefox et Safari (2024 et après) : Custom Elements, Shadow DOM, `ElementInternals` avec reflet ARIA, `CustomStateSet` (`:state()`), `adoptedStyleSheets`, `light-dark()`, `color-mix()`.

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
python -m http.server 8000   # puis ouvrir http://localhost:8000/packages/gc-copy-button/demo.html
```

## Licence

[MIT](LICENSE) © 2026 Chantraine.net
