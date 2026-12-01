import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useTheme } from "./theme-context";
import { useSky, type SkyPlace } from "./useSky";
import { describeSky, formatTime, skyCss, skyTokens, sunCurve, type SkyOverrides, type SkyState } from "./sky-core";
import { SkyRenderer } from "./sky-render";
import { SkyPane, type PaneMode } from "./sky-glass";

export const ZENITH_ID = "zenith";

type RGB = [number, number, number];
/** Couleur CSS (hex, rgb(a), ou 1re couleur d'un dégradé) → RVB opaque, composée sur le fond. */
function solid(v: string | undefined, under: RGB): RGB | null {
  if (!v) return null;
  const hex = v.match(/#([0-9a-f]{6})/i), rgb = v.match(/rgba?\(([^)]+)\)/i);
  if (hex && (!rgb || v.indexOf(hex[0]) < v.indexOf(rgb[0]))) { const n = parseInt(hex[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  if (!rgb) return null;
  const [r, g, b, a = 1] = rgb[1].split(",").map((x) => parseFloat(x));
  return [r, g, b].map((c, i) => Math.round(c * a + under[i] * (1 - a))) as RGB;
}
const lum = (c: RGB) => { const f = (x: number) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
function hsl([r, g, b]: RGB): string {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let h = 0; const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return `${Math.round(((h * 60) + 360) % 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}
/** Variables shadcn/ui (« H S% L% ») dérivées des jetons Zénith, comme pour les thèmes fixes. */
function skyShadcn(state: SkyState, mode: "light" | "dark"): string {
  const t = skyTokens(state, mode), bg = solid(t.bg, [17, 17, 17]) ?? [17, 17, 17], S = (k: string) => solid(t[k], bg) ?? bg;
  const acc = S("accent"), bad = S("bad"), m: Record<string, RGB> = {
    background: bg, foreground: S("text"), card: S("glass-solid"), "card-foreground": S("text"), popover: S("glass-solid"), "popover-foreground": S("text"),
    primary: acc, "primary-foreground": S("on-accent"), secondary: S("chip"), "secondary-foreground": S("text"), muted: S("chip"), "muted-foreground": S("muted"),
    accent: S("nav-on"), "accent-foreground": S("text"), destructive: bad, "destructive-foreground": lum(bad) > 0.18 ? bg : [255, 255, 255], border: S("chip-border"), input: S("chip-border"), ring: acc,
    "chart-1": S("c1"), "chart-2": S("c2"), "chart-3": S("c3"), "chart-4": S("c4"), "chart-5": S("good"),
  };
  return `[data-theme="${ZENITH_ID}"][data-mode="${mode}"] { ${Object.entries(m).map(([k, v]) => `--${k}: ${hsl(v)};`).join(" ")} --radius: 1.25rem; }`;
}

function reducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

export interface GlassySkyProps {
  /** Lieu imposé (sinon : position choisie par l'utilisateur, sinon Nantes) */
  place?: SkyPlace;
  /** Démo : heure, ciel, vent, phase de lune */
  overrides?: SkyOverrides;
  /** Météo réelle Open-Meteo (défaut true). Usage commercial : voir README. */
  liveWeather?: boolean;
  /** Ciel animé derrière l'interface (défaut true) */
  layer?: boolean;
  /** Vitre vivante : gouttes, givre, buée à essuyer (« auto » = selon la météo réelle, « off » pour désactiver) */
  pane?: PaneMode;
}

/**
 * Thème Zénith : calcule le ciel (soleil, lune, météo, vent), injecte les couleurs du thème
 * et dessine le ciel animé. Ne fait rien tant que le thème « zenith » n'est pas actif.
 * Placez-le une fois, juste sous <ThemeProvider>.
 */
export function GlassySky({ place, overrides, liveWeather = true, layer = true, pane = "auto" }: GlassySkyProps) {
  const { effectiveTheme, eco, setModeHint } = useTheme();
  const active = effectiveTheme === ZENITH_ID;
  const { state } = useSky({ place, overrides, liveWeather, enabled: active });
  // En mode Système, Zénith passe en sombre la nuit et en clair le jour
  useEffect(() => { setModeHint(active ? state.mode : null); }, [active, state.mode, setModeHint]);
  useEffect(() => () => setModeHint(null), [setModeHint]);
  const host = useRef<HTMLDivElement>(null);
  const renderer = useRef<SkyRenderer | null>(null);
  const paneHost = useRef<HTMLDivElement>(null);
  const paneRef = useRef<SkyPane | null>(null);

  // Couleurs du thème : recalculées chaque minute, avec contraste WCAG AA garanti (avant affichage : pas de flash)
  useLayoutEffect(() => {
    if (!active) return;
    let tag = document.getElementById("glassy-sky-vars") as HTMLStyleElement | null;
    if (!tag) { tag = document.createElement("style"); tag.id = "glassy-sky-vars"; document.head.appendChild(tag); }
    tag.textContent = skyCss(state, "g-", ZENITH_ID) + skyShadcn(state, "dark") + "\n" + skyShadcn(state, "light");
  }, [active, state]);
  useEffect(() => () => { document.getElementById("glassy-sky-vars")?.remove(); }, []);

  // Ciel animé (canvas + soleil + lune). Animations réduites : image fixe.
  useEffect(() => {
    if (!active || !layer || !host.current) return;
    const r = new SkyRenderer(host.current, eco ? 1 : 1.5);
    renderer.current = r;
    return () => { r.destroy(); renderer.current = null; };
  }, [active, layer, eco]);
  useEffect(() => { renderer.current?.update(state, !reducedMotion()); }, [state, active, layer, eco]);
  useEffect(() => {
    if (!active || !layer || pane === "off" || !paneHost.current) return;
    const p = new SkyPane(paneHost.current);
    paneRef.current = p;
    return () => { p.destroy(); paneRef.current = null; };
  }, [active, layer, pane === "off"]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { paneRef.current?.update(state, !reducedMotion(), pane, eco); }, [state, active, layer, eco, pane]);

  if (!active || !layer) return null;
  return (
    <>
      <div ref={host} className="zn-sky" aria-hidden="true" />
      {pane !== "off" && <div ref={paneHost} className="zn-pane" aria-hidden="true" />}
    </>
  );
}

/** Pastille « 14:32 · Nuageux · Vent faible » qui ouvre le panneau détaillé. */
export function GlassySkyPill({ place, overrides, liveWeather = true }: Omit<GlassySkyProps, "layer">) {
  const { effectiveTheme } = useTheme();
  const active = effectiveTheme === ZENITH_ID;
  const sky = useSky({ place, overrides, liveWeather, enabled: active });
  const [open, setOpen] = useState(false);
  const id = useId();
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", close); document.addEventListener("pointerdown", close);
    return () => { document.removeEventListener("keydown", close); document.removeEventListener("pointerdown", close); };
  }, [open]);
  if (!active) return null;
  const s = sky.state;
  return (
    <div ref={wrap} style={{ position: "relative", display: "inline-block" }}>
      <button type="button" className="zn-pill" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
        title={describeSky(s)}>
        <SkyIcon state={s} /><span>{formatTime(s.date)} · {s.weather.label} · {s.weather.windLabel}</span>
      </button>
      <div id={id} className="zn-panel" role="dialog" aria-label="Ciel en ce moment" hidden={!open} style={{ top: "calc(100% + 8px)", right: 0 }}>
        <SkyPanel state={s} error={sky.error} onLocate={sky.locate} />
      </div>
    </div>
  );
}

function SkyIcon({ state: s }: { state: SkyState }) {
  const night = s.sun.altitude < -3, k = s.weather.kind;
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...p}>
      {k === "clear" ? (night ? <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        : <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>)
        : <path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.6 1.5A3.3 3.3 0 0 0 7 18Z" />}
      {(k === "rain" || k === "drizzle" || k === "storm") && <path d="M9 21l1-2M13 21l1-2" />}
      {k === "snow" && <path d="M9 21h.01M13 21h.01" />}
    </svg>
  );
}

/** Contenu du panneau : courbe du soleil, horaires, lune, météo, vent, alertes. */
export function SkyPanel({ state: s, error, onLocate }: { state: SkyState; error?: string | null; onLocate?: () => void }) {
  const curve = sunCurve(s.date, s.lat, s.lon), max = Math.max(60, ...curve), y = (a: number) => 46 - (a / max) * 40;
  const pts = curve.map((a, i) => `${(i / 72) * 100},${y(a)}`).join(" ");
  const minutes = s.date.getHours() * 60 + s.date.getMinutes(), t = s.sun.times;
  const opt = (d: Date | null) => (d ? formatTime(d) : "—");
  return (
    <>
      <h3>{s.place ?? "Ciel"} · {s.phase}</h3>
      <svg className="zn-curve" viewBox="0 0 100 52" preserveAspectRatio="none" aria-label={`Hauteur du soleil : ${Math.round(s.sun.altitude)}°`} role="img">
        <polygon className="zn-day" points={`0,46 ${pts} 100,46`} /><line className="zn-hz" x1="0" x2="100" y1="46" y2="46" />
        <polyline className="zn-line" points={pts} /><circle className="zn-now" cx={(minutes / 1440) * 100} cy={Math.min(48, y(s.sun.altitude))} r="2.2" />
      </svg>
      <dl className="zn-grid">
        <dt>Lever · coucher</dt><dd>{opt(t.sunrise)} · {opt(t.sunset)}</dd>
        <dt>Soleil</dt><dd>{Math.round(s.sun.altitude)}° de hauteur</dd>
        <dt>Lune</dt><dd>{s.moon.name} ({Math.round(s.moon.fraction * 100)} %){s.moon.visible ? " · visible" : ""}</dd>
        <dt>Ciel</dt><dd>{s.weather.label} · {s.weather.cloud} % nuages</dd>
        <dt>Vent</dt><dd><span className="zn-wind">
          <svg className="zn-arrow" viewBox="0 0 14 14" aria-hidden="true" style={{ transform: `rotate(${s.weather.dir + 180}deg)` }}><path d="M7 1v12M3 5l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
          {s.weather.windLabel} · {s.weather.wind} km/h{s.weather.gust > s.weather.wind + 8 ? ` (rafales ${s.weather.gust})` : ""}</span></dd>
      </dl>
      {s.alerts.length > 0 && <ul className="zn-alerts">{s.alerts.map((a) => <li key={a}>{a}</li>)}</ul>}
      <p className="zn-src">Météo {s.source}{s.source === "réelle" ? " · Open-Meteo" : ""}{error ? ` · ${error}` : ""}
        {onLocate && <> · <button type="button" onClick={onLocate} style={{ all: "unset", cursor: "pointer", textDecoration: "underline" }}>Ma position</button></>}</p>
    </>
  );
}
