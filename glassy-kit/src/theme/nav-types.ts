import type { ReactNode } from "react";

export interface GlassyNavChild {
  key: string;
  label: string;
  /** Couleur du point (ex. "var(--g-c1)") */
  color?: string;
}

export interface GlassyNavItem {
  key: string;
  label: string;
  /** Nom d'icône intégrée ("grid", "zap", "wallet", "calendar", "message", "layers", "chart", "gear"…) ou votre propre icône */
  icon?: string | ReactNode;
  /** Compteur affiché à droite (masqué si 0) */
  badge?: number;
  /** Badge sur la couleur d'accent */
  badgeAccent?: boolean;
  /** Petite pastille (rendez-vous, nouveauté…) */
  dot?: boolean;
  /** Sous-éléments : l'élément devient un dossier repliable */
  children?: GlassyNavChild[];
}

export interface GlassyNavSection {
  /** Titre de section (ex. « Principal ») ; en mode replié, il devient un séparateur */
  title?: string;
  items: GlassyNavItem[];
}

export interface GlassyNavUser {
  name: string;
  email?: string;
  /** Initiales affichées si pas d'image */
  initials?: string;
  avatarUrl?: string;
  online?: boolean;
  onClick?: () => void;
}
