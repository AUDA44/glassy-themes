/* Zénith — rendu du ciel : soleil et lune (DOM), étoiles, nuages, brouillard, pluie, neige, vent et éclairs (un seul canvas).
 * Indépendant de React. Pause automatique onglet caché ; mode statique pour les animations réduites ; densité réduite si l'appareil peine. */
import type { SkyState } from "./sky-core";
import { mix } from "./sky-core";

interface Cloud { x: number; y: number; w: number; sprite: HTMLCanvasElement | null; speed: number }
interface Drop { x: number; y: number; v: number; l: number; r: number; ph: number }
interface Star { x: number; y: number; r: number; ph: number }

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Forme éclairée de la lune (hémisphère nord) : chemin SVG dans un carré de 2r. */
export function moonPath(r: number, fraction: number, waxing: boolean) {
  const rx = Math.abs(r * (1 - 2 * fraction)), outer = waxing ? 1 : 0, inner = waxing ? (fraction < 0.5 ? 0 : 1) : (fraction < 0.5 ? 1 : 0);
  return `M ${r} 0 A ${r} ${r} 0 0 ${outer} ${r} ${2 * r} A ${rx} ${r} 0 0 ${inner} ${r} 0 Z`;
}

export class SkyRenderer {
  private root: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sun: HTMLDivElement;
  private moon: HTMLDivElement;
  private flash: HTMLDivElement;
  private state: SkyState | null = null;
  private animate = true;
  private raf = 0;
  private last = 0;
  private W = 0;
  private H = 0;
  private dpr = 1;
  private clouds: Cloud[] = [];
  private drops: Drop[] = [];
  private streaks: Drop[] = [];
  private stars: Star[] = [];
  private density = 1;
  private slow = 0;
  private nextFlash = 0;
  private cloudKey = "";
  private onResize = () => this.resize();
  private onVis = () => { if (document.hidden) this.stop(); else this.start(); };

  constructor(root: HTMLElement, private maxDpr = 1.5) {
    this.root = root;
    root.classList.add("zn-sky");
    root.setAttribute("aria-hidden", "true");
    this.canvas = document.createElement("canvas"); this.canvas.className = "zn-canvas";
    this.sun = document.createElement("div"); this.sun.className = "zn-sun";
    this.moon = document.createElement("div"); this.moon.className = "zn-moon";
    this.flash = document.createElement("div"); this.flash.className = "zn-flash";
    root.append(this.sun, this.moon, this.canvas, this.flash);
    this.ctx = this.canvas.getContext("2d")!;
    window.addEventListener("resize", this.onResize);
    document.addEventListener("visibilitychange", this.onVis);
    this.resize();
  }

  /** Nouvel état du ciel. animate = false : une seule image fixe (animations réduites). */
  update(state: SkyState, animate = true) {
    const prev = this.state;
    this.state = state; this.animate = animate;
    this.placeBodies();
    const key = `${state.weather.kind}|${Math.round(state.weather.cloud / 10)}|${Math.round(state.light * 10)}|${this.W}`;
    if (key !== this.cloudKey) { this.cloudKey = key; this.buildClouds(); }
    if (!prev || prev.weather.kind !== state.weather.kind || Math.abs(prev.weather.intensity - state.weather.intensity) > 0.15 || prev.weather.windClass !== state.weather.windClass) this.buildParticles();
    if (!this.stars.length) this.buildStars();
    if (animate) this.start(); else { this.stop(); this.draw(0); }
  }

  start() { if (!this.raf && this.animate && !document.hidden && this.state) { this.last = performance.now(); this.raf = requestAnimationFrame(this.loop); } }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  destroy() {
    this.stop(); window.removeEventListener("resize", this.onResize); document.removeEventListener("visibilitychange", this.onVis);
    this.root.replaceChildren(); this.root.classList.remove("zn-sky");
  }

  private loop = (t: number) => {
    // Cadence adaptée : 30 images/s avec pluie ou neige, 10 images/s pour un ciel calme (nuages, étoiles)
    const busy = this.drops.length > 0 || this.streaks.length > 0 || this.state?.weather.kind === "storm";
    if (t - this.last < (busy ? 31 : 98)) { this.raf = requestAnimationFrame(this.loop); return; }
    const dt = Math.min(0.1, (t - this.last) / 1000); this.last = t;
    // Si l'affichage peine (moins de 22 images/s), on allège progressivement
    this.slow = dt > (busy ? 0.045 : 0.15) ? this.slow + 1 : Math.max(0, this.slow - 1);
    if (this.slow > 45 && this.density > 0.25) { this.density *= 0.6; this.slow = 0; this.buildParticles(); }
    this.draw(dt);
    this.raf = requestAnimationFrame(this.loop);
  };

  private resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);
    this.W = window.innerWidth; this.H = window.innerHeight;
    this.canvas.width = Math.round(this.W * this.dpr); this.canvas.height = Math.round(this.H * this.dpr);
    this.canvas.style.width = this.W + "px"; this.canvas.style.height = this.H + "px";
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.stars = []; this.cloudKey = "";
    if (this.state) this.update(this.state, this.animate);
  }

  /** Position à l'écran : est à gauche, ouest à droite ; horizon aux 4/5 de la hauteur. */
  private project(az: number, alt: number, maxAlt: number) {
    const x = clamp((az - 45) / 270, 0.04, 0.96) * this.W, horizon = this.H * 0.8;
    return { x, y: horizon - clamp(alt / maxAlt, -0.2, 1) * this.H * 0.68 };
  }
  private placeBodies() {
    const s = this.state!, cloud = s.weather.cloud / 100, maxAlt = Math.max(25, s.sun.times.noonAltitude);
    const sp = this.project(s.sun.azimuth, s.sun.altitude, maxAlt), low = s.sun.altitude < 8;
    const sunOp = clamp((s.sun.altitude + 4) / 5, 0, 1) * (1 - cloud * 0.8) * (s.weather.kind === "fog" ? 0.4 : 1);
    this.sun.style.transform = `translate(${sp.x}px, ${sp.y}px) translate(-50%, -50%) scale(${low ? 1.25 : 1})`;
    this.sun.style.opacity = sunOp.toFixed(2);
    this.sun.style.setProperty("--zn-core", low ? "#FFD08A" : "#FFF8DC");
    this.sun.style.setProperty("--zn-glow", low ? "rgba(255,138,64,0.55)" : "rgba(255,236,170,0.5)");
    const m = s.moon, mpos = this.project(m.azimuth, m.altitude, 60);
    const moonOp = m.visible ? clamp(m.altitude / 4, 0, 1) * (1 - cloud * 0.85) * (s.sun.altitude > 0 ? 0.45 : 1) : 0;
    this.moon.style.transform = `translate(${mpos.x}px, ${mpos.y}px) translate(-50%, -50%)`;
    this.moon.style.opacity = moonOp.toFixed(2);
    const r = 26;
    this.moon.innerHTML = `<svg viewBox="0 0 ${2 * r} ${2 * r}" width="${2 * r}" height="${2 * r}"><circle cx="${r}" cy="${r}" r="${r - 0.5}" fill="rgba(200,210,235,0.12)"/><path d="${moonPath(r, m.fraction, m.waxing)}" fill="#F3F0E6"/></svg>`;
    this.moon.style.setProperty("--zn-moon-glow", `rgba(220,228,255,${(0.15 + m.fraction * 0.35).toFixed(2)})`);
  }
  private buildStars() {
    const n = Math.round((this.W * this.H) / 9000);
    this.stars = Array.from({ length: n }, () => ({ x: Math.random() * this.W, y: Math.random() * this.H * 0.75, r: Math.random() * 1.2 + 0.3, ph: Math.random() * 6.28 }));
  }
  private buildClouds() {
    const s = this.state!, k = s.weather.kind, cover = s.weather.cloud / 100;
    const n = k === "fog" ? 0 : Math.round(cover * 12 * (k === "overcast" || k === "rain" || k === "storm" ? 1.25 : 1));
    const night = 1 - s.light;
    const col = k === "storm" ? mix("#5A6270", "#1A1D24", night) : k === "rain" || k === "overcast" || k === "drizzle" || k === "snow" ? mix("#C9D0D8", "#2A303C", night) : mix("#FFFFFF", "#3A4256", night);
    this.clouds = Array.from({ length: n }, (_, i) => {
      const w = this.W * (0.18 + Math.random() * 0.22);
      return { x: Math.random() * (this.W + w) - w, y: this.H * (0.04 + Math.random() * 0.5) + (i % 3) * 8, w, sprite: this.cloudSprite(w, col, 0.35 + cover * 0.4), speed: 0.6 + Math.random() * 0.8 };
    });
  }
  private cloudSprite(w: number, color: string, alpha: number) {
    const c = document.createElement("canvas"), h = w * 0.45; c.width = Math.round(w); c.height = Math.round(h);
    const x = c.getContext("2d")!, rgb = [1, 3, 5].map((i) => parseInt(color.substr(i, 2), 16)).join(",");
    for (let i = 0; i < 7; i++) {
      const cx = w * (0.15 + Math.random() * 0.7), cy = h * (0.45 + Math.random() * 0.25), r = h * (0.28 + Math.random() * 0.3);
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, `rgba(${rgb},${alpha})`); g.addColorStop(1, `rgba(${rgb},0)`);
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.29); x.fill();
    }
    return c;
  }
  private buildParticles() {
    const s = this.state!, k = s.weather.kind, it = s.weather.intensity, d = this.density;
    const n = k === "rain" || k === "storm" ? 60 + 240 * it : k === "drizzle" ? 70 : k === "snow" ? 40 + 140 * it : 0;
    this.drops = Array.from({ length: Math.round(n * d) }, () => ({ x: Math.random() * this.W * 1.4 - this.W * 0.2, y: Math.random() * this.H, v: 0.8 + Math.random() * 0.4, l: 12 + Math.random() * 12, r: 1.2 + Math.random() * 2.2, ph: Math.random() * 6.28 }));
    const wc = s.weather.windClass, ns = wc === "strong" ? 16 : wc === "moderate" ? 6 : 0;
    this.streaks = Array.from({ length: Math.round(ns * d) }, () => ({ x: Math.random() * this.W, y: Math.random() * this.H * 0.85, v: 0.7 + Math.random() * 0.6, l: 80 + Math.random() * 140, r: 0, ph: Math.random() * 6.28 }));
  }

  private draw(dt: number) {
    const s = this.state; if (!s) return;
    const c = this.ctx, W = this.W, H = this.H, t = performance.now() / 1000, k = s.weather.kind;
    c.clearRect(0, 0, W, H);
    // Vent : sens selon la direction d'où il vient (vent d'ouest → vers la droite), rafales en vagues
    const dirSign = Math.sin((s.weather.dir + 180) * Math.PI / 180) >= 0 ? 1 : -1;
    const gust = s.weather.windClass === "strong" ? 1 + 0.5 * Math.max(0, Math.sin(t * 0.9) * Math.sin(t * 0.37)) : 1;
    const windPx = s.weather.wind * 7 * dirSign * gust;
    // Étoiles
    const starA = clamp((0.35 - s.light) / 0.35, 0, 1) * (1 - s.weather.cloud / 100) * (1 - s.moon.fraction * (s.moon.visible ? 0.45 : 0));
    if (starA > 0.02) {
      c.fillStyle = "#FFFFFF";
      for (const st of this.stars) { c.globalAlpha = starA * (0.55 + 0.45 * Math.sin(t * 1.3 + st.ph)); c.beginPath(); c.arc(st.x, st.y, st.r, 0, 6.29); c.fill(); }
      c.globalAlpha = 1;
    }
    // Brouillard
    if (k === "fog") {
      const night = 1 - s.light, rgb = night > 0.5 ? "90,100,120" : "235,238,242";
      for (let i = 0; i < 3; i++) {
        const y = H * (0.45 + i * 0.16), off = ((t * (6 + i * 3) * dirSign) % W + W) % W;
        const g = c.createLinearGradient(0, y - 80, 0, y + 80); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(0.5, `rgba(${rgb},${0.22 + i * 0.06})`); g.addColorStop(1, `rgba(${rgb},0)`);
        c.fillStyle = g; c.save(); c.translate(off - W, 0); c.fillRect(0, y - 80, W * 2, 160); c.restore();
      }
    }
    // Nuages
    const cs = (6 + Math.abs(s.weather.wind) * 1.4) * dirSign * gust;
    for (const cl of this.clouds) {
      cl.x += cs * cl.speed * dt;
      if (cl.x > W + 20) cl.x = -cl.w; if (cl.x < -cl.w - 20) cl.x = W;
      if (cl.sprite) c.drawImage(cl.sprite, cl.x, cl.y);
    }
    // Traînées de vent
    if (this.streaks.length) {
      c.strokeStyle = document.documentElement.dataset.mode === "light" ? "rgba(60,80,115,0.18)" : "rgba(200,215,255,0.16)"; c.lineWidth = 1.2; c.lineCap = "round";
      for (const w of this.streaks) {
        w.x += (windPx * 1.8 + 120 * dirSign) * w.v * dt;
        if (w.x > W + w.l) { w.x = -w.l; w.y = Math.random() * H * 0.85; } if (w.x < -w.l * 2) { w.x = W + w.l; w.y = Math.random() * H * 0.85; }
        const wave = Math.sin(t * 3 + w.ph) * 6;
        c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + w.ph);
        c.beginPath(); c.moveTo(w.x, w.y); c.quadraticCurveTo(w.x + w.l * 0.5 * dirSign, w.y + wave, w.x + w.l * dirSign, w.y); c.stroke();
      }
      c.globalAlpha = 1;
    }
    // Pluie, bruine, neige
    if (this.drops.length) {
      const snow = k === "snow", fall = snow ? 60 : k === "drizzle" ? 520 : 900;
      if (snow) {
        const dayLight = s.light > 0.55 && document.documentElement.dataset.mode === "light";
        c.fillStyle = dayLight ? "rgba(255,255,255,0.95)" : "rgba(225,232,255,0.85)";
        c.strokeStyle = "rgba(70,90,125,0.35)"; c.lineWidth = 0.8;
        for (const p of this.drops) {
          p.y += fall * p.v * dt; p.x += (windPx * 0.35 + Math.sin(t + p.ph) * 18) * dt;
          if (p.y > H) { p.y = -5; p.x = Math.random() * W * 1.4 - W * 0.2; }
          c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.29); c.fill(); if (dayLight) c.stroke();
        }
      } else {
        const ang = Math.atan2(windPx, fall), dx = Math.sin(ang), dy = Math.cos(ang);
        c.strokeStyle = document.documentElement.dataset.mode === "light" ? "rgba(60,80,115,0.42)" : "rgba(175,195,235,0.5)"; c.lineWidth = k === "drizzle" ? 0.8 : 1.1; c.lineCap = "round";
        c.beginPath();
        for (const p of this.drops) {
          p.y += fall * p.v * dt; p.x += windPx * p.v * dt;
          if (p.y > H) { p.y = -p.l; p.x = Math.random() * W * 1.4 - W * 0.2; }
          const l = k === "drizzle" ? p.l * 0.5 : p.l;
          c.moveTo(p.x, p.y); c.lineTo(p.x - dx * l, p.y - dy * l);
        }
        c.stroke();
      }
    }
    // Éclairs : un seul flash doux, espacé de 7 à 15 s (pas de clignotement rapide)
    if (k === "storm" && this.animate) {
      if (!this.nextFlash) this.nextFlash = t + 4;
      if (t > this.nextFlash) { this.flash.classList.remove("on"); void this.flash.offsetWidth; this.flash.classList.add("on"); this.nextFlash = t + 7 + Math.random() * 8; document.dispatchEvent(new CustomEvent("glassy:lightning")); }
    }
  }
}
