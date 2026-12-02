# Mission

Applique le design system « Glassy · Glassy » (glassmorphism : cartes en verre dépoli sur fond de halos colorés) à ce site web, en mode clair ET sombre.

## Contraintes (à respecter strictement)

1. Ne modifie ni le contenu, ni les textes, ni la logique métier, ni les routes, ni les appels API.
2. Détecte la stack du projet (HTML/CSS, React + Tailwind, Next.js + shadcn/ui, Vue, Svelte…) et adapte : variables CSS globales + classes utilitaires, ou mapping Tailwind/shadcn si présent.
3. Toutes les couleurs, ombres, rayons et polices passent par les variables ci-dessous. Aucune couleur codée en dur dans les composants.
4. Travaille par petites étapes et montre-moi le résultat après les étapes 1, 3 et 6.

## Thème inclus

- `glassy` : Glassy (Essentiels · Violet, menthe, rose)

## Étape 1 · Polices (auto-hébergées, sans Google Fonts)

Installe-les avec Fontsource et importe-les au point d’entrée (`main.tsx` ou `app/layout.tsx`). Aucun lien vers `fonts.googleapis.com` : les adresses IP des visiteurs ne doivent pas partir chez Google (RGPD). Site sans npm : télécharge les mêmes fichiers woff2 sur fontsource.org et sers-les toi-même.

```js
npm i @fontsource/manrope

import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "@fontsource/manrope/800.css";
```

## Étape 2 · Variables (copie exacte, dans le CSS global)

Les thèmes s’activent avec deux attributs sur <html> : `data-theme="glassy"` et `data-mode="dark|light"`.

```css
:root, [data-theme="glassy"][data-mode="dark"] {
  --bg: #0A0E1F;
  --text: #F4F5FB;
  --muted: rgba(244,245,251,0.72);
  --glass: rgba(255,255,255,0.07);
  --glass-solid: rgba(30,34,56,0.92);
  --border: rgba(255,255,255,0.16);
  --shadow: 0 10px 40px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.12);
  --blur: 22px;
  --sat: 100%;
  --chip: rgba(255,255,255,0.08);
  --chip-border: rgba(255,255,255,0.18);
  --accent: #8B7CFF;
  --on-accent: #0A0E1F;
  --line: #8B7CFF;
  --grid: rgba(255,255,255,0.1);
  --track: rgba(255,255,255,0.1);
  --good: #6FEBB4;
  --bad: #FF9B9B;
  --c1: #8B7CFF;
  --c2: #4FD8C9;
  --c3: #F7B46B;
  --c4: #2E5BA8;
  --ok-bg: rgba(111,235,180,0.16);
  --ok-fg: #8FF2C6;
  --wait-bg: rgba(247,180,107,0.16);
  --wait-fg: #FBC88E;
  --fail-bg: rgba(255,155,155,0.16);
  --fail-fg: #FFB3B3;
  --halo1: #8B7CFF;
  --halo2: #23A99B;
  --halo3: #D4628F;
  --h1o: 0.5;
  --h2o: 0.35;
  --h3o: 0.28;
  --r-card: 20px;
  --r-panel: 22px;
  --r-ctl: 14px;
  --font-body: 'Manrope', system-ui, sans-serif;
  --font-display: 'Manrope', system-ui, sans-serif;
  --display-weight: 800;
  --display-track: -0.02em;
}
[data-theme="glassy"][data-mode="light"] {
  --bg: #EDEFF7;
  --text: #141833;
  --muted: rgba(20,24,51,0.68);
  --glass: rgba(255,255,255,0.55);
  --glass-solid: rgba(255,255,255,0.92);
  --border: rgba(255,255,255,0.85);
  --shadow: 0 10px 40px rgba(31,38,80,0.12), inset 0 1px 0 rgba(255,255,255,0.9);
  --blur: 22px;
  --sat: 100%;
  --chip: rgba(255,255,255,0.6);
  --chip-border: rgba(20,24,51,0.1);
  --accent: #8B7CFF;
  --on-accent: #0A0E1F;
  --line: #6F5FE8;
  --grid: rgba(20,24,51,0.09);
  --track: rgba(20,24,51,0.08);
  --good: #0B7A4F;
  --bad: #B42F2F;
  --c1: #8B7CFF;
  --c2: #1E9E90;
  --c3: #D27A1E;
  --c4: #2E5BA8;
  --ok-bg: rgba(11,122,79,0.12);
  --ok-fg: #0B6B45;
  --wait-bg: rgba(210,122,30,0.14);
  --wait-fg: #8A4E0A;
  --fail-bg: rgba(180,47,47,0.1);
  --fail-fg: #A12828;
  --halo1: #8B7CFF;
  --halo2: #23A99B;
  --halo3: #D4628F;
  --h1o: 0.35;
  --h2o: 0.28;
  --h3o: 0.22;
  --r-card: 20px;
  --r-panel: 22px;
  --r-ctl: 14px;
  --font-body: 'Manrope', system-ui, sans-serif;
  --font-display: 'Manrope', system-ui, sans-serif;
  --display-weight: 800;
  --display-track: -0.02em;
}
```

## Étape 3 · Règles de style

- **Page** : `background: var(--bg); color: var(--text); font-family: var(--font-body);` hauteur minimale 100dvh.
- **Halos** : 3 cercles fixes derrière le contenu (`position: fixed; z-index: 0; pointer-events: none; border-radius: 50%`), couleurs `--halo1..3`, opacités `--h1o..3`, `filter: blur(120px)`, tailles 560 / 520 / 420 px, placés en haut à gauche, en bas à droite et à droite au tiers de la hauteur. Le contenu passe au-dessus (`position: relative; z-index: 1`).
- **Cartes, panneaux, barre latérale, modales** : classe `.glass` = `background: var(--glass); border: 1px solid var(--border); box-shadow: var(--shadow); backdrop-filter: blur(var(--blur)) saturate(var(--sat)); -webkit-backdrop-filter: idem;` rayon `--r-card` (cartes) ou `--r-panel` (grands blocs). Repli obligatoire : `@supports not (backdrop-filter: blur(1px)) { .glass { background: var(--glass-solid); } }`.
- **Titres** : `font-family: var(--font-display); font-weight: var(--display-weight); letter-spacing: var(--display-track); color: var(--title, var(--text));`.
- **Texte secondaire** : `var(--muted)`. Jamais de gris générique.
- **Bouton principal** : fond `var(--accent)`, texte `var(--on-accent)`, rayon `--r-ctl`, hauteur min 44 px. **Boutons secondaires, puces, champs** : fond `var(--chip)`, bordure `var(--chip-border)`.
- **Liens et focus** : couleur `var(--accent)` ; `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }`.
- **Statuts** : succès `--ok-bg`/`--ok-fg`, attente `--wait-bg`/`--wait-fg`, erreur `--fail-bg`/`--fail-fg`, toujours avec un mot ou une icône (jamais la couleur seule).
- **Graphiques** : séries `--c1` à `--c4`, courbe principale `--line`, grilles `--grid`, fonds de jauges `--track`, hausse `--good`, baisse `--bad`.
- **Détails** : `::selection` teintée d’accent, `accent-color` et `caret-color: var(--accent)`, chiffres tabulaires (`font-variant-numeric: tabular-nums`) dans les tableaux et indicateurs.

## Étape 4 · Mode clair / sombre

- Ajoute un bouton Système / Clair / Sombre dans l’en-tête ou les paramètres.
- Applique `data-theme` et `data-mode` sur <html> ; en mode Système, suis `prefers-color-scheme` et réagis à son changement.
- Mémorise le choix (localStorage, clés `glassy-theme` et `glassy-mode`).
- Script anti-flash inline dans <head>, avant tout autre script : lire localStorage et poser les attributs avant le premier rendu.
- Si le projet utilise Tailwind avec `darkMode: "class"`, ajoute aussi la classe `dark` en mode sombre.

## Étape 5 · Mouvement

- Transitions courtes : 120 ms (survol, clic), 240 ms (changements d’état), 400 ms (panneaux) ; courbe `cubic-bezier(0.16, 1, 0.3, 1)` à l’entrée.
- Au clic sur un bouton : `transform: scale(0.97)`. Animer uniquement `transform` et `opacity`.
- Tout s’arrête sous `@media (prefers-reduced-motion: reduce)`.

## Étape 5 bis · Jetons de mouvement et intensité du verre

```css
:root {
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in: cubic-bezier(0.4, 0, 1, 1);
  --ease-std: cubic-bezier(0.2, 0, 0, 1);
  --dur-1: 120ms; --dur-2: 240ms; --dur-3: 400ms;
  --gi: 1;
}
/* ---------- Intensité du flou ---------- */
.glass { -webkit-backdrop-filter: blur(calc(var(--blur) * var(--gi))) saturate(var(--sat, 100%)); backdrop-filter: blur(calc(var(--blur) * var(--gi))) saturate(var(--sat, 100%)); }
```
Pose `--gi: 1` sur :root.

## Effets interactifs

Pose sur <html> les attributs `data-g-spotlight="on"`, `data-g-ripple="on"`, `data-g-tilt="off"`, `data-g-focus="off"`.
- **Reflet lumineux** : sur `pointermove` (souris uniquement, throttlé par requestAnimationFrame), pose `--mx`/`--my` (position du pointeur dans la carte) et la classe `g-lit` sur la carte `.glass` survolée ; position relative et `isolation: isolate` si nécessaire.
```css
/* ---------- Reflet lumineux (useSpotlight) ---------- */
:root { --spec-ring: rgba(255, 255, 255, 0.55); }
[data-mode="light"] { --spec-ring: color-mix(in srgb, var(--accent) 55%, transparent); }
[data-g-spotlight="on"] .glass.g-lit::before {
  content: ""; position: absolute; inset: 0; z-index: -1; border-radius: inherit; padding: 1px; pointer-events: none;
  background: radial-gradient(380px circle at var(--mx, 50%) var(--my, -40%), var(--spec-ring), transparent 55%);
  -webkit-mask: linear-gradient(rgba(0,0,0,0.38) 0 0) border-box, linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0) border-box; -webkit-mask-composite: source-over, xor;
  mask: linear-gradient(rgba(0,0,0,0.38) 0 0) border-box, linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0) border-box; mask-composite: add, exclude;
  animation: g-fade var(--dur-3) var(--ease-std);
}
@keyframes g-fade { from { opacity: 0; } }
```
- **Onde au clic** : sur `pointerdown` d’un bouton, ajoute un `<span class="g-rpl"><i style="--x;--y;--d"></i></span>` (diamètre = 2× la plus grande distance au coin), retiré après 600 ms.
```css
/* ---------- Onde au clic (useRipple) ---------- */
.g-rpl { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; pointer-events: none; }
.g-rpl i { position: absolute; width: var(--d); height: var(--d); left: var(--x); top: var(--y); margin: calc(var(--d) / -2) 0 0 calc(var(--d) / -2); border-radius: 50%;
  background: currentColor; opacity: 0.22; transform: scale(0); animation: g-ripple 520ms var(--ease-out) forwards; }
@keyframes g-ripple { to { transform: scale(1); opacity: 0; } }
:where(button, [role="button"]):active { transform: scale(0.97); }
:where(button, [role="button"]) { transition: transform var(--dur-1) var(--ease-std); }
```

## Menu latéral et barre d’onglets mobile

- **Ordinateur** : menu latéral en verre, 272 px, collé en haut (`position: sticky`), repliable en rail d’icônes de 78 px via un bouton rond (chevron) à cheval sur le bord droit, ou la touche `[`. État mémorisé.
- En haut : logo rond + nom + sous-titre, puis recherche « Rechercher une page » (filtre en direct, ⌘K/Ctrl+K, Entrée ouvre le premier résultat).
- Sections titrées (« Principal », « Espace de travail ») ; éléments de 42 px avec icône au trait, badge compteur (accent pour les messages), pastille, élément actif cerclé ; un surlignage glisse sous l’élément survolé.
- Dossier repliable (ex. Projets) avec lignes d’arborescence et points de couleur ; en bas : interrupteur « Mode nuit » et carte profil (avatar avec pastille en ligne).
- **Replié** : icônes seules centrées, sections en séparateurs, badges en petits points, infobulle à droite au survol (« Messages 3 »).
- **Mobile (≤ 720 px)** : barre d’onglets fixe en bas (4 onglets + « Plus »), libellés, badges, zone de geste iPhone (`env(safe-area-inset-bottom)`) ; « Plus » ouvre le menu complet dans un panneau qui monte du bas (fond assombri, glisser vers le bas ou Échap pour fermer).
- Mesures : rayon 26 px (panneau), 14 px (éléments), 50 % en mode replié ; transitions 360 ms `cubic-bezier(0.16, 1, 0.3, 1)` ; lueur de la couleur d’accent en bas du menu ; cibles tactiles ≥ 44 px ; toutes les couleurs via les variables du thème.

## Transitions cinéma entre thèmes

Au changement de thème, utilise `document.startViewTransition` (avec `flushSync` en React) : le nouveau thème s’étend en cercle depuis le point cliqué (masque `radial-gradient` animé via `@property --vt-r`, bord adouci de 110 px, saturation +80 % qui retombe), l’ancien recule (`scale(0.92)`, flou 10 px, luminosité 65 %) en 1,05 s `cubic-bezier(0.7,0,0.2,1)`.
- Une onde couleur accent suit le bord du cercle, puis les cartes `.glass` visibles arrivent en cascade (rotateX 24° → 0, +60 ms par carte).
- Sans View Transitions : onde + cascade seulement. `prefers-reduced-motion` : changement instantané.

## Thème intelligent « Zénith » (ciel vivant)

Ajoute un thème `zenith` (« Zénith », catégorie Intelligents) dont les couleurs sont **calculées en direct** et réinjectées toutes les minutes dans une balise <style id="zenith-vars"> qui définit `[data-theme="zenith"][data-mode="dark|light"]` avec les mêmes variables que ci-dessus.
- **Astronomie** : utilise la librairie npm `suncalc` (position et heures du soleil, position, phase et lever de la lune). Lieu par défaut Nantes (47.2184, -1.5536), bouton « Ma position » (géolocalisation, mémorisée).
- **Météo réelle** : `https://api.open-meteo.com/v1/forecast?latitude=…&longitude=…&current=weather_code,cloud_cover,precipitation,wind_speed_10m,wind_gusts_10m,wind_direction_10m&hourly=weather_code,cloud_cover,precipitation,wind_speed_10m,wind_gusts_10m&forecast_hours=14&past_hours=1&timezone=auto&timeformat=unixtime`. Cache 20 min (localStorage). En cas d’échec : météo simulée crédible, jamais d’erreur visible.
- **Ciels** (code WMO) : 0-1 dégagé, 2 nuageux, 3 couvert, 45-48 brouillard, 51-57 bruine, 61-67 et 80-82 pluie, 71-77 et 85-86 neige, 95-99 orage.
- **Vent** (km/h, rafales comprises) : < 6 pas de vent ; 6-19 faible ; 20-38 modéré ; ≥ 39 ou rafales ≥ 50 fort. Toujours affiché en mots, avec la direction (N, NE…).
- **Couleurs** selon la hauteur du soleil (° : 0 = heure bleue, 8 = heure dorée, 30 = jour, -6 = nuit, -4 = aube / crépuscule) : interpole le dégradé du fond (`--bg`, 2 couleurs, haut/bas) entre nuit indigo, aube rose-orangé, jour bleu, heure dorée ambre ; désature et assombrit avec la couverture nuageuse et la pluie. Mode sombre automatique quand le soleil est sous -3°.
- Halo 1 = lueur du soleil (ou de la lune la nuit si visible, intensité selon la phase), halo 2 = ciel, halo 3 = horizon. Accent : bleu le jour, ambre à l’heure dorée, pervenche la nuit.
- **Contraste** : après chaque calcul, éclaircis ou assombris `--text`, `--accent`, `--good`, `--bad` jusqu’à ≥ 4,5:1 (texte ≥ 7:1) sur le fond, en clair et en sombre.
- **Calque ciel** (`position: fixed; inset: 0; z-index: 0; pointer-events: none; aria-hidden`) : soleil (disque + halo) et lune (croissant SVG fidèle à la phase) qui suivent leur trajectoire réelle (azimut → x, hauteur → y) ; canvas pour nuages (nombre et opacité selon la couverture, vitesse selon le vent), pluie / neige inclinées selon le vent, étoiles la nuit par ciel dégagé, un éclair discret toutes les 7 à 15 s en cas d’orage. 30 images/s maximum quand il pleut, 10 sinon ; arrêt quand l’onglet est caché ; image fixe sous `prefers-reduced-motion`.
- **Pastille** dans l’en-tête « 14 h 32 · Nuageux · Vent faible » ouvrant un panneau : courbe du soleil sur 24 h avec point « maintenant », lever / coucher, phase de lune, ciel, vent avec flèche, alertes (« Pluie dans 1 h », « Vent fort vers 17 h ») et les 6 prochaines heures.
- **Vitre vivante** (canvas fixe au-dessus du contenu, `pointer-events: none`) : gouttes de pluie en lentilles (ciel inversé, reflet, bord lumineux) qui grossissent, glissent selon le vent et fusionnent ; givre ramifié sur les bords sous 1,5 °C ; buée à l’aube humide ou par brouillard (flou réel `backdrop-filter` masqué) que l’utilisateur essuie à la souris ou au doigt et qui revient en ~20 s ; les cartes s’illuminent à chaque éclair. Densité réduite si l’affichage ralentit.
- Mentionne « Météo : Open-Meteo » (CC BY 4.0). L’API gratuite est réservée à un usage non commercial.
Si le kit React Glassy est disponible, utilise plutôt ses fichiers `sky-core.ts`, `sky-render.ts`, `useSky.ts`, `GlassySky.tsx` et `glassy-sky.css` (déjà testés).

## Économie automatique

Mesure les images par seconde avec requestAnimationFrame quand un effet lourd est actif (halos vivants, liseré aurore, grain, profondeur, verre liquide ou holographique) ; si < 40 images/s pendant 2 secondes, coupe ces effets et affiche « Effets allégés pour garder la fluidité ». Interrupteur dans les paramètres.

## Étape 6 · Vérifications avant de me rendre la main

- [ ] Contraste ≥ 4,5:1 pour tout texte courant, en clair ET en sombre (≥ 3:1 pour les gros titres et icônes utiles).
- [ ] Focus clavier visible partout, ordre de tabulation logique.
- [ ] Aucune couleur codée en dur restante dans les composants.
- [ ] Rendu correct à 375 px de large, sans défilement horizontal.
- [ ] Repli sans `backdrop-filter` lisible (Firefox ancien, mode économie).
- [ ] Aucune régression fonctionnelle.

Résume ensuite les fichiers modifiés et ce qui reste éventuellement à ajuster.
