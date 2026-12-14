# `<gc-combobox>`

[English](README.md) · **Français**

Une **liste déroulante avec recherche** (combobox, autocomplétion, « select » filtrable) : un champ texte avec une liste d’options qui se filtre pendant la saisie. Comme un `<select>`, sa valeur est l’une des options et part avec le formulaire ; contrairement à un `<select>`, l’utilisateur trouve une option parmi des centaines en tapant quelques lettres, avec ou sans accents. C’est un Custom Element natif, associé aux formulaires, sans framework ni dépendance, de la famille [gc-components](https://github.com/slone/gc-components) avec [`<gc-toggle-switch>`](../gc-toggle-switch/), [`<gc-segmented-control>`](../gc-segmented-control/), [`<gc-copy-button>`](../gc-copy-button/) et [`<gc-otp-input>`](../gc-otp-input/).

Il suit le [modèle combobox d’ARIA 1.2](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) (liste d’autocomplétion avec sélection automatique) : le focus reste dans le champ texte, les flèches déplacent une surbrillance dans la liste, et les lecteurs d’écran annoncent l’option en surbrillance et le nombre de résultats.

![Page de démonstration : un champ « Country » où « uni » est saisi, et une liste en dessous, Réunion, Tunisia, United Arab Emirates, United Kingdom, United States, avec « uni » en gras dans chaque nom](docs/preview.png)

**Démonstration :** <https://slone.github.io/gc-components/gc-combobox/?lang=fr> (source : [`demo.html`](demo.html), en français et en anglais).

## Installation

Avec npm et un bundler :

```sh
npm install gc-combobox
```

```js
import 'gc-combobox';
```

Depuis le CDN jsDelivr (fixez une version en production) :

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/gc-combobox@0.1.1/gc-combobox.js"></script>
```

Sans npm, il n’y a rien à construire : copiez `gc-combobox.js` depuis le paquet npm (ou jsDelivr) dans votre projet et chargez-le comme module ES. Le module ne définit `<gc-combobox>` qu’une fois, même s’il est importé plusieurs fois.

## Utilisation

```html
<form action="/commande" method="post">
  <label for="fruit">Fruit</label>
  <gc-combobox id="fruit" name="fruit" placeholder="Rechercher…" required>
    <option value="pomme">Pomme</option>
    <option value="banane">Banane</option>
    <option value="myrtille" disabled>Myrtille (hors saison)</option>
    <option value="cerise" selected>Cerise</option>
  </gc-combobox>
</form>
```

Le formulaire reçoit la **valeur** de l’option choisie (`fruit=cerise`), le champ affiche son **libellé**. Les options se lisent comme celles d’un `<select>` : `value` (sinon le texte), `label` (sinon le texte), `disabled`, `selected` (valeur par défaut) et `hidden`. Les changements d’options (ajout, suppression, nouveau texte) sont pris en compte aussitôt.

Les listes longues ou générées peuvent aussi être fournies sous forme de tableau :

```js
const pays = document.querySelector('#pays');
pays.options = [
  { value: 'FR', label: 'France' },
  { value: 'BE', label: 'Belgique' },
  { value: 'CH', label: 'Suisse', disabled: true },
];
// Des chaînes fonctionnent aussi : ['Arial', 'Georgia', 'Verdana'] (valeur = libellé).
// pays.options = null revient aux enfants <option>.
```

Nommez le champ avec un `<label for>`, `aria-label` ou `aria-labelledby`.

### Comportement

- **La saisie** ouvre la liste et garde les options dont le libellé contient le texte (`filter="contains"`, par défaut) ou commence par lui (`filter="starts-with"`). La casse et les accents sont ignorés : « eve » trouve « Évelyne », « cote » trouve « Côte d’Ivoire ». Le passage trouvé est en gras (`<mark>`).
- **La première correspondance est en surbrillance** pendant la saisie : **Entrée** ou **Tab** la choisit.
- **Flèche bas / haut** ouvrent la liste (sur l’option choisie, sinon la première ou la dernière) et déplacent la surbrillance, en revenant au début après la fin et en sautant les options désactivées. **Page suivante / précédente** avancent de 10. **Alt+Flèche bas** ouvre la liste, **Alt+Flèche haut** choisit l’option en surbrillance et la ferme.
- **Entrée** choisit l’option en surbrillance. Liste fermée, elle envoie le formulaire, comme dans un champ texte.
- **Échap** ferme la liste et remet le libellé de la valeur ; un second **Échap** vide le champ.
- **Un clic** sur le champ ou sur la flèche ouvre la liste ; un clic sur une option la choisit ; un clic ailleurs la ferme.
- **Valeur stricte** (par défaut) : la valeur est toujours l’une des options, comme un `<select>`. Quand l’utilisateur quitte le champ, un texte égal au libellé d’une option la choisit, un texte vide efface la valeur, tout autre texte revient au libellé de la valeur.
- **`allow-custom`** : tout texte est accepté, comme un `<input list>` avec un `<datalist>`. La valeur est le texte, ou la valeur de l’option dont le libellé est exactement ce texte. Rien n’est mis en surbrillance pendant la saisie : Entrée garde ce qui a été tapé.
- **La liste** s’ouvre dans la couche supérieure (API Popover) : aucun ancêtre en `overflow: hidden` ne la coupe. Elle a la largeur du champ et s’affiche en dessous, ou au-dessus s’il y a plus de place.

### Options venant d’un serveur

Avec `filter="none"`, le composant affiche toutes les options qu’il a, et c’est la page qui cherche : elle écoute l’événement `search`, envoyé `search-delay` millisecondes après la dernière touche (300 par défaut), met `loading` pendant l’attente, puis remplace `options`.

```html
<label for="ville">Ville</label>
<gc-combobox id="ville" name="ville" filter="none" placeholder="Tapez au moins 2 lettres"></gc-combobox>
```

```js
const ville = document.querySelector('#ville');
let derniere = '';
ville.addEventListener('search', async (e) => {
  const query = (derniere = e.detail.query);
  if (query.trim().length < 2) { ville.options = []; return; }
  ville.loading = true;
  const reponse = await fetch(`/api/villes?q=${encodeURIComponent(query)}`);
  const resultats = await reponse.json(); // [{ value: '75056', label: 'Paris' }, …]
  if (query !== derniere) return; // une réponse plus ancienne, arrivée en retard
  ville.options = resultats;
  ville.loading = false;
});
```

Le texte tapé est conservé quand les options changent. Une valeur fixée avant l’arrivée de ses options (`value="75056"`, ou après un rechargement de la page) est conservée, et affiche son libellé dès qu’une option avec cette valeur apparaît.

## Attributs

| Attribut | Type | Défaut | Description |
|---|---|---|---|
| `value` | texte | `""` | Valeur de l’option choisie. Aussi la valeur par défaut rétablie par `form.reset()`. Sans lui, la première `<option selected>`. |
| `name` | texte | — | Nom du champ dans le formulaire. |
| `placeholder` | texte | — | Texte affiché dans le champ vide. |
| `required` | booléen | `false` | Le formulaire est invalide tant qu’aucune option n’est choisie (aucun texte, avec `allow-custom`). |
| `disabled` | booléen | `false` | Inutilisable, non envoyé. Un `<fieldset>` désactivé a le même effet. |
| `readonly` | booléen | `false` | Peut recevoir le focus et être copié, pas modifié ; la liste ne s’ouvre pas. |
| `allow-custom` | booléen | `false` | Accepte tout texte, pas seulement les options. |
| `filter` | `contains` \| `starts-with` \| `none` | `contains` | Comment les options sont comparées au texte. `none` : toutes les options sont affichées, la page filtre. |
| `search-delay` | nombre | `300` | Millisecondes entre la dernière touche et l’événement `search`. |
| `loading` | booléen | `false` | Affiche « Chargement… » dans la liste et la marque occupée (`aria-busy`). |

## Propriétés, méthodes et événements JavaScript

| Membre | Description |
|---|---|
| `value` | Valeur de l’option choisie (`""` si aucune), ou le texte avec `allow-custom`. La modifier ne déclenche aucun événement. |
| `defaultValue` | L’attribut `value`, sinon la valeur de la première `<option selected>`. |
| `options` | Les options, en objets `{ value, label, disabled }`. Lui donner un tableau remplace les enfants `<option>` ; `null` y revient. |
| `text` (lecture seule) | Le texte du champ. |
| `selectedOption` (lecture seule) | `{ value, label, disabled }` de l’option choisie, ou `null`. |
| `open` | `true` quand la liste est affichée. La modifier ouvre ou ferme la liste. |
| `placeholder`, `allowCustom`, `filter`, `searchDelay`, `loading`, `readOnly`, `disabled`, `required`, `name` | Reflètent les attributs. |
| `form`, `labels`, `validity`, `validationMessage`, `willValidate`, `checkValidity()`, `reportValidity()`, `setCustomValidity()` | Comme sur les champs natifs. |
| `showPicker()` | Ouvre la liste. |
| `clear()` | Vide le champ et lui donne le focus. |
| `select()` | Sélectionne le texte du champ. |
| `focus()` | Donne le focus au champ. |
| `Combobox.registerMessages(lang, { resultsOne, resultsOther, noResults, loading, valueMissing, valueMissingCustom })` | Ajoute ou remplace les textes d’une langue ; `{n}` est remplacé par le nombre de résultats. |

| Événement | Quand |
|---|---|
| `input` | La valeur a changé par une action de l’utilisateur. Remonte (bubbles) et traverse le shadow DOM (composed). |
| `change` | L’utilisateur a choisi une option (ou, avec `allow-custom`, a quitté le champ après avoir changé le texte). Remonte. |
| `search` | L’utilisateur a tapé ; envoyé après `search-delay`. `detail.query` contient le texte. Remonte et traverse le shadow DOM. |
| `toggle` | La liste s’est ouverte ou fermée (lire `open`). Ne remonte pas. |

Aucun événement `input` ni `change` n’est envoyé quand la valeur est fixée en JavaScript.

## Apparence et personnalisation

### Propriétés CSS personnalisées

| Propriété | Défaut | Rôle |
|---|---|---|
| `--combobox-radius` | `0.375em` | Arrondi du champ et de la liste. |
| `--combobox-border` | `1px solid #8b8f98` / `#6b7079` | Bordure du champ (raccourci). |
| `--combobox-background` | `#fff` / `#1e2026` | Fond du champ. |
| `--combobox-color` | `#1b1d22` / `#e6e8ec` | Couleur du texte. |
| `--combobox-padding` | `0.45em 0.6em` | Marge intérieure du champ texte. |
| `--combobox-placeholder-color` | `#5a606b` / `#a3a9b5` | Texte d’exemple et message de la liste. |
| `--combobox-icon-color` | comme le texte d’exemple | Flèche. |
| `--combobox-focus-color` | `#0b57d0` / `#a8c7fa` | Bordure du champ actif, coche. |
| `--combobox-error-color` | `#c62828` / `#ff8a80` | Bordure quand la valeur est invalide, après que l’utilisateur a quitté le champ. |
| `--combobox-popup-background` | comme le champ | Fond de la liste. |
| `--combobox-popup-border-color` | `#d0d4db` / `#3a3f4a` | Bordure de la liste. |
| `--combobox-popup-shadow` | ombre douce | Ombre de la liste. |
| `--combobox-max-height` | `18em` | Hauteur maximale de la liste (moins si la fenêtre est basse). |
| `--combobox-option-padding` | `0.4em 0.6em` | Marge intérieure d’une option. |
| `--combobox-option-active-background` | `#e8effc` / `#2c3a52` | Option en surbrillance. |
| `--combobox-mark-background` | `transparent` | Fond du passage trouvé. |
| `--combobox-mark-font-weight` | `700` | Graisse du passage trouvé. |
| `--combobox-duration` | `120ms` | Durée des animations. |

Les paires sont les valeurs claire / sombre : elles suivent le `color-scheme` de la page via `light-dark()`. L’élément mesure `16em` de large par défaut : réglez `width` dessus comme pour tout champ (`gc-combobox { width: 100%; }`).

```css
/* Arrondi, couleur de marque */
gc-combobox.pill { --combobox-radius: 999px; --combobox-padding: .45em 1em; --combobox-focus-color: #8250df; }
gc-combobox.pill::part(popup) { border-radius: .9em; }

/* Passages trouvés façon surligneur */
gc-combobox { --combobox-mark-background: #fff3a3; --combobox-mark-font-weight: inherit; }
```

### Parts et états personnalisés

| Sélecteur | Cible |
|---|---|
| `::part(field)` | Le cadre autour du champ texte et de la flèche. |
| `::part(input)` | Le champ texte. |
| `::part(toggle)` | La flèche. |
| `::part(popup)` | Le panneau qui contient la liste et son message. |
| `::part(listbox)` | La liste des options. |
| `::part(option)` | Chaque option. |
| `::part(option-active)` | L’option en surbrillance (clavier ou souris). |
| `::part(option-selected)` | L’option qui est la valeur. |
| `::part(option-disabled)` | Les options qu’on ne peut pas choisir. |
| `::part(mark)` | Le passage trouvé dans une option. |
| `::part(check)` | La coche de l’option choisie. |
| `::part(message)` | « Aucun résultat » ou « Chargement… ». |
| `:state(open)` | La liste est affichée. |
| `:state(invalid)` | Invalide, une fois que l’utilisateur a quitté le champ ou tenté d’envoyer le formulaire (comme `:user-invalid`). |
| `:state(disabled)` | Désactivé par l’attribut ou par un `<fieldset>`. |

### Avant le chargement du script

Les textes des `<option>` s’afficheraient en texte brut tant que l’élément n’est pas défini. Masquez-les et réservez la place :

```css
gc-combobox:not(:defined) { display: inline-block; width: 16em; height: 2.4em; visibility: hidden; }
```

## Accessibilité

- **Modèle combobox (ARIA 1.2)** : le champ texte a `role="combobox"`, `aria-autocomplete="list"`, `aria-expanded` et `aria-controls` ; la liste est une `listbox` qui porte le même nom que le champ ; l’option en surbrillance est indiquée par `aria-activedescendant`, si bien que le focus ne quitte jamais le champ texte. Les options sont rendues dans le shadow root, car ces références ne peuvent pas traverser la frontière du shadow DOM ; les `<option>` que vous écrivez ne sont que des données.
- **Nom** : le champ texte reçoit le nom donné par `<label for>`, `aria-label` ou `aria-labelledby` sur l’élément, qui n’atteignent pas le shadow root d’eux-mêmes. Aucun attribut ARIA n’est ajouté à votre HTML.
- **Annonces** : quand la saisie marque une pause, le nombre de résultats (« 3 résultats », « Aucun résultat ») est annoncé par une région live polie, dans la langue de la page (français et anglais intégrés).
- **Erreurs** : après que l’utilisateur a quitté le champ (ou tenté d’envoyer), une valeur manquante met `aria-invalid="true"` et une bordure rouge ; le message du navigateur (« Veuillez sélectionner un élément dans la liste. ») est dans la langue de la page.
- **Clavier** : tout fonctionne sans souris (voir Comportement). Le focus reste dans le champ.
- **Focus visible** : bordure épaisse dans la couleur de focus (contraste de 3:1 ou plus en clair et en sombre) ; l’option en surbrillance a un fond, l’option choisie une coche, pas seulement une couleur.
- **Taille des cibles** : les options font environ 35 px de haut à la taille par défaut (WCAG 2.5.8).
- **Animations réduites** : la flèche ne pivote pas avec `prefers-reduced-motion: reduce`.
- **Contraste élevé** (Windows, `forced-colors`) : couleurs système ; l’option en surbrillance utilise `Highlight` ; un champ invalide a une bordure en tirets.
- **Zoom sur iOS** : le champ garde une taille de police d’au moins 16 px, pour que Safari ne zoome pas la page au focus.

## Pas dans cette version

La sélection de plusieurs valeurs (avec des « chips »), les groupes d’options (`<optgroup>`) et le contenu riche dans les options (icônes, deux lignes) ne sont pas encore pris en charge.

## TypeScript

`gc-combobox.d.ts` est à côté du module. `document.querySelector('gc-combobox')` est typé `Combobox | null`, `options` est typé `ComboboxOption[]`, et `addEventListener('search', …)` reçoit un `CustomEvent<{ query: string }>`.

## Navigateurs

Versions actuelles de Chrome/Edge, Firefox et Safari (2024 et après) : Custom Elements, Shadow DOM avec `delegatesFocus`, custom elements associés aux formulaires (`ElementInternals`), `CustomStateSet` (`:state()`), `adoptedStyleSheets`, `light-dark()`, API Popover (sans elle, la liste s’ouvre sous le champ, dans la page).

## Fichiers

- `gc-combobox.js` : le composant. Le fichier publié est un module ES autonome (le code partagé de `gc-base` y est intégré à l’empaquetage).
- `demo.html` : démonstration de toutes les variantes, en français et en anglais (`?lang=fr` / `?lang=en`).
- `docs/preview.png` : capture utilisée dans les README.
- `test/` : tests Playwright (Chromium, Firefox, WebKit) et audits axe.
- `gc-combobox.d.ts`, `custom-elements.json`, `vscode.html-custom-data.json` : types et métadonnées pour les éditeurs (les deux derniers sont générés par `npm run analyze`).
- `index.html` : redirige vers la démonstration.

## Développement

Aucune étape de build. Depuis la racine du monorepo :

```sh
npm install
npx playwright test packages/gc-combobox
python3 -m http.server 8000   # puis ouvrez http://localhost:8000/packages/gc-combobox/demo.html
```

## Licence

[MIT](LICENSE) © 2026 Chantraine.net
