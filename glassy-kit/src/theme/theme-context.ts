import { createContext, useContext } from "react";
import type { GlassyEffectsConfig, GlassyMode, GlassyRender, GlassyResolvedMode, GlassySeason, GlassyTheme } from "./types";

export interface GlassyActiveSeason extends GlassySeason {
  /** Identifiant unique de la saison en cours (ex. "noel-2026") */
  key: string;
}

export interface GlassyThemeContextValue {
  /** Thème choisi par l'utilisateur */
  theme: string;
  /** Thème réellement affiché (peut être le thème de saison) */
  effectiveTheme: string;
  current: GlassyTheme;
  themes: GlassyTheme[];
  mode: GlassyMode;
  resolvedMode: GlassyResolvedMode;
  render: GlassyRender;
  glassIntensity: number;
  effects: GlassyEffectsConfig;
  decors: boolean;
  autoSeason: boolean;
  /** Saison en cours, si un thème de saison est actif aujourd'hui */
  season: GlassyActiveSeason | null;
  eco: boolean;
  setTheme: (id: string) => void;
  setMode: (mode: GlassyMode) => void;
  setRender: (render: GlassyRender) => void;
  setGlassIntensity: (value: number) => void;
  setEffects: (patch: Partial<GlassyEffectsConfig>) => void;
  setDecors: (on: boolean) => void;
  setAutoSeason: (on: boolean) => void;
  setEco: (on: boolean) => void;
  /** Utilisé par les thèmes intelligents (Zénith) pour suivre le jour et la nuit en mode Système. null = préférence du système. */
  setModeHint: (mode: GlassyResolvedMode | null) => void;
}

export const GlassyThemeContext = createContext<GlassyThemeContextValue | null>(null);

/** Thème courant, réglages et actions. À utiliser sous <ThemeProvider>. */
export function useTheme(): GlassyThemeContextValue {
  const ctx = useContext(GlassyThemeContext);
  if (!ctx) throw new Error("useTheme() doit être appelé sous <ThemeProvider>.");
  return ctx;
}
