# `<gc-otp-input>`

[English](README.md) · **Français**

Un champ pour les **codes de vérification** : le mot de passe à usage unique (OTP, « one-time password ») reçu par SMS ou par e-mail, le code de double authentification (2FA / MFA) d’une application, un code PIN ou un code de secours. Chaque caractère a sa case ; la saisie passe à la case suivante, Retour arrière revient en arrière, et un code collé ou rempli automatiquement remplit toutes les cases d’un coup. C’est un Custom Element natif, associé aux formulaires, sans framework ni dépendance, de la famille [gc-components](https://github.com/slone/gc-components) avec [`<gc-toggle-switch>`](../gc-toggle-switch/), [`<gc-segmented-control>`](../gc-segmented-control/) et [`<gc-copy-button>`](../gc-copy-button/).

Sous les cases se trouve **un seul vrai `<input>`**, avec `autocomplete="one-time-code"`. C’est ce qui fait fonctionner ce qui casse d’habitude avec « un champ par case » : le code reçu par SMS proposé au-dessus du clavier d’iOS, les gestionnaires de mots de passe, le collage, l’annulation, le clavier numérique sur téléphone, et les lecteurs d’écran, qui entendent un seul champ (« Code de vérification, code à 6 chiffres »), pas six cases sans nom.

![Aperçu de la page de démonstration : une carte « Consultez votre téléphone » avec six cases, et des variantes : groupes de 3, code PIN masqué, code de secours alphanumérique et code hexadécimal avec caractères d’attente](docs/preview.png)

**Démonstration :** <https://slone.github.io/gc-components/gc-otp-input/?lang=fr> (source : [`demo.html`](demo.html), en français et en anglais).

## Installation

Avec npm et un bundler :

```sh
npm install gc-otp-input
```

```js
import 'gc-otp-input';
```

Depuis le CDN jsDelivr (fixez une version en production) :

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/gc-otp-input@0.1.0/gc-otp-input.js"></script>
```

Sans npm, il n’y a rien à construire : copiez `gc-otp-input.js` depuis le paquet npm (ou jsDelivr) dans votre projet et chargez-le comme module ES. Le module ne définit `<gc-otp-input>` qu’une fois, même s’il est importé plusieurs fois.

## Utilisation

```html
<form action="/verify" method="post">
  <label for="code">Code de vérification</label>
  <gc-otp-input id="code" name="code" required autosubmit></gc-otp-input>
</form>
```

```html
<!-- Code PIN à 4 chiffres, affiché en points -->
<gc-otp-input name="pin" length="4" masked aria-label="Code PIN"></gc-otp-input>

<!-- Code de secours de 8 caractères, en deux groupes : ABCD–1234 -->
<gc-otp-input name="backup" mode="alphanumeric" length="8" group-size="4" aria-label="Code de secours"></gc-otp-input>

<!-- Hexadécimal, avec un caractère d’attente dans les cases vides -->
<gc-otp-input pattern="[0-9A-Fa-f]" length="5" placeholder="○" aria-label="Code d’appairage"></gc-otp-input>
```

Le formulaire reçoit `name=valeur` (`code=123456`), comme un champ texte. Nommez le champ avec un `<label for>`, `aria-label` ou `aria-labelledby` ; sinon, il s’appelle « Code de vérification » (« Verification code » en anglais).

### Comportement

- **La saisie** remplit les cases de gauche à droite ; les caractères non autorisés (lettres dans un code numérique, espaces, tirets) sont ignorés. Une fois toutes les cases remplies, la saisie est ignorée.
- **Retour arrière** efface le caractère précédent. Les **flèches**, **Début** et **Fin** passent d’une case à l’autre ; un **clic** va dans la case visée (ou la première vide). Taper sur une case remplie remplace son caractère.
- **Coller** n’importe où : un code complet remplit toutes les cases, quel que soit ce qui l’entoure (`123 456`, `123-456`, `Votre code : 123456`) ; un morceau de code s’insère au curseur. Les chiffres pleine chasse (claviers asiatiques) sont convertis.
- **Remplissage automatique** : Safari sur iOS et macOS propose le code reçu par SMS ou e-mail au-dessus du clavier, les claviers Android suggèrent les codes des messages récents, et les gestionnaires de mots de passe remplissent les codes TOTP. Pour remplir le code sans action sur Android, voir [WebOTP](#webotp-android) plus bas.
- **Entrée** envoie le formulaire, comme dans un champ texte. Avec `autosubmit`, le formulaire part dès que la dernière case est remplie.
- Les codes se lisent toujours **de gauche à droite**, même dans une page de droite à gauche.

## Attributs

| Attribut | Type | Défaut | Description |
|---|---|---|---|
| `length` | nombre | `6` | Nombre de caractères (1 à 12). |
| `mode` | `numeric` \| `alphanumeric` | `numeric` | Caractères autorisés (`0-9`, ou `A-Z a-z 0-9`) et clavier virtuel. |
| `pattern` | expression régulière | — | Ce que peut être **un** caractère, par exemple `[0-9A-F]`. Remplace les caractères de `mode` (le clavier devient le clavier texte). |
| `value` | texte | `""` | Le code. Aussi la valeur par défaut rétablie par `form.reset()`. |
| `name` | texte | — | Nom du champ dans le formulaire. |
| `required` | booléen | `false` | Le formulaire est invalide tant que le code est vide. |
| `disabled` | booléen | `false` | Inutilisable, non envoyé. Un `<fieldset>` désactivé a le même effet. |
| `readonly` | booléen | `false` | Peut recevoir le focus et être sélectionné, pas modifié. |
| `masked` | booléen | `false` | Affiche des points au lieu des caractères (le champ devient un champ mot de passe). |
| `group-size` | nombre | — | Ajoute un séparateur après chaque groupe de ce nombre de cases (`3` → `123–456`). |
| `placeholder` | caractère | — | Affiché dans les cases vides, par exemple `○`, `·` ou `-`. |
| `autosubmit` | booléen | `false` | Envoie le formulaire (`requestSubmit()`) quand l’utilisateur remplit la dernière case. |
| `autocomplete` | texte | `one-time-code` | Indication de remplissage automatique. À changer seulement pour des codes qui n’arrivent pas par SMS (`off`). |

Un code incomplet (des cases vides) est toujours invalide, `required` ou non.

## Propriétés, méthodes et événements JavaScript

| Membre | Description |
|---|---|
| `value` | Le code. L’affecter garde les caractères autorisés, jusqu’à `length`, sans déclencher d’événement. |
| `defaultValue` | Reflète l’attribut `value`. |
| `length`, `mode`, `pattern`, `masked`, `groupSize`, `placeholder`, `autosubmit`, `autocomplete`, `readOnly`, `disabled`, `required`, `name` | Reflètent les attributs. |
| `complete` (lecture seule) | `true` quand toutes les cases sont remplies. |
| `form`, `labels`, `validity`, `validationMessage`, `willValidate`, `checkValidity()`, `reportValidity()`, `setCustomValidity()` | Comme sur les champs natifs. |
| `clear()` | Vide le champ et lui donne le focus (après un code erroné, par exemple). |
| `select()` | Sélectionne tout le code. |
| `focus()` | Donne le focus au champ. |
| `OtpInput.registerMessages(lang, { label, hintDigits, hintChars, valueMissing, tooShortDigits, tooShortChars })` | Ajoute ou remplace les textes d’une langue ; `{n}` est remplacé par la longueur. |

| Événement | Quand |
|---|---|
| `input` | L’utilisateur a modifié le code (saisie, collage, remplissage automatique). Remonte et traverse le Shadow DOM (`composed`). |
| `change` | Le champ a perdu le focus après une modification par l’utilisateur. Remonte. |
| `complete` | L’utilisateur a rempli la dernière case. `detail.value` contient le code. Remonte, `composed` et **annulable** : `preventDefault()` empêche `autosubmit`. |

Aucun événement n’est déclenché quand la valeur est changée en JavaScript.

### Vérifier le code auprès du serveur

```js
const otp = document.querySelector('gc-otp-input');

otp.addEventListener('complete', async (e) => {
  const ok = await fetch('/api/verify', { method: 'POST', body: e.detail.value }).then((r) => r.ok);
  if (!ok) {
    otp.setCustomValidity('Code incorrect. Vérifiez le SMS et réessayez.');
    otp.reportValidity();
    otp.clear();
  }
});
// Une nouvelle tentative efface l’erreur du serveur.
otp.addEventListener('input', () => otp.setCustomValidity(''));
```

### WebOTP (Android)

Sur Chrome pour Android, l’[API WebOTP](https://developer.mozilla.org/fr/docs/Web/API/WebOTP_API) peut lire le code dans le SMS, avec l’accord de l’utilisateur, sans quitter la page. Le SMS doit se terminer par `@votre-domaine.fr #123456`. Le composant ne l’appelle pas lui-même, car elle dépend du format de vos SMS et de votre domaine :

```js
if ('OTPCredential' in window) {
  const abort = new AbortController();
  otp.form?.addEventListener('submit', () => abort.abort());
  navigator.credentials.get({ otp: { transport: ['sms'] }, signal: abort.signal })
    .then((credential) => { otp.value = credential.code; otp.form?.requestSubmit(); })
    .catch(() => { /* l’utilisateur l’a tapé, ou a refusé */ });
}
```

## Apparence et personnalisation

### Propriétés CSS

| Propriété | Défaut | Rôle |
|---|---|---|
| `--otp-font-size` | `1.5em` | Taille des caractères ; les cases suivent. |
| `--otp-font-family` | héritée | Police des caractères (chiffres tabulaires). |
| `--otp-box-width` | `1.65em` | Largeur d’une case. |
| `--otp-box-height` | `2.1em` | Hauteur d’une case. |
| `--otp-gap` | `0.5em` | Espace entre deux cases. |
| `--otp-group-gap` | `0.75em` | Espace de chaque côté d’un séparateur. |
| `--otp-radius` | `0.3em` | Arrondi des cases. |
| `--otp-border` | `1px solid #8b8f98` / `#6b7079` | Bordure d’une case (raccourci). |
| `--otp-filled-border-color` | `#5b5f68` / `#a3a8b2` | Couleur de bordure d’une case remplie. |
| `--otp-border-color` | comme la bordure | Couleur du séparateur. |
| `--otp-background` | `#fff` / `#1e2026` | Fond d’une case. |
| `--otp-color` | héritée | Couleur des caractères. |
| `--otp-placeholder-color` | 35 % / 40 % de noir / blanc | Couleur du caractère d’attente. |
| `--otp-active-color` | `#0b57d0` / `#a8c7fa` | Bordure et curseur de la case courante. |
| `--otp-error-color` | `#c62828` / `#ff8a80` | Bordures quand le code est invalide, après que l’utilisateur a quitté le champ. |
| `--otp-duration` | `150ms` | Durée des animations. |

Les paires sont les valeurs claires / sombres : elles suivent le `color-scheme` de la page grâce à `light-dark()`. Les cases rétrécissent quand la place manque (petits téléphones).

```css
/* Cases soulignées */
gc-otp-input.underline { --otp-radius: 0; --otp-background: transparent; }
gc-otp-input.underline::part(box) { border-width: 0 0 2px; }

/* En vert une fois complet */
gc-otp-input:state(complete):not(:state(invalid)) { --otp-filled-border-color: #1a7f37; }
```

### Parts et états personnalisés

| Sélecteur | Cible |
|---|---|
| `::part(boxes)` | La rangée de cases. |
| `::part(box)` | Chaque case. |
| `::part(box-filled)` | Les cases qui contiennent un caractère. |
| `::part(box-active)` | La case courante (où ira le prochain caractère), quand le champ a le focus. |
| `::part(separator)` | Le séparateur entre deux groupes. |
| `:state(complete)` | Toutes les cases sont remplies. |
| `:state(invalid)` | Invalide, une fois que l’utilisateur a quitté le champ ou tenté d’envoyer le formulaire (comme `:user-invalid`). |
| `:state(disabled)` | Désactivé par l’attribut ou par un `<fieldset>`. |

### Avant le chargement du script

Réservez la place pour éviter un décalage de mise en page :

```css
gc-otp-input:not(:defined) { display: inline-block; min-height: 3.15em; min-width: 18em; }
```

## Accessibilité

- **Un seul champ**, pas un par case : les lecteurs d’écran annoncent un champ texte avec son nom et une description, « Code de vérification, code à 6 chiffres » (ou « Code PIN, code à 4 chiffres »), et lisent les caractères au fil de la saisie. Les cases sont masquées aux technologies d’assistance.
- **Nom** : le champ, dans le Shadow DOM, reçoit le nom donné par `<label for>`, `aria-label` ou `aria-labelledby` sur l’élément, qui ne l’atteindraient pas seuls. Aucun attribut ARIA n’est ajouté à votre HTML.
- **Erreurs** : quand l’utilisateur quitte le champ (ou tente d’envoyer), un code vide ou incomplet pose `aria-invalid="true"` et des bordures rouges ; le message du navigateur dit ce qui manque (« Veuillez saisir les 6 chiffres du code. »), dans la langue de la page (français et anglais intégrés).
- **Clavier** : tout fonctionne sans souris ; Entrée envoie le formulaire.
- **Focus visible** : la case courante a une bordure épaisse et un curseur, dans la couleur active (contraste d’au moins 3:1 avec le fond, en clair comme en sombre).
- **Taille des cibles** : environ 40 × 50 px à la taille par défaut, plus que 24 × 24 px (WCAG 2.5.8).
- **Pas de limite de temps ni de saut automatique** hors du champ : `autosubmit` est optionnel, et un écouteur de `complete` peut l’annuler.
- **Mouvements réduits** : le curseur ne clignote pas avec `prefers-reduced-motion: reduce`.
- **Contraste élevé** (Windows, `forced-colors`) : couleurs système ; un code invalide a des bordures en tirets, pas seulement une autre couleur.
- **Zoom sur iOS** : le champ garde une taille de police d’au moins 16 px, pour que Safari ne zoome pas la page au focus.

## TypeScript

`gc-otp-input.d.ts` est à côté du module. `document.querySelector('gc-otp-input')` est typé `OtpInput | null`, et `addEventListener('complete', …)` reçoit un `CustomEvent<{ value: string }>`.

## Navigateurs

Versions actuelles de Chrome/Edge, Firefox et Safari (2024 et après) : Custom Elements, Shadow DOM avec `delegatesFocus`, éléments personnalisés associés aux formulaires (`ElementInternals`), `CustomStateSet` (`:state()`), `adoptedStyleSheets`, `light-dark()`.

## Fichiers

- `gc-otp-input.js` : le composant. Le fichier publié est un module ES autonome (le code partagé `gc-base` y est intégré à la publication).
- `demo.html` : démonstration de toutes les variantes, en français et en anglais (`?lang=fr` / `?lang=en`).
- `docs/preview.png` : capture utilisée dans les README.
- `test/` : tests Playwright (Chromium, Firefox, WebKit) et audits axe.
- `gc-otp-input.d.ts`, `custom-elements.json`, `vscode.html-custom-data.json` : types et métadonnées pour les éditeurs (les deux derniers sont générés par `npm run analyze`).
- `index.html` : redirige vers la démonstration.

## Développement

Aucune étape de build. À la racine du monorepo :

```sh
npm install
npx playwright test packages/gc-otp-input
python3 -m http.server 8000   # puis ouvrir http://localhost:8000/packages/gc-otp-input/demo.html
```

## Licence

[MIT](LICENSE) © 2026 Chantraine.net
