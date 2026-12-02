# Installer le kit de thèmes Glassy dans ce projet

Tu es chargé d’intégrer un kit de thèmes déjà écrit et testé. **Ne réécris pas son code** : copie les fichiers tels quels, puis branche-les sur l’application existante.

**Kit** : 99 thèmes (Glassy, Orange, Mystère, Ardoise, Azur, Saint-Valentin…), modes clair et sombre, effets interactifs, ambiance, décors animés, saison automatique, menu latéral et barre d’onglets mobile, économie automatique, thème Zénith (ciel, météo, vent en direct).

## Règles

1. Ne modifie ni la logique métier, ni les routes, ni les appels API, ni la base de données (Supabase ou autre), ni les textes.
2. Ne supprime aucun composant existant ; remplace seulement ce qui est indiqué.
3. Copie le code du kit **à l’identique** (pas de reformatage, pas de « simplification »). Seuls les chemins d’import peuvent être adaptés.
4. Travaille étape par étape ; à la fin de chaque étape, vérifie que le projet compile.
5. En cas de doute ou de conflit, arrête-toi et pose-moi la question.

## Étape 1 · Trouver le kit

- Cherche le dossier `glassy-kit/` dans le projet (souvent à la racine). S’il n’existe pas, utilise les fichiers joints à ce message en recréant la même arborescence.
- Si des fichiers manquent par rapport à la liste ci-dessous, arrête-toi et dis-moi lesquels.

```
App.example.tsx
README.md
src/styles/glassy-decors.css
src/styles/glassy-effects.css
src/styles/glassy-nav.css
src/styles/glassy-sky.css
src/styles/glassy-tailwind-v4.css
src/styles/glassy-themes.css
src/theme/GlassyBackground.tsx
src/theme/GlassyDecor.tsx
src/theme/GlassyEffects.tsx
src/theme/GlassySidebar.tsx
src/theme/GlassySky.tsx
src/theme/GlassyTabBar.tsx
src/theme/ThemeProvider.tsx
src/theme/ThemeSwitcher.tsx
src/theme/cinema.ts
src/theme/decors.ts
src/theme/effects.ts
src/theme/fonts.ts
src/theme/glassy.config.ts
src/theme/icons.tsx
src/theme/init-script.ts
src/theme/nav-types.ts
src/theme/season.ts
src/theme/sky-core.ts
src/theme/sky-glass.ts
src/theme/sky-render.ts
src/theme/theme-context.ts
src/theme/themes.ts
src/theme/types.ts
src/theme/useSky.ts
tailwind.glassy.preset.cjs
```

## Étape 2 · Détecter la stack

- Lis `package.json` : Vite + React, Next.js (App Router ou Pages), Remix… ; TypeScript ou non.
- Tailwind : v3 si `tailwind.config.*` existe, v4 si le CSS global contient `@import "tailwindcss"` ; shadcn/ui si `components.json` existe.
- Note l’alias d’import (`@/` → `src/`) et le fichier CSS global (`src/index.css`, `app/globals.css`…).
- Annonce-moi en une ligne ce que tu as détecté avant de continuer.

## Étape 3 · Copier les fichiers

- `glassy-kit/src/theme/*` → `src/theme/` (si ce dossier existe déjà avec d’autres fichiers, utilise `src/glassy/` et adapte les imports).
- `glassy-kit/src/styles/*` → `src/styles/`.
- `glassy-kit/tailwind.glassy.preset.cjs` → racine du projet (Tailwind v3 seulement).
- Next.js App Router : ajoute `"use client";` en première ligne de chaque fichier `.tsx` du kit et de `useSky.ts`.
- Sans TypeScript : garde les fichiers `.ts/.tsx` si le bundler les accepte, sinon arrête-toi et demande-moi.

## Étape 4 · Styles

- En tête du CSS global, dans cet ordre : `@import "./styles/glassy-themes.css";` puis `@import "./styles/glassy-effects.css";` puis `@import "./styles/glassy-nav.css";` puis `@import "./styles/glassy-decors.css";` puis `@import "./styles/glassy-sky.css";` (adapte le chemin relatif).
- shadcn/ui : supprime les variables de couleur existantes de `:root` et `.dark` (le kit les fournit par thème) ; garde le reste.
- Tailwind v3 : ajoute `presets: [require("./tailwind.glassy.preset.cjs")]` au `tailwind.config` sans retirer la configuration existante.
- Tailwind v4 : importe en plus `./styles/glassy-tailwind-v4.css` **après** `glassy-themes.css`.

## Étape 5 · Polices

- Installe les polices auto-hébergées (le kit les importe dans `src/theme/fonts.ts`, chargé par `ThemeProvider`) : `npm i @fontsource/manrope @fontsource/cinzel @fontsource/dm-serif-display @fontsource/dm-sans @fontsource/fraunces @fontsource/montserrat @fontsource/nunito @fontsource/creepster @fontsource/bebas-neue @fontsource/space-grotesk @fontsource/orbitron @fontsource/shippori-mincho @fontsource/playfair-display @fontsource/inter-tight @fontsource/cormorant-garamond @fontsource/bodoni-moda @fontsource/jost @fontsource/limelight @fontsource/fredoka @fontsource/exo-2 @fontsource/press-start-2p @fontsource/abril-fatface @fontsource/atkinson-hyperlegible @fontsource/rye @fontsource/lora @fontsource/chakra-petch @fontsource/shrikhand @fontsource/vt323 @fontsource/luckiest-guy @fontsource/bangers @fontsource/patrick-hand @fontsource/dela-gothic-one @fontsource/zen-maru-gothic @fontsource/chewy @fontsource/michroma @fontsource/bungee @fontsource/rubik @fontsource/archivo-black @fontsource/archivo @fontsource/architects-daughter @fontsource/jetbrains-mono @fontsource/cinzel-decorative @fontsource/cabin-sketch @fontsource/baloo-2`.
- Supprime tout lien vers `fonts.googleapis.com` ou `fonts.gstatic.com` déjà présent : les polices ne doivent plus passer par Google (RGPD).

## Étape 6 · Script anti-flash

- Le contenu de la constante `glassyInitScript` (fichier `init-script.ts`) doit s’exécuter dans `<head>` avant tout autre script.
- Vite : `<script>…</script>` inline dans `index.html` (copie le texte de la constante, pas l’import).
- Next.js : dans `app/layout.tsx`, `<script dangerouslySetInnerHTML={{ __html: glassyInitScript }} />` dans `<head>`, et `suppressHydrationWarning` sur `<html>`.

## Étape 7 · Brancher les composants

- Enveloppe toute l’application, au plus haut niveau, avec : `<ThemeProvider>`, `<GlassyBackground />`, `<GlassyEffects />`, `<GlassyDecor />`, `<GlassySky />` (les trois derniers juste à l’intérieur de `<ThemeProvider>`, avant le contenu).
- Next.js App Router : crée un composant client `GlassyProviders` qui contient tout cela, et utilise-le dans `app/layout.tsx`.
- Le contenu de l’appli doit être au-dessus des calques décoratifs : conteneur principal en `position: relative; z-index: 1`, avec la classe `glassy-app`.
- Inspire-toi de `glassy-kit/App.example.tsx`.

## Étape 8 · Menu

- Remplace la navigation actuelle par `<GlassySidebar>` en reprenant **toutes** les pages existantes, dans le même ordre, regroupées en 2 ou 3 sections.
- Icônes intégrées : `home`, `grid`, `zap`, `wallet`, `calendar`, `message`, `layers`, `chart`, `users`, `folder`, `bell`, `gear`, `search`, `sun`, `moon`, `more` ; sinon passe une icône existante du projet (lucide-react…).
- `activeKey` = page courante (selon le routeur), `onNavigate` = navigation du routeur (`useNavigate`, `useRouter`…).
- `mobileTabs` = les 4 pages principales ; `brand` et `user` avec les vraies données si elles existent (sinon laisse vides).

## Étape 9 · Appliquer le verre

- Cartes, panneaux, modales : remplace le fond opaque par la classe `glass` (garde le padding et la mise en page).
- Grilles de cartes : conteneur `glass-group`. Cartes d’indicateurs : attribut `data-tilt`. Une seule carte mise en avant : `glass-aurora`.
- Remplace les couleurs codées en dur par les variables (`var(--g-accent)`, `var(--g-text)`, `var(--g-muted)`…) ou les classes shadcn.

## Étape 10 · Réglages

- Ajoute `<ThemeSwitcher />` dans la page Paramètres (crée une section « Apparence » si besoin).

## Étape 11 · Thème Zénith

- Ajoute `<GlassySkyPill />` dans l’en-tête (à droite) ; elle n’apparaît qu’avec le thème Zénith.
- La météo vient d’Open-Meteo (sans clé). **Usage non commercial uniquement** en version gratuite : si l’application est payante, demande-moi s’il faut passer `liveWeather={false}` à `<GlassySky />` et à `<GlassySkyPill />`.
- Si l’application a une Content Security Policy, autorise `https://api.open-meteo.com` et `https://geocoding-api.open-meteo.com` dans `connect-src`.

## Étape 12 · Vérifier

- [ ] `npm run build` (ou équivalent) sans erreur ni avertissement TypeScript nouveau.
- [ ] Changement de thème et de mode sans flash au rechargement.
- [ ] Contraste lisible en clair et en sombre sur toutes les pages (texte ≥ 4,5:1).
- [ ] Rendu correct à 375 px de large, sans défilement horizontal, barre d’onglets visible en bas.
- [ ] Animations coupées avec `prefers-reduced-motion`.
- [ ] Toutes les pages et fonctions marchent comme avant (connexion, données, formulaires).

## Étape 13 · Ranger

- Déplace `glassy-kit/README.md` vers `docs/glassy.md`, puis supprime le dossier `glassy-kit/`.
- Résume-moi : stack détectée, fichiers créés, fichiers modifiés, points à ajuster.
