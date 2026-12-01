// Types partagés du kit Glassy.
export type GlassyMode = "system" | "light" | "dark";
export type GlassyResolvedMode = "light" | "dark";
export type GlassyRender = "classic" | "liquid" | "holo" | "mat" | "clay" | "brutal";

export interface GlassyTheme {
  id: string;
  name: string;
  category: string;
  description: string;
  /** Couleurs représentatives, pour les aperçus */
  swatches: string[];
  /** Requête Google Fonts (partie après css2?) */
  fonts?: string;
  /** Décor animé associé (voir GlassyDecor) */
  decor?: string;
  /** Effet spécial du thème (ex. reflet « sheen ») */
  fx?: string;
}

/** Période d'activation automatique d'un thème de saison. Mois de 0 (janvier) à 11. */
export interface GlassySeason {
  id: string;
  name: string;
  from: [number, number];
  to: [number, number];
}

export interface GlassyEffectsConfig {
  /** Reflet lumineux qui suit le pointeur sur les cartes .glass */
  spotlight: boolean;
  /** Onde au clic sur les boutons */
  ripple: boolean;
  /** Inclinaison 3D au survol (éléments avec l'attribut data-tilt) */
  tilt: boolean;
  /** Mise en avant : dans un .glass-group, les cartes voisines s'estompent */
  focus: boolean;
  /** Halos qui dérivent lentement */
  drift: boolean;
  /** Liseré aurore qui tourne (éléments avec la classe glass-aurora) */
  aurora: boolean;
  /** Grain de texture */
  grain: boolean;
  /** Halos qui suivent la souris ou l'inclinaison du téléphone */
  depth: boolean;
}

export interface GlassyConfig {
  render: GlassyRender;
  /** Intensité du flou (0 à 2, 1 = normal) */
  glassIntensity: number;
  /** Arrondi des cartes en px, ou null pour garder celui du thème */
  radius: number | null;
  effects: GlassyEffectsConfig;
  /** Décors animés des thèmes */
  decors: boolean;
  /** Passage automatique au thème de saison */
  autoSeason: boolean;
  /** Coupe les effets lourds si l'affichage ralentit */
  eco: boolean;
}
