/* Zénith — moteur du ciel : soleil et lune calculés sur l'appareil (formules astronomiques classiques,
 * précision de l'ordre de la minute), météo Open-Meteo, vent, prévisions et couleurs d'interface conformes WCAG.
 * Aucune dépendance. Utilisable côté navigateur (React ou non).
 *
 * Les calculs du soleil et de la lune sont adaptés de SunCalc (https://github.com/mourner/suncalc),
 * Copyright (c) 2014, Vladimir Agafonkin. All rights reserved. Licence BSD-2-Clause,
 * texte complet dans THIRD-PARTY-NOTICES.md à la racine du dépôt glassy-themes. */

// ---------- Astronomie ----------
const RAD = Math.PI / 180, DAY_MS = 864e5, J1970 = 2440588, J2000 = 2451545, OBL = RAD * 23.4397;
const toDays = (d: Date) => d.valueOf() / DAY_MS - 0.5 + J1970 - J2000;
const fromJulian = (j: number) => new Date((j + 0.5 - J1970) * DAY_MS);
const ra = (l: number, b: number) => Math.atan2(Math.sin(l) * Math.cos(OBL) - Math.tan(b) * Math.sin(OBL), Math.cos(l));
const dec = (l: number, b: number) => Math.asin(Math.sin(b) * Math.cos(OBL) + Math.cos(b) * Math.sin(OBL) * Math.sin(l));
const azimuthOf = (H: number, phi: number, d: number) => Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(d) * Math.cos(phi));
const altitudeOf = (H: number, phi: number, d: number) => Math.asin(Math.sin(phi) * Math.sin(d) + Math.cos(phi) * Math.cos(d) * Math.cos(H));
const sidereal = (d: number, lw: number) => RAD * (280.16 + 360.9856235 * d) - lw;
const solarMeanAnomaly = (d: number) => RAD * (357.5291 + 0.98560028 * d);
function eclipticLongitude(M: number) {
  const C = RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  return M + C + RAD * 102.9372 + Math.PI;
}
function sunCoords(d: number) { const L = eclipticLongitude(solarMeanAnomaly(d)); return { dec: dec(L, 0), ra: ra(L, 0) }; }
/** Azimut en degrés depuis le nord (0 = N, 90 = E), hauteur en degrés au-dessus de l'horizon. */
export function sunPosition(date: Date, lat: number, lon: number) {
  const lw = RAD * -lon, phi = RAD * lat, d = toDays(date), c = sunCoords(d), H = sidereal(d, lw) - c.ra;
  return { altitude: altitudeOf(H, phi, c.dec) / RAD, azimuth: (azimuthOf(H, phi, c.dec) / RAD + 180) % 360 };
}
const J0 = 0.0009;
export interface SunTimes { sunrise: Date | null; sunset: Date | null; noon: Date; dawn: Date | null; dusk: Date | null; goldenMorningEnd: Date | null; goldenEveningStart: Date | null; nightEnd: Date | null; night: Date | null; noonAltitude: number }
/** Lever, coucher, aube et crépuscule civils, heure dorée, nuit astronomique. */
export function sunTimes(date: Date, lat: number, lon: number): SunTimes {
  const lw = RAD * -lon, phi = RAD * lat, d = toDays(date);
  const n = Math.round(d - J0 - lw / (2 * Math.PI)), ds = J0 + lw / (2 * Math.PI) + n;
  const M = solarMeanAnomaly(ds), L = eclipticLongitude(M), dc = dec(L, 0);
  const Jnoon = J2000 + ds + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
  const set = (h: number) => {
    const w = Math.acos((Math.sin(h * RAD) - Math.sin(phi) * Math.sin(dc)) / (Math.cos(phi) * Math.cos(dc)));
    if (isNaN(w)) return null;
    const Jset = J2000 + (J0 + (w + lw) / (2 * Math.PI) + n) + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
    return [fromJulian(Jnoon - (Jset - Jnoon)), fromJulian(Jset)] as [Date, Date];
  };
  const r = set(-0.833), c = set(-6), g = set(6), a = set(-18);
  return { sunrise: r && r[0], sunset: r && r[1], noon: fromJulian(Jnoon), dawn: c && c[0], dusk: c && c[1], goldenMorningEnd: g && g[0], goldenEveningStart: g && g[1],
    nightEnd: a && a[0], night: a && a[1], noonAltitude: sunPosition(fromJulian(Jnoon), lat, lon).altitude };
}
function moonCoords(d: number) {
  const L = RAD * (218.316 + 13.176396 * d), M = RAD * (134.963 + 13.064993 * d), F = RAD * (93.272 + 13.22935 * d);
  const l = L + RAD * 6.289 * Math.sin(M), b = RAD * 5.128 * Math.sin(F);
  return { ra: ra(l, b), dec: dec(l, b), dist: 385001 - 20905 * Math.cos(M) };
}
export function moonPosition(date: Date, lat: number, lon: number) {
  const lw = RAD * -lon, phi = RAD * lat, d = toDays(date), c = moonCoords(d), H = sidereal(d, lw) - c.ra;
  let h = altitudeOf(H, phi, c.dec);
  const hr = Math.max(h, 0);
  h += 0.0002967 / Math.tan(hr + 0.00312536 / (hr + 0.08901179)); // réfraction
  return { altitude: h / RAD, azimuth: (azimuthOf(H, phi, c.dec) / RAD + 180) % 360 };
}
/** fraction éclairée (0 à 1), phase (0 = nouvelle, 0,25 = premier quartier, 0,5 = pleine, 0,75 = dernier quartier). */
export function moonIllumination(date: Date) {
  const d = toDays(date), s = sunCoords(d), m = moonCoords(d), sd = 149598000;
  const phi = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra));
  const inc = Math.atan2(sd * Math.sin(phi), m.dist - sd * Math.cos(phi));
  const angle = Math.atan2(Math.cos(s.dec) * Math.sin(s.ra - m.ra), Math.sin(s.dec) * Math.cos(m.dec) - Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra));
  return { fraction: (1 + Math.cos(inc)) / 2, phase: 0.5 + 0.5 * inc * (angle < 0 ? -1 : 1) / Math.PI };
}
/** Lever et coucher de la lune sur la journée locale (recherche par pas de 10 min). */
export function moonTimes(date: Date, lat: number, lon: number) {
  const start = new Date(date); start.setHours(0, 0, 0, 0);
  let rise: Date | null = null, set: Date | null = null, prev = moonPosition(start, lat, lon).altitude - 0.133;
  for (let i = 1; i <= 144; i++) {
    const t = new Date(start.valueOf() + i * 6e5), h = moonPosition(t, lat, lon).altitude - 0.133;
    if (prev < 0 && h >= 0 && !rise) rise = new Date(t.valueOf() - 6e5 * (h / (h - prev)));
    if (prev >= 0 && h < 0 && !set) set = new Date(t.valueOf() - 6e5 * (h / (h - prev)));
    prev = h;
  }
  return { rise, set };
}
export const MOON_PHASES = ['Nouvelle lune', 'Premier croissant', 'Premier quartier', 'Gibbeuse croissante', 'Pleine lune', 'Gibbeuse décroissante', 'Dernier quartier', 'Dernier croissant'];
export const moonPhaseName = (p: number) => MOON_PHASES[Math.round(p * 8) % 8];

// ---------- Météo ----------
export type SkyKind = 'clear' | 'cloudy' | 'overcast' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm';
export type WindClass = 'none' | 'light' | 'moderate' | 'strong';
export interface WeatherNow { code: number; cloud: number; precip: number; wind: number; gust: number; dir: number; temp?: number; hum?: number }
export interface WeatherData { at: number; place?: string; lat: number; lon: number; current: WeatherNow; hourly: { time: number[]; code: number[]; cloud: number[]; precip: number[]; wind: number[]; gust: number[]; dir: number[] } }
export const KIND_LABEL: Record<SkyKind, string> = { clear: 'Dégagé', cloudy: 'Nuageux', overcast: 'Couvert', fog: 'Brouillard', drizzle: 'Bruine', rain: 'Pluie', snow: 'Neige', storm: 'Orage' };
export const WIND_LABEL: Record<WindClass, string> = { none: 'Pas de vent', light: 'Vent faible', moderate: 'Vent modéré', strong: 'Vent fort' };
/** Codes météo WMO (Open-Meteo) → type de ciel. */
export function kindOf(code: number, cloud = 50): SkyKind {
  if (code >= 95) return 'storm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if (code >= 51 && code <= 57) return 'drizzle';
  if (code === 45 || code === 48) return 'fog';
  if (code === 3) return 'overcast';
  if (code === 1 || code === 2) return cloud > 70 ? 'overcast' : 'cloudy';
  return cloud > 35 ? 'cloudy' : 'clear';
}
/** Classes de vent (échelle de Beaufort) : < 6 km/h aucun, 6–19 faible, 20–38 modéré, ≥ 39 ou rafales ≥ 50 fort. */
export function windClassOf(speed: number, gust = 0): WindClass {
  if (speed >= 39 || gust >= 50) return 'strong';
  if (speed >= 20) return 'moderate';
  if (speed >= 6) return 'light';
  return 'none';
}
export const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
export const compassOf = (deg: number) => COMPASS[Math.round(((deg % 360) + 360) % 360 / 45) % 8];

/** Météo réelle Open-Meteo (gratuit, sans clé, usage non commercial — abonnement requis pour un usage commercial). */
export async function fetchWeather(lat: number, lon: number, place?: string): Promise<WeatherData> {
  const v = 'weather_code,cloud_cover,precipitation,wind_speed_10m,wind_gusts_10m,wind_direction_10m';
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&current=${v},temperature_2m,relative_humidity_2m&hourly=${v}&forecast_hours=14&past_hours=1&timezone=auto&timeformat=unixtime&wind_speed_unit=kmh`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = await r.json(), c = j.current, h = j.hourly;
  return {
    at: Date.now(), place, lat, lon,
    current: { code: c.weather_code, cloud: c.cloud_cover, precip: c.precipitation, wind: c.wind_speed_10m, gust: c.wind_gusts_10m, dir: c.wind_direction_10m, temp: c.temperature_2m, hum: c.relative_humidity_2m },
    hourly: { time: h.time.map((t: number) => t * 1000), code: h.weather_code, cloud: h.cloud_cover, precip: h.precipitation, wind: h.wind_speed_10m, gust: h.wind_gusts_10m, dir: h.wind_direction_10m },
  };
}
/** Lieu par nom de ville (géocodage Open-Meteo). */
export async function geocode(name: string) {
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=fr&name=${encodeURIComponent(name)}`);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const g = (await r.json()).results?.[0];
  return g ? { lat: g.latitude as number, lon: g.longitude as number, name: `${g.name}${g.country_code ? ` (${g.country_code})` : ''}` } : null;
}
// Météo simulée crédible (démo, hors ligne) : stable dans la journée, évolue heure par heure
function noise(x: number) { const s = Math.sin(x * 12.9898) * 43758.5453; return s - Math.floor(s); }
function smooth(seed: number, t: number) { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return noise(seed + i) * (1 - u) + noise(seed + i + 1) * u; }
export function simulateWeather(date: Date, lat: number, lon: number): WeatherData {
  const day = Math.floor(date.valueOf() / DAY_MS), m = date.getMonth(), winter = [11, 0, 1].includes(m), summer = [5, 6, 7].includes(m);
  const base = new Date(date); base.setMinutes(0, 0, 0);
  const at = (t: number): WeatherNow => {
    const h = t / 3.6e6, seed = day * 7.13;
    const cloud = Math.round(Math.min(100, Math.max(0, (summer ? 10 : 35) + smooth(seed, h / 5) * (summer ? 60 : 75))));
    const wet = smooth(seed + 50, h / 4) * (summer ? 0.6 : 1) * (cloud / 100);
    const precip = wet > 0.55 ? +((wet - 0.55) * 8).toFixed(1) : 0;
    const wind = Math.round(4 + smooth(seed + 90, h / 6) * (winter ? 45 : 30));
    const cold = winter && smooth(seed + 7, 0) > 0.5;
    const storm = summer && precip > 2 && noise(seed + Math.floor(h)) > 0.6;
    const code = storm ? 95 : precip > 0 ? (cold ? 73 : precip > 2 ? 63 : precip > 0.6 ? 61 : 53) : cloud > 85 ? 3 : cloud > 40 ? 2 : cloud > 15 ? 1 : 0;
    const hod = new Date(t).getHours() + new Date(t).getMinutes() / 60, diurnal = -Math.cos(((hod - 4) / 24) * 2 * Math.PI);
    const temp = Math.round(((winter ? 4 : summer ? 21 : 12) + diurnal * (summer ? 6 : 4) - (cold ? 6 : 0) - precip) * 10) / 10;
    const hum = Math.round(Math.min(100, 62 - diurnal * 22 + cloud * 0.12 + (precip ? 12 : 0)));
    return { code, cloud, precip, wind, gust: Math.round(wind * 1.5), dir: Math.round(200 + smooth(seed + 130, h / 8) * 120) % 360, temp, hum };
  };
  const hourly = { time: [] as number[], code: [] as number[], cloud: [] as number[], precip: [] as number[], wind: [] as number[], gust: [] as number[], dir: [] as number[] };
  for (let i = -1; i < 14; i++) {
    const t = base.valueOf() + i * 3.6e6, w = at(t);
    hourly.time.push(t); hourly.code.push(w.code); hourly.cloud.push(w.cloud); hourly.precip.push(w.precip); hourly.wind.push(w.wind); hourly.gust.push(w.gust); hourly.dir.push(w.dir);
  }
  return { at: date.valueOf(), lat, lon, current: at(date.valueOf()), hourly };
}
/** Météo à un instant : interpolée entre deux heures (le ciel anticipe en douceur l'heure suivante). */
export function weatherAt(data: WeatherData, t: number): WeatherNow {
  const H = data.hourly, n = H.time.length;
  if (!n || t < H.time[0] || t > H.time[n - 1] + 3.6e6) return data.current;
  const cur = data.current;
  let i = 0; while (i < n - 1 && H.time[i + 1] <= t) i++;
  const j = Math.min(i + 1, n - 1), f = j === i ? 0 : (t - H.time[i]) / (H.time[j] - H.time[i]);
  const lerp = (a: number, b: number) => a + (b - a) * f;
  const ang = (a: number, b: number) => { const d = ((b - a + 540) % 360) - 180; return (a + d * f + 360) % 360; };
  return { code: f > 0.6 ? H.code[j] : H.code[i], cloud: lerp(H.cloud[i], H.cloud[j]), precip: lerp(H.precip[i], H.precip[j]), wind: lerp(H.wind[i], H.wind[j]), gust: lerp(H.gust[i], H.gust[j]), dir: ang(H.dir[i], H.dir[j]), temp: cur.temp, hum: cur.hum };
}
const hm = (d: Date) => `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`;
const hh = (d: Date) => `${d.getHours()} h`;
/** Annonces : changement de temps ou vent fort dans les prochaines heures. */
export function forecastAlerts(data: WeatherData, now: number, hours = 8): string[] {
  const H = data.hourly, out: string[] = [], cur = weatherAt(data, now), curKind = kindOf(cur.code, cur.cloud);
  const wet = (k: SkyKind) => k === 'rain' || k === 'drizzle' || k === 'snow' || k === 'storm';
  let doneKind = false, doneWind = windClassOf(cur.wind, cur.gust) === 'strong';
  for (let i = 0; i < H.time.length; i++) {
    const t = H.time[i]; if (t <= now || t > now + hours * 3.6e6) continue;
    const k = kindOf(H.code[i], H.cloud[i]), inH = Math.max(1, Math.round((t - now) / 3.6e6)), when = inH <= 2 ? `dans ${inH} h` : `vers ${hh(new Date(t))}`;
    if (!doneKind && wet(k) !== wet(curKind)) { out.push(wet(k) ? `${KIND_LABEL[k]} ${when}` : `Fin de ${KIND_LABEL[curKind].toLowerCase()} ${when}`); doneKind = true; }
    if (!doneKind && k === 'storm' && curKind !== 'storm') { out.push(`Orage ${when}`); doneKind = true; }
    if (!doneWind && windClassOf(H.wind[i], H.gust[i]) === 'strong') { out.push(`Vent fort ${when} (rafales ${Math.round(H.gust[i])} km/h)`); doneWind = true; }
  }
  return out;
}

// ---------- État du ciel ----------
export interface SkyOverrides { time?: number | null; kind?: SkyKind | null; wind?: WindClass | null; moonPhase?: number | null }
export interface SkyState {
  date: Date; lat: number; lon: number; place?: string; source: 'réelle' | 'simulée';
  sun: { altitude: number; azimuth: number; times: SunTimes };
  moon: { altitude: number; azimuth: number; fraction: number; phase: number; waxing: boolean; name: string; rise: Date | null; set: Date | null; visible: boolean };
  weather: { kind: SkyKind; label: string; cloud: number; precip: number; intensity: number; wind: number; gust: number; dir: number; windClass: WindClass; windLabel: string; temp: number | null; hum: number | null };
  /** 0 = nuit noire, 1 = plein jour */
  light: number;
  phase: 'nuit' | 'aube' | 'heure bleue' | 'heure dorée' | 'jour' | 'crépuscule';
  mode: 'light' | 'dark';
  alerts: string[];
  sky: { top: string; bottom: string; glow: string };
}
const WIND_SPEED: Record<WindClass, number> = { none: 2, light: 12, moderate: 28, strong: 48 };
const KIND_FORCE: Record<SkyKind, Partial<WeatherNow>> = { clear: { code: 0, cloud: 5, precip: 0 }, cloudy: { code: 2, cloud: 55, precip: 0 }, overcast: { code: 3, cloud: 95, precip: 0 },
  fog: { code: 45, cloud: 100, precip: 0 }, drizzle: { code: 53, cloud: 90, precip: 0.3 }, rain: { code: 63, cloud: 95, precip: 3 }, snow: { code: 73, cloud: 95, precip: 1.5 }, storm: { code: 95, cloud: 100, precip: 6 } };

export function computeSky(lat: number, lon: number, data: WeatherData | null, o: SkyOverrides = {}): SkyState {
  const date = new Date(o.time ?? Date.now()), t = date.valueOf();
  const sp = sunPosition(date, lat, lon), times = sunTimes(date, lat, lon), mp = moonPosition(date, lat, lon), mi = moonIllumination(date), mt = moonTimes(date, lat, lon);
  const phase = o.moonPhase ?? mi.phase, fraction = o.moonPhase != null ? (1 - Math.cos(phase * 2 * Math.PI)) / 2 : mi.fraction;
  const src = data ?? simulateWeather(date, lat, lon);
  let w = weatherAt(src, t);
  if (o.kind) w = { ...w, ...KIND_FORCE[o.kind] } as WeatherNow;
  if (o.kind === 'snow' && (w.temp == null || w.temp > 0)) w = { ...w, temp: -1 };
  if (o.wind) w = { ...w, wind: WIND_SPEED[o.wind], gust: Math.round(WIND_SPEED[o.wind] * 1.45) };
  const kind = o.kind ?? kindOf(w.code, w.cloud), windClass = windClassOf(w.wind, w.gust);
  const intensity = kind === 'storm' ? 1 : Math.min(1, w.precip / 4 + (kind === 'drizzle' ? 0.15 : 0));
  const alt = sp.altitude, light = Math.min(1, Math.max(0, (alt + 12) / 24));
  const ph: SkyState['phase'] = alt < -12 ? 'nuit' : alt < -4 ? (date.getHours() < 12 ? 'aube' : 'crépuscule') : alt < 0 ? 'heure bleue' : alt < 8 ? 'heure dorée' : 'jour';
  const sky = skyColors(alt, w.cloud / 100, kind, fraction * (mp.altitude > 0 ? 1 : 0));
  return {
    date, lat, lon, place: src.place, source: data ? 'réelle' : 'simulée',
    sun: { altitude: alt, azimuth: sp.azimuth, times },
    moon: { altitude: mp.altitude, azimuth: mp.azimuth, fraction, phase, waxing: phase < 0.5, name: moonPhaseName(phase), rise: mt.rise, set: mt.set, visible: mp.altitude > 0 && fraction > 0.03 },
    weather: { kind, label: KIND_LABEL[kind], cloud: Math.round(w.cloud), precip: w.precip, intensity, wind: Math.round(w.wind), gust: Math.round(w.gust), dir: Math.round(w.dir), windClass, windLabel: WIND_LABEL[windClass], temp: w.temp ?? null, hum: w.hum ?? null },
    light, phase: ph, mode: alt > -3 ? 'light' : 'dark', alerts: data || o.time == null ? forecastAlerts(src, t) : forecastAlerts(src, t), sky,
  };
}
export function describeSky(s: SkyState) {
  const parts = [hm(s.date), `${s.weather.label}${s.weather.kind === 'cloudy' || s.weather.kind === 'overcast' ? ` ${s.weather.cloud} %` : ''}${s.weather.temp != null ? ` ${Math.round(s.weather.temp)} °C` : ''}`,
    `${s.weather.windLabel}${s.weather.windClass === 'none' ? '' : ` ${s.weather.wind} km/h ${compassOf(s.weather.dir)}`}`];
  const tm = s.sun.times;
  if (s.sun.altitude > 0 && tm.sunset && tm.sunset > s.date) parts.push(`Coucher ${hm(tm.sunset)}`);
  else if (tm.sunrise && tm.sunrise > s.date) parts.push(`Lever ${hm(tm.sunrise)}`);
  if (s.moon.visible && s.sun.altitude < 0) parts.push(`${s.moon.name} ${Math.round(s.moon.fraction * 100)} %`);
  return parts.join(' · ');
}
export const formatTime = hm;

// ---------- Couleurs ----------
type RGB = [number, number, number];
const hex2 = (h: string): RGB => { const s = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(s.substr(i, 2), 16)) as RGB; };
const toHex = (c: RGB) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
export const mix = (a: string, b: string, t: number) => { const x = hex2(a), y = hex2(b); return toHex([0, 1, 2].map((i) => x[i] + (y[i] - x[i]) * t) as RGB); };
const lum = (h: string) => { const c = hex2(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
export const contrast = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
function ensure(c: string, against: string[], target: number) {
  const dark = against.reduce((s, a) => s + lum(a), 0) / against.length < 0.2, to = dark ? '#FFFFFF' : '#000000';
  let i = 0; while (against.some((a) => contrast(c, a) < target) && i++ < 60) c = mix(c, to, 0.06);
  return c;
}
const rgba = (h: string, a: number) => `rgba(${hex2(h).join(',')},${a})`;
// Couleurs du ciel selon la hauteur du soleil (degrés)
const KEYS: [number, string, string, string][] = [
  [-18, '#04060F', '#0A1028', '#1C2550'], [-12, '#070C24', '#141D45', '#2A2F68'], [-6, '#111848', '#38346E', '#6E5AA8'], [-2, '#1D2A62', '#B9677A', '#FF8A5B'],
  [2, '#36569C', '#FFAA64', '#FFB347'], [6, '#4A82D6', '#FFD39C', '#FFD27A'], [15, '#3C8CE4', '#BFE2FF', '#FFF0B8'], [40, '#2E7FE0', '#D8EDFF', '#FFFBE6'], [90, '#2E7FE0', '#D8EDFF', '#FFFBE6'],
];
export function skyColors(alt: number, cloud: number, kind: SkyKind, moonLight: number) {
  let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= alt) i++;
  const a = KEYS[i], b = KEYS[i + 1], f = Math.max(0, Math.min(1, (alt - a[0]) / (b[0] - a[0])));
  let top = mix(a[1], b[1], f), bottom = mix(a[2], b[2], f), glow = mix(a[3], b[3], f);
  const day = Math.min(1, Math.max(0, (alt + 6) / 12)), grey = mix('#20242E', '#A7B0BA', day);
  const veil = Math.min(0.85, cloud * 0.55 + (['rain', 'drizzle', 'snow'].includes(kind) ? 0.18 : 0) + (kind === 'storm' ? 0.35 : 0) + (kind === 'fog' ? 0.4 : 0));
  top = mix(top, kind === 'storm' ? mix(grey, '#000000', 0.45) : grey, veil); bottom = mix(bottom, kind === 'fog' ? mix(grey, '#FFFFFF', 0.25) : grey, veil * 0.9);
  glow = mix(glow, grey, veil * 0.7);
  if (alt < -6 && moonLight > 0) { top = mix(top, '#26346A', moonLight * 0.25 * (1 - cloud)); bottom = mix(bottom, '#3A4A80', moonLight * 0.2 * (1 - cloud)); }
  return { top, bottom, glow };
}
/** Jetons CSS du thème Zénith pour un mode (mêmes noms que les autres thèmes ; préfixe optionnel, ex. "g-"). */
export function skyTokens(s: SkyState, mode: 'light' | 'dark', prefix = ''): Record<string, string> {
  const { top, bottom, glow } = s.sky, dark = mode === 'dark', golden = s.phase === 'heure dorée' || s.phase === 'heure bleue';
  const bgTop = dark ? mix(top, '#000000', 0.12 + s.light * 0.55) : mix(top, '#FFFFFF', 0.25 + (1 - s.light) * 0.6);
  const bgBot = dark ? mix(bottom, '#000000', 0.2 + s.light * 0.55) : mix(bottom, '#FFFFFF', 0.35 + (1 - s.light) * 0.55);
  const base = dark ? mix(mix(bgTop, bgBot, 0.5), '#0A0E18', 0.55) : mix('#FFFFFF', bgTop, 0.04);
  const text = ensure(dark ? '#F2F6FF' : '#0E1626', [base, bgTop, bgBot], 7);
  const accent0 = s.light < 0.25 ? (dark ? '#A9B8FF' : '#3F4FC8') : golden ? (dark ? '#FFB45A' : '#B4520C') : (dark ? '#7CC4FF' : '#1D64C4');
  const accent = ensure(accent0, [base], 4.5);
  const on = [base, '#FFFFFF', '#0B0F1A'].sort((p, q) => contrast(q, accent) - contrast(p, accent))[0];
  const good = ensure(dark ? '#7EE2A8' : '#1E6B45', [base], 5.2), bad = ensure(dark ? '#FF9AA2' : '#B3261E', [base], 5.2), warn = ensure(dark ? '#F2D38A' : '#7A5600', [base], 5.2);
  const c = [accent, ensure(dark ? '#8FD3FF' : '#0E7FA8', [base], 3), ensure(dark ? '#FFC98A' : '#A8620A', [base], 3), ensure(dark ? '#C9B8FF' : '#5A48C0', [base], 3)];
  const sunUp = s.sun.altitude > -4, moonOn = s.moon.visible && !sunUp;
  const o: Record<string, string> = {
    bg: `linear-gradient(180deg, ${bgTop} 0%, ${bgBot} 100%)`, text, muted: rgba(text, dark ? 0.74 : 0.72),
    glass: dark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.62)', 'glass-solid': rgba(base, 0.95),
    border: dark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.9)',
    shadow: dark ? '0 10px 40px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)' : `0 10px 40px ${rgba(text, 0.12)}, inset 0 1px 0 rgba(255,255,255,0.9)`,
    chip: dark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.65)', 'chip-border': dark ? 'rgba(255,255,255,0.16)' : rgba(text, 0.12),
    grid: rgba(text, dark ? 0.1 : 0.08), track: rgba(text, dark ? 0.1 : 0.08), accent, 'on-accent': on, line: accent, area: dark ? '0.45' : '0.3', 'accent-glow': 'none',
    good, bad, 'ok-bg': rgba(good, dark ? 0.14 : 0.1), 'ok-fg': good, 'ok-bd': rgba(good, 0.35), 'wait-bg': rgba(warn, dark ? 0.16 : 0.12), 'wait-fg': warn, 'wait-bd': rgba(warn, 0.38),
    'fail-bg': rgba(bad, dark ? 0.14 : 0.1), 'fail-fg': bad, 'fail-bd': rgba(bad, 0.36), 'nav-on': dark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.82)', 'nav-on-border': dark ? 'rgba(255,255,255,0.2)' : rgba(text, 0.1),
    'logo-bg': accent, 'logo-fg': on, progress: accent, title: text,
    halo1: sunUp ? glow : moonOn ? '#9FB4FF' : glow, h1o: String(+(sunUp ? 0.45 * (1 - s.weather.cloud / 140) : moonOn ? 0.18 + s.moon.fraction * 0.2 : 0.15).toFixed(2)),
    halo2: mix(top, accent, 0.3), h2o: dark ? '0.3' : '0.25', halo3: bottom, h3o: dark ? '0.22' : '0.3',
  };
  c.forEach((v, i) => { o[`c${i + 1}`] = v; });
  if (!prefix) return o;
  const p: Record<string, string> = {};
  Object.keys(o).forEach((k) => { p[prefix + k] = o[k]; });
  return p;
}
/** Feuille de style complète du thème Zénith (clair + sombre) pour [data-theme="zenith"]. */
export function skyCss(s: SkyState, prefix = '', themeId = 'zenith') {
  const sel = `[data-theme="${themeId}"]`, block = (m: 'light' | 'dark') => `${sel}[data-mode="${m}"] { ${Object.entries(skyTokens(s, m, prefix)).map(([k, v]) => `--${k}: ${v};`).join(' ')} }`;
  return `${sel} { --${prefix}font-body: 'Manrope', system-ui, sans-serif; --${prefix}font-display: 'Manrope', system-ui, sans-serif; --${prefix}display-weight: 800; --${prefix}display-track: -0.02em; --${prefix}r-card: 20px; --${prefix}r-panel: 22px; --${prefix}r-ctl: 14px; --${prefix}r-nav: 12px; --${prefix}r-avatar: 10px; --${prefix}r-logo: 10px; --${prefix}blur: 22px; --${prefix}sat: 120%; }\n${block('dark')}\n${block('light')}\n`;
}
/** Courbe du soleil sur 24 h (pour le panneau d'info) : hauteur toutes les 20 min. */
export function sunCurve(date: Date, lat: number, lon: number) {
  const start = new Date(date); start.setHours(0, 0, 0, 0);
  return Array.from({ length: 73 }, (_, i) => sunPosition(new Date(start.valueOf() + i * 12e5), lat, lon).altitude);
}
