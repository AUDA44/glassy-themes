import { useCallback, useEffect, useMemo, useState } from "react";
import { computeSky, fetchWeather, geocode, type SkyOverrides, type SkyState, type WeatherData } from "./sky-core";

export interface SkyPlace { lat: number; lon: number; name?: string }
export const NANTES: SkyPlace = { lat: 47.2184, lon: -1.5536, name: "Nantes (FR)" };
const PLACE_KEY = "glassy-sky-place", CACHE_KEY = "glassy-sky-weather";

function readPlace(): SkyPlace | null {
  try { const p = JSON.parse(localStorage.getItem(PLACE_KEY) || "null"); return p && Number.isFinite(p.lat) && Number.isFinite(p.lon) ? p : null; } catch { return null; }
}
function readCache(place: SkyPlace): WeatherData | null {
  try {
    const d = JSON.parse(localStorage.getItem(CACHE_KEY) || "null") as WeatherData | null;
    return d && Date.now() - d.at < 6 * 3600e3 && Math.abs(d.lat - place.lat) < 0.05 && Math.abs(d.lon - place.lon) < 0.05 ? d : null;
  } catch { return null; }
}

// Une seule requête à la fois par lieu, partagée entre les composants (ciel + pastille)
const inflight = new Map<string, Promise<WeatherData>>();
function loadWeather(p: SkyPlace): Promise<WeatherData> {
  const k = `${p.lat.toFixed(3)},${p.lon.toFixed(3)}`;
  let q = inflight.get(k);
  if (!q) {
    q = fetchWeather(p.lat, p.lon, p.name).then((w) => { try { localStorage.setItem(CACHE_KEY, JSON.stringify(w)); } catch { /* ignoré */ } return w; });
    inflight.set(k, q); q.finally(() => window.setTimeout(() => inflight.delete(k), 60e3)).catch(() => undefined);
  }
  return q;
}

export interface UseSkyOptions {
  /** Lieu imposé (sinon : dernier lieu choisi, sinon Nantes) */
  place?: SkyPlace;
  /** Démo : heure, ciel, vent ou phase de lune imposés */
  overrides?: SkyOverrides;
  /** Météo réelle Open-Meteo (défaut : true). false = météo simulée crédible. */
  liveWeather?: boolean;
  /** Désactive les calculs et appels réseau (ex. thème Zénith non affiché) */
  enabled?: boolean;
}
export interface UseSkyResult {
  state: SkyState;
  place: SkyPlace;
  error: string | null;
  /** Géolocalisation du navigateur (demande l'autorisation) */
  locate: () => void;
  /** Lieu par nom de ville */
  setCity: (name: string) => Promise<boolean>;
  /** Recharge la météo maintenant */
  refresh: () => void;
}

/** État du ciel recalculé chaque minute ; météo réelle rechargée toutes les 20 minutes (mise en cache). */
export function useSky({ place: forced, overrides, liveWeather = true, enabled = true }: UseSkyOptions = {}): UseSkyResult {
  const [place, setPlace] = useState<SkyPlace>(() => forced ?? readPlace() ?? NANTES);
  const [data, setData] = useState<WeatherData | null>(() => readCache(forced ?? readPlace() ?? NANTES));
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => { if (forced) setPlace(forced); }, [forced?.lat, forced?.lon]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!enabled) return;
    const id = window.setInterval(() => setNow(Date.now()), 60e3);
    return () => window.clearInterval(id);
  }, [enabled]);
  useEffect(() => {
    if (!enabled || !liveWeather) return;
    const cached = readCache(place);
    if (cached && Date.now() - cached.at < 20 * 60e3 && !tick) { setData(cached); return; }
    let cancelled = false;
    loadWeather(place)
      .then((w) => { if (cancelled) return; setData(w); setError(null); })
      .catch((e: unknown) => { if (!cancelled) setError(`Météo réelle indisponible (${e instanceof Error ? e.message : "réseau"}) : ciel simulé.`); });
    const id = window.setInterval(() => setTick((n) => n + 1), 20 * 60e3);
    return () => { cancelled = true; window.clearInterval(id); };
  }, [enabled, liveWeather, place, tick]);

  const savePlace = (p: SkyPlace) => { setPlace(p); try { localStorage.setItem(PLACE_KEY, JSON.stringify(p)); localStorage.removeItem(CACHE_KEY); } catch { /* ignoré */ } setTick((n) => n + 1); };
  const locate = useCallback(() => {
    if (!navigator.geolocation) { setError("Localisation indisponible."); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => savePlace({ lat: +pos.coords.latitude.toFixed(3), lon: +pos.coords.longitude.toFixed(3), name: "Ma position" }),
      () => setError("Localisation refusée : lieu par défaut conservé."),
      { timeout: 8000, maximumAge: 6e5 },
    );
  }, []);
  const setCity = useCallback(async (name: string) => {
    try { const g = await geocode(name); if (!g) { setError(`Ville introuvable : « ${name} ».`); return false; } savePlace(g); return true; }
    catch { setError("Recherche de ville impossible."); return false; }
  }, []);
  const refresh = useCallback(() => setTick((n) => n + 1), []);

  const state = useMemo(() => computeSky(place.lat, place.lon, liveWeather ? data : null, { ...overrides, time: overrides?.time ?? now }),
    [place, data, now, overrides, liveWeather]);
  return { state: place.name && !state.place ? { ...state, place: place.name } : state, place, error, locate, setCity, refresh };
}
