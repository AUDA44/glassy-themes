# Kit Glassy — React / Tailwind / shadcn

Exporté le 02/12/2026 · 98 thème(s) · clair + sombre.

> **Installation automatique** : déposez ce dossier `glassy-kit/` dans les sources du projet, puis collez le contenu de `PROMPT-INSTALLATION.md` dans Lovable, Claude Code ou Cursor.

## Ce que contient ce kit

| Option | Inclus | Réglage par défaut (`glassy.config.ts`) |
|---|---|---|
| Rendu des cartes | ✅ | `classic`, flou ×1 |
| Effets interactifs (reflet, onde, inclinaison 3D, mise en avant) | ✅ | spotlight, ripple |
| Ambiance (halos vivants, liseré aurore, grain, profondeur) | ✅ |  |
| Décors animés des thèmes | ✅ | true |
| Saison automatique | ✅ | true |
| Menu SideBar + barre d’onglets mobile | ✅ | — |
| Économie automatique | ✅ | true |
| Thème Zénith (soleil, lune, météo, vent) | ✅ | au choix dans ThemeSwitcher |

## Installation

1. Copier `src/` et `tailwind.glassy.preset.cjs` dans le projet, puis installer les polices auto-hébergées : `npm i @fontsource/manrope @fontsource/cinzel @fontsource/dm-serif-display @fontsource/dm-sans @fontsource/fraunces @fontsource/montserrat @fontsource/nunito @fontsource/creepster @fontsource/bebas-neue @fontsource/space-grotesk @fontsource/orbitron @fontsource/shippori-mincho @fontsource/playfair-display @fontsource/inter-tight @fontsource/cormorant-garamond @fontsource/bodoni-moda @fontsource/jost @fontsource/limelight @fontsource/fredoka @fontsource/exo-2 @fontsource/press-start-2p @fontsource/abril-fatface @fontsource/atkinson-hyperlegible @fontsource/rye @fontsource/lora @fontsource/chakra-petch @fontsource/shrikhand @fontsource/vt323 @fontsource/luckiest-guy @fontsource/bangers @fontsource/patrick-hand @fontsource/dela-gothic-one @fontsource/zen-maru-gothic @fontsource/chewy @fontsource/michroma @fontsource/bungee @fontsource/rubik @fontsource/archivo-black @fontsource/archivo @fontsource/architects-daughter @fontsource/jetbrains-mono @fontsource/cinzel-decorative @fontsource/cabin-sketch @fontsource/baloo-2` (aucune requête vers Google Fonts).
2. Dans `src/index.css`, en premier : `@import "./styles/glassy-themes.css";` puis `@import "./styles/glassy-effects.css";`, `@import "./styles/glassy-nav.css";`, `@import "./styles/glassy-decors.css";`. Supprimer les blocs `:root` et `.dark` générés par shadcn.
3. Tailwind v3 : `presets: [require("./tailwind.glassy.preset.cjs")]`. Tailwind v4 : importer `glassy-tailwind-v4.css` après les thèmes.
4. Dans `index.html`, coller `glassyInitScript` (fichier `init-script.ts`) dans un `<script>` du `<head>`.
5. S’inspirer de `App.example.tsx` : `<ThemeProvider>`, `<GlassyBackground />`, `<GlassyEffects />`, `<GlassyDecor />`, `<GlassySidebar />`.

## Utiliser les effets

| Effet | Comment l’activer sur un élément |
|---|---|
| Verre | `className="glass"` (rayon `--g-r-card`) ; puces `glass-chip` |
| Reflet lumineux | Automatique sur tout élément `.glass` (souris) |
| Onde au clic | Automatique sur `button`, `[role=button]`, `.glass-chip`, `[data-ripple]` ; exclure avec `data-no-ripple` |
| Inclinaison 3D | Ajouter `data-tilt` (5°) ou `data-tilt="2"` |
| Mise en avant | Mettre les cartes `.glass` dans un conteneur `.glass-group` |
| Liseré aurore | Ajouter la classe `glass-aurora` |
| Halos vivants, grain, profondeur | Automatiques via `<GlassyBackground />` |

Tout se règle à chaud : `const { setRender, setEffects, setGlassIntensity, setDecors, setAutoSeason, setEco } = useTheme();`.

## Menu

`<GlassySidebar sections={...} activeKey={page} onNavigate={setPage} brand={{...}} user={{...}} mobileTabs={[...4 clés]} />` : repliable (bouton rond ou touche `[`), recherche ⌘K, sections, badges, arborescence (`children`), mode nuit, profil. Sous 720 px : barre d’onglets + panneau. Icônes intégrées : `grid, zap, wallet, calendar, message, layers, chart, users, folder, bell, gear, home` ou votre propre ReactNode.

## Saison automatique

Thèmes de saison inclus : Printemps, Été, Saint-Patrick, Fête de la musique, Halloween, Climat (COP31), Black Friday, Noël, Saint-Valentin. Un choix manuel pendant une saison reste prioritaire jusqu’à sa fin. `useSeason()` donne la saison en cours et la prochaine.

## Thème Zénith

Couleurs calculées en direct selon la position du soleil (heure par heure), la lune la nuit (phase et visibilité réelles), la météo (dégagé, nuageux, couvert, brouillard, bruine, pluie, neige, orage) et le vent (aucun, faible, modéré, fort : échelle de Beaufort, rafales comprises). Contraste WCAG AA garanti à chaque minute.

- Importer `glassy-sky.css` avec les autres styles, puis placer `<GlassySky />` une fois sous `<ThemeProvider>` : il ne fait rien tant que le thème `zenith` n’est pas choisi.
- `<GlassySkyPill />` : pastille « 14 h 32 · Nuageux · Vent faible » qui ouvre un panneau (courbe du soleil, lever/coucher, lune, vent, alertes « Pluie dans 1 h »).
- `useSky()` : état du ciel pour vos propres composants (`state.weather.windClass`, `state.moon.visible`, `locate()`, `setCity("Lyon")`…).
- Lieu par défaut : Nantes. `locate()` demande la géolocalisation ; le lieu est mémorisé.
- Démo : `<GlassySky overrides={{ time: Date.parse("2026-06-21T21:30"), kind: "storm", wind: "strong" }} />`.
- Hors ligne ou API indisponible : météo simulée crédible, l’interface ne casse jamais. Animations réduites : image fixe. `eco` : résolution réduite.
- **Licence météo** : l’API gratuite Open-Meteo (sans clé) est réservée à un usage **non commercial** (attribution CC BY 4.0). Pour une appli payante comme une offre SaaS, prendre un abonnement Open-Meteo ou passer `liveWeather={false}` (ciel astronomique réel + météo simulée).

## Prompt Lovable (à copier)

```
Intègre le kit de thèmes Glassy fourni (src/styles/*, src/theme/*, tailwind.glassy.preset.cjs) en suivant README.md.
1. Imports CSS en tête de src/index.css, dans l’ordre du README ; retire les variables shadcn existantes de :root et .dark.
2. Ajoute le preset au tailwind.config.ts sans supprimer la config existante.
3. Enveloppe l’app avec <ThemeProvider>, ajoute <GlassyBackground />, <GlassyEffects />, <GlassyDecor />.
4. Remplace la navigation actuelle par <GlassySidebar> en reprenant les pages existantes (icônes intégrées), avec les 4 pages principales en mobileTabs.
5. Remplace les fonds de cartes opaques par la classe glass ; mets les grilles de cartes dans un conteneur glass-group ; ajoute data-tilt aux cartes d’indicateurs.
6. Ajoute le script anti-flash de init-script.ts dans le <head> de index.html.
7. Ajoute <ThemeSwitcher /> dans la page Paramètres. Ajoute <GlassySky /> sous <ThemeProvider> et <GlassySkyPill /> dans l’en-tête.
8. Vérifie : contraste ≥ 4,5:1 en clair et en sombre, focus visible, animations coupées avec prefers-reduced-motion, aucune régression shadcn.
Ne modifie pas la logique métier ni Supabase.
```

## Limites

- Le verre liquide déforme uniquement dans Chrome et Edge (ailleurs : verre classique).
- Les thèmes intelligents Heure du jour et Météo restent dans le fichier HTML (non exportés) ; Zénith est exporté (voir plus haut).
- Les variables shadcn utilisent une couleur pleine ; le verre translucide est porté par `--g-glass` et `.glass`.
