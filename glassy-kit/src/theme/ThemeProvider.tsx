import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { GlassyThemeContext } from "./theme-context";
import { GLASSY_BASE_FONTS, GLASSY_DEFAULT_THEME, GLASSY_THEMES } from "./themes";
import { GLASSY_CONFIG } from "./glassy.config";
import { currentSeason } from "./season";
import type { GlassyEffectsConfig, GlassyMode, GlassyRender, GlassyResolvedMode } from "./types";
import "./fonts"; // polices auto-hébergées (Fontsource), sans requête vers Google Fonts
/** Service de polices externe (ex. "https://fonts.googleapis.com/css2?"). null = auto-hébergé, recommandé pour le RGPD. */
const FONT_CDN: string | null = null;

const KEY = { theme: "glassy-theme", mode: "glassy-mode", render: "glassy-render", gi: "glassy-gi", effects: "glassy-effects", decors: "glassy-decors", season: "glassy-season", override: "glassy-season-override", eco: "glassy-eco" } as const;
const MODES: GlassyMode[] = ["system", "light", "dark"];
const RENDERS: GlassyRender[] = ["classic", "liquid", "holo", "mat", "clay", "brutal"];
const loadedFonts = new Set<string>();

function read(key: string): string | null {
  try { return window.localStorage.getItem(key); } catch { return null; }
}
function write(key: string, value: string): void {
  try { window.localStorage.setItem(key, value); } catch { /* stockage indisponible : le choix vaut pour la session */ }
}
function readJson<T>(key: string, fallback: T): T {
  try { const v = read(key); return v ? { ...fallback, ...JSON.parse(v) } : fallback; } catch { return fallback; }
}
function systemMode(): GlassyResolvedMode {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
}
function loadFonts(spec?: string): void {
  if (!FONT_CDN) return; // polices auto-hébergées : voir ./fonts
  if (!spec || loadedFonts.has(spec) || typeof document === "undefined") return;
  loadedFonts.add(spec);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `${FONT_CDN}${spec}&display=swap`;
  document.head.appendChild(link);
}
interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: string;
  defaultMode?: GlassyMode;
}

/** Applique thème, mode, rendu et effets sur <html>, mémorise les choix, gère la saison automatique et charge les polices. */
export function ThemeProvider({ children, defaultTheme = GLASSY_DEFAULT_THEME, defaultMode = "system" }: ThemeProviderProps) {
  const exists = (id: string | null) => !!id && GLASSY_THEMES.some((t) => t.id === id);
  const [theme, setThemeState] = useState<string>(() => { const s = read(KEY.theme); return exists(s) ? (s as string) : defaultTheme; });
  const [mode, setModeState] = useState<GlassyMode>(() => { const s = read(KEY.mode) as GlassyMode | null; return s && MODES.includes(s) ? s : defaultMode; });
  const [render, setRenderState] = useState<GlassyRender>(() => { const s = read(KEY.render) as GlassyRender | null; return s && RENDERS.includes(s) ? s : GLASSY_CONFIG.render; });
  const [glassIntensity, setGi] = useState<number>(() => { const n = Number(read(KEY.gi)); return read(KEY.gi) !== null && Number.isFinite(n) ? Math.min(2, Math.max(0, n)) : GLASSY_CONFIG.glassIntensity; });
  const [effects, setEffectsState] = useState<GlassyEffectsConfig>(() => readJson(KEY.effects, GLASSY_CONFIG.effects));
  const [decors, setDecorsState] = useState<boolean>(() => (read(KEY.decors) ?? String(GLASSY_CONFIG.decors)) === "true");
  const [autoSeason, setAutoSeasonState] = useState<boolean>(() => (read(KEY.season) ?? String(GLASSY_CONFIG.autoSeason)) === "true");
  const [eco, setEcoState] = useState<boolean>(() => (read(KEY.eco) ?? String(GLASSY_CONFIG.eco)) === "true");
  const [override, setOverride] = useState<string>(() => read(KEY.override) ?? "");
  const [system, setSystem] = useState<GlassyResolvedMode>(systemMode);
  const [today, setToday] = useState(() => new Date());
  /** Mode suggéré par un thème intelligent (Zénith : nuit = sombre), appliqué seulement en mode Système */
  const [modeHint, setModeHint] = useState<GlassyResolvedMode | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => setSystem(mq.matches ? "light" : "dark");
    mq.addEventListener("change", onChange);
    const timer = window.setInterval(() => setToday(new Date()), 60 * 60 * 1000);
    return () => { mq.removeEventListener("change", onChange); window.clearInterval(timer); };
  }, []);

  const season = useMemo(() => {
    const s = currentSeason(today);
    return s && GLASSY_THEMES.some((t) => t.id === s.id) ? s : null;
  }, [today]);
  const effectiveTheme = autoSeason && season && override !== season.key ? season.id : theme;
  const current = useMemo(() => GLASSY_THEMES.find((t) => t.id === effectiveTheme) ?? GLASSY_THEMES[0], [effectiveTheme]);
  const resolvedMode: GlassyResolvedMode = mode === "system" ? modeHint ?? system : mode;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = current.id;
    root.dataset.mode = resolvedMode;
    root.dataset.glass = render;
    root.dataset.decor = decors ? "on" : "off";
    if (current.fx) root.dataset.fx = current.fx; else delete root.dataset.fx;
    if (!root.dataset.motion) root.dataset.motion = "auto";
    (Object.keys(effects) as (keyof GlassyEffectsConfig)[]).forEach((k) => { root.dataset[`g${k[0].toUpperCase()}${k.slice(1)}`] = effects[k] ? "on" : "off"; });
    root.style.setProperty("--g-gi", String(glassIntensity));
    if (GLASSY_CONFIG.radius !== null) {
      const r = GLASSY_CONFIG.radius, px = (n: number) => `${Math.round(n)}px`;
      root.style.setProperty("--g-r-card", px(r)); root.style.setProperty("--g-r-panel", px(r * 1.1)); root.style.setProperty("--g-r-ctl", px(r * 0.6));
    }
    root.classList.toggle("dark", resolvedMode === "dark");
    root.style.colorScheme = resolvedMode;
    loadFonts(GLASSY_BASE_FONTS);
    loadFonts(current.fonts);
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(root).getPropertyValue("--g-glass-solid").trim() || meta.content;
  }, [current, resolvedMode, render, decors, effects, glassIntensity]);

  // Animations en pause quand l'onglet est caché
  useEffect(() => {
    const onVis = () => document.documentElement.classList.toggle("g-paused", document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const setTheme = useCallback((id: string) => {
    if (!GLASSY_THEMES.some((t) => t.id === id)) return;
    setThemeState(id); write(KEY.theme, id);
    // Choix manuel pendant une saison : il reste prioritaire jusqu'à la fin de la saison
    const s = currentSeason(new Date());
    const o = s && id !== s.id ? s.key : "";
    setOverride(o); write(KEY.override, o);
  }, []);
  const setMode = useCallback((next: GlassyMode) => { if (MODES.includes(next)) { setModeState(next); write(KEY.mode, next); } }, []);
  const setRender = useCallback((r: GlassyRender) => { if (RENDERS.includes(r)) { setRenderState(r); write(KEY.render, r); } }, []);
  const setGlassIntensity = useCallback((v: number) => { const n = Math.min(2, Math.max(0, v)); setGi(n); write(KEY.gi, String(n)); }, []);
  const setEffects = useCallback((patch: Partial<GlassyEffectsConfig>) => {
    setEffectsState((prev) => { const next = { ...prev, ...patch }; write(KEY.effects, JSON.stringify(next)); return next; });
  }, []);
  const setDecors = useCallback((on: boolean) => { setDecorsState(on); write(KEY.decors, String(on)); }, []);
  const setAutoSeason = useCallback((on: boolean) => { setAutoSeasonState(on); write(KEY.season, String(on)); setOverride(""); write(KEY.override, ""); }, []);
  const setEco = useCallback((on: boolean) => { setEcoState(on); write(KEY.eco, String(on)); }, []);

  const value = useMemo(() => ({
    theme, effectiveTheme, current, themes: GLASSY_THEMES, mode, resolvedMode, render, glassIntensity, effects, decors, autoSeason, season, eco,
    setTheme, setMode, setRender, setGlassIntensity, setEffects, setDecors, setAutoSeason, setEco, setModeHint,
  }), [theme, effectiveTheme, current, mode, resolvedMode, render, glassIntensity, effects, decors, autoSeason, season, eco,
    setTheme, setMode, setRender, setGlassIntensity, setEffects, setDecors, setAutoSeason, setEco, setModeHint]);

  return <GlassyThemeContext.Provider value={value}>{children}</GlassyThemeContext.Provider>;
}
