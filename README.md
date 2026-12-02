# Glassy themes

100 thèmes glassmorphism (cartes en verre dépoli sur fond de halos colorés), en clair et en sombre, réunis dans un seul fichier HTML. On choisit un thème, on le règle, puis on l'exporte en kit React ou en prompt prêt à coller dans Lovable, Claude Code ou Cursor.

Démo en ligne : https://auda44.github.io/glassy-themes/

![Transitions, photo magique et vitre vivante](docs/captures/effets-v3.jpg)

## Ce qu'il y a dedans

La démo est un faux tableau de bord qui a l'air vivant : les chiffres bougent, il y a un indicateur « en direct », des notifications, un menu latéral repliable et une barre d'onglets sur mobile. Tout tient dans `index.html` et le dossier `fonts/`, sans serveur ni build. On peut l'ouvrir en double-cliquant dessus. Aucune donnée ne part chez Google : les polices sont hébergées avec le projet.

Les thèmes sont rangés par familles : essentiels, ambiances, cinéma, cartoon et BD, arts graphiques, sport, saisons et fêtes (avec bascule automatique selon la date), accessibilité. Chacun passe le contraste WCAG AA en clair comme en sombre, et un rapport le vérifie dans l'onglet Créer.

Côté réglages, on trouve six rendus du verre (classique, liquide, holographique, mat, argile, néo-brutal), un curseur d'arrondi, des effets au survol et au clic, des décors animés et un mode économie qui coupe ce qui coûte cher quand la machine rame.

## Trois choses à essayer en premier

Changer de thème. Le nouveau s'étend en cercle depuis le clic, l'ancien recule en se floutant, puis les cartes arrivent une par une.

Glisser une photo n'importe où sur la page (ou onglet Créer, « Photo magique »). Elle est analysée en deux secondes : couleurs, ambiance, police, formes et décor sont choisis tout seuls, le thème reçoit un nom, et la photo peut passer en fond derrière le verre. Le voile posé dessus est calculé pour que le texte reste lisible partout. Rien n'est envoyé sur Internet.

Ouvrir le thème Zénith, celui qui s'affiche par défaut. Il suit le soleil minute par minute, la lune la nuit (avec sa vraie phase), la météo réelle et le vent sur quatre niveaux. Quand il pleut, des gouttes se posent sur l'écran et glissent. Quand il gèle, du givre apparaît sur les bords. À l'aube, la buée s'essuie à la souris ou au doigt. La ville par défaut est Nantes, on peut en choisir une autre ou utiliser sa position.

![Zénith à différents moments de la journée](docs/captures/zenith.jpg)

## Utiliser un thème dans son projet

Deux façons de faire, depuis le panneau Apparence, onglet Réglages.

Le kit React (dossier [`glassy-kit/`](glassy-kit/)) contient les 98 thèmes fixes, Zénith, les effets, le menu, les décors et un `PROMPT-INSTALLATION.md`. Pour l'installer, on dépose le dossier dans les sources du projet puis on colle ce prompt dans son outil de vibe coding, qui fait le branchement. Il marche avec Vite ou Next.js, Tailwind 3 ou 4, et shadcn/ui. Le détail est dans [`glassy-kit/README.md`](glassy-kit/README.md).

Le prompt seul ([exemple](prompt-vibe-coding.md)) décrit un thème et ses effets pour qu'une IA les reproduise dans n'importe quel site. Il est plus léger, mais le résultat dépend de l'outil.

![Kit React](docs/captures/kit-react.jpg)

## Mobile

Testé sur iPhone SE, iPhone 13 et Pixel 5 : pas de défilement horizontal, menu en barre d'onglets, cibles tactiles de 44 px pour les nouveaux contrôles. Sur un téléphone ancien, la pluie de Zénith peut chauffer un peu. Elle se coupe dans Réglages, bloc Zénith, « Vitre ».

![Version mobile](docs/captures/mobile.jpg)

## Météo et usage commercial

Zénith récupère la météo chez [Open-Meteo](https://open-meteo.com/), sans clé. Leur API gratuite est réservée aux usages non commerciaux (données sous licence CC BY 4.0). Pour une application payante ou financée par la publicité, il faut prendre un forfait chez eux, ou désactiver la météo réelle (`liveWeather={false}` dans le kit). Le soleil et la lune restent alors exacts, seule la météo est simulée.

Le code de ce dépôt, lui, est sous licence MIT : vous pouvez l'utiliser, le modifier et le revendre, y compris dans un produit commercial.

## Fichiers

```
index.html               la démo complète (100 thèmes, créateur, exports)
fonts/                   polices auto-hébergées et leurs licences
glassy-kit/              kit React + TypeScript prêt à installer
prompt-vibe-coding.md    exemple de prompt exporté
docs/captures/           les images de ce README
```

## Remerciements

Le style du menu latéral s'inspire d'un visuel « Glassy SideBar V5 » vu sur TikTok. Les calculs de position du soleil et de la lune reprennent les formules publiées par Vladimir Agafonkin dans [SunCalc](https://github.com/mourner/suncalc) (licence BSD-2, voir [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)). Les polices sont auto-hébergées dans `fonts/` (licences SIL Open Font License ou Apache 2.0) : aucune requête ne part vers Google Fonts.

Fait par David Audiger, à Nantes. Les retours et les idées de thèmes sont bienvenus dans les issues.
