import { useTheme, type GlassyActiveSeason } from "./theme-context";
import { GLASSY_SEASONS } from "./themes";
import type { GlassySeason } from "./types";

/** Saison active à une date donnée (gère les périodes à cheval sur deux années, ex. Noël). */
export function currentSeason(date: Date, seasons: GlassySeason[] = GLASSY_SEASONS): GlassyActiveSeason | null {
  const y = date.getFullYear(), v = date.getMonth() * 100 + date.getDate();
  for (const s of seasons) {
    const f = s.from[0] * 100 + s.from[1], t = s.to[0] * 100 + s.to[1];
    if (f <= t ? v >= f && v <= t : v >= f) return { ...s, key: `${s.id}-${y}` };
    if (f > t && v <= t) return { ...s, key: `${s.id}-${y - 1}` };
  }
  return null;
}

/** Prochaine saison à venir (pour l'afficher dans les réglages). */
export function nextSeason(date: Date, seasons: GlassySeason[] = GLASSY_SEASONS): { season: GlassySeason; start: Date } | null {
  let best: { season: GlassySeason; start: Date } | null = null;
  for (const s of seasons) {
    let c = new Date(date.getFullYear(), s.from[0], s.from[1]);
    if (c <= date) c = new Date(date.getFullYear() + 1, s.from[0], s.from[1]);
    if (!best || c < best.start) best = { season: s, start: c };
  }
  return best;
}

/** Saison automatique : saison en cours, état et interrupteur. */
export function useSeason() {
  const { season, autoSeason, setAutoSeason, effectiveTheme, theme } = useTheme();
  return { season, autoSeason, setAutoSeason, isSeasonActive: !!season && effectiveTheme !== theme, next: nextSeason(new Date()) };
}
