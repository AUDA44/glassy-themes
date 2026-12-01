/* Zénith — « vitre vivante » : l'écran devient une fenêtre.
 * Gouttes de pluie (reflet inversé du ciel, glissent selon le vent), givre sur les bords quand il gèle,
 * buée à l'aube ou par brouillard (s'essuie au doigt ou à la souris, revient doucement), éclairs qui illuminent le verre.
 * Canvas 2D au-dessus de l'interface, sans interaction (pointer-events: none), résolution et densité adaptatives. */
import type { SkyState } from "./sky-core";

export type PaneMode = "auto" | "off" | "rain" | "frost" | "mist" | "all";
export interface PaneLevels { rain: number; frost: number; mist: number }

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Intensité de chaque effet selon le ciel réel (0 à 1). */
export function paneOf(s: SkyState, mode: PaneMode = "auto"): PaneLevels {
  if (mode === "off") return { rain: 0, frost: 0, mist: 0 };
  if (mode === "rain") return { rain: 0.75, frost: 0, mist: 0 };
  if (mode === "frost") return { rain: 0, frost: 0.9, mist: 0 };
  if (mode === "mist") return { rain: 0, frost: 0, mist: 0.85 };
  if (mode === "all") return { rain: 0.6, frost: 0.7, mist: 0.6 };
  const w = s.weather, k = w.kind, alt = s.sun.altitude;
  const rain = k === "storm" ? 1 : k === "rain" ? 0.55 + w.intensity * 0.4 : k === "drizzle" ? 0.3 : 0;
  const cold = w.temp != null ? clamp((1.5 - w.temp) / 5, 0, 1) : k === "snow" ? 0.6 : 0;
  const frost = clamp(cold * (alt < 20 ? 1 : 0.55) + (k === "snow" ? 0.25 : 0), 0, 1);
  const dawn = alt > -7 && alt < 14 && s.date.getHours() < 13;
  const humid = w.hum != null ? clamp((w.hum - 82) / 16, 0, 1) : 0;
  const mist = clamp(k === "fog" ? 0.7 : (dawn ? humid * 0.75 : humid * 0.25), 0, 0.85);
  return { rain, frost, mist };
}

interface Drop { x: number; y: number; r: number; vy: number; vx: number; slide: boolean; life: number }

export class SkyPane {
  private cv: HTMLCanvasElement; private ctx: CanvasRenderingContext2D;
  private fog: HTMLCanvasElement; private fctx: CanvasRenderingContext2D;      // buée + givre (basse résolution)
  private wipe: HTMLCanvasElement; private wctx: CanvasRenderingContext2D;    // traces essuyées
  private frostTex: HTMLCanvasElement | null = null;
  private sprite: HTMLCanvasElement | null = null; private spriteKey = "";
  private drops: Drop[] = [];
  private blur: HTMLDivElement; private mask: HTMLCanvasElement; private mctx: CanvasRenderingContext2D; private lastMask = 0; private maskOn = false; private noBlur = false;
  private W = 0; private H = 0; private dpr = 1; private fs = 0.35;
  private raf = 0; private last = 0; private lastPaint = 0; private slow = 0; private budget = 1;
  private lv: PaneLevels = { rain: 0, frost: 0, mist: 0 };
  private state: SkyState | null = null; private animate = true; private mode: "light" | "dark" = "dark";
  private flashUntil = 0; private wiped = false; private lastWipe = 0; private px = -1; private py = -1; private penT = 0;
  private onResize = () => this.resize();
  private onMove = (e: PointerEvent) => { if (e.pointerType !== "touch") this.rub(e.clientX, e.clientY, 28); };
  // au doigt : touchmove continue pendant le défilement (pointermove s'arrête dès que la page défile)
  private onTouch = (e: TouchEvent) => { const t = e.touches[0]; if (t) this.rub(t.clientX, t.clientY, 34); };
  private onFlash = () => { this.flashUntil = performance.now() + 650; const r = document.documentElement; r.classList.add("zn-lit"); window.setTimeout(() => r.classList.remove("zn-lit"), 650); };
  private onVis = () => { if (document.hidden) this.stop(); else this.start(); };

  constructor(private root: HTMLElement) {
    this.cv = document.createElement("canvas"); this.cv.className = "zn-pane-cv";
    this.ctx = this.cv.getContext("2d")!;
    this.fog = document.createElement("canvas"); this.fctx = this.fog.getContext("2d")!;
    this.wipe = document.createElement("canvas"); this.wctx = this.wipe.getContext("2d")!;
    // Flou réel derrière la buée et le givre (masque recalculé quand on essuie)
    this.blur = document.createElement("div"); this.blur.className = "zn-pane-blur";
    this.mask = document.createElement("canvas"); this.mctx = this.mask.getContext("2d")!;
    root.append(this.blur, this.cv);
    window.addEventListener("resize", this.onResize); window.addEventListener("pointermove", this.onMove, { passive: true }); window.addEventListener("touchmove", this.onTouch, { passive: true });
    document.addEventListener("glassy:lightning", this.onFlash); document.addEventListener("visibilitychange", this.onVis);
    this.resize();
  }
  /** Niveaux actifs (pour l'affichage ou les tests). */
  get levels(): PaneLevels { return { ...this.lv }; }

  update(state: SkyState, animate = true, mode: PaneMode = "auto", eco = false) {
    const prev = this.lv;
    this.state = state; this.animate = animate; this.mode = state.mode; this.budget = eco ? 0.5 : 1;
    this.lv = paneOf(state, mode);
    const any = this.lv.rain + this.lv.frost + this.lv.mist > 0.02;
    this.root.hidden = !any;
    if ((this.lv.frost > 0) !== (prev.frost > 0) || !this.frostTex) this.frostTex = this.lv.frost > 0 ? this.makeFrost() : null;
    if (!this.lv.rain) this.drops = [];
    else if (!this.drops.length) this.seed(this.maxDrops());
    if (!any) { this.stop(); this.ctx.clearRect(0, 0, this.cv.width, this.cv.height); return; }
    this.paint(0.016);
    if (animate) this.start(); else this.stop();
  }
  private needsLoop() { return this.animate && !this.root.hidden && (this.lv.rain > 0 || this.wiped); }
  start() { if (!this.raf && this.needsLoop() && !document.hidden) { this.last = performance.now(); this.raf = requestAnimationFrame(this.loop); } }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  destroy() {
    this.stop(); window.removeEventListener("resize", this.onResize); window.removeEventListener("pointermove", this.onMove); window.removeEventListener("touchmove", this.onTouch);
    document.removeEventListener("glassy:lightning", this.onFlash); document.removeEventListener("visibilitychange", this.onVis); this.cv.remove();
  }

  private resize() {
    this.dpr = Math.min(window.innerWidth < 760 ? 1 : 1.5, window.devicePixelRatio || 1); this.W = window.innerWidth; this.H = window.innerHeight;
    this.cv.width = Math.round(this.W * this.dpr); this.cv.height = Math.round(this.H * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    for (const c of [this.fog, this.wipe]) { c.width = Math.max(1, Math.round(this.W * this.fs)); c.height = Math.max(1, Math.round(this.H * this.fs)); }
    this.frostTex = this.lv.frost > 0 ? this.makeFrost() : null;
    this.drops = this.drops.filter((d) => d.x < this.W && d.y < this.H);
    if (this.state && !this.raf) this.paint(0);
  }
  private maxDrops() { return Math.round((50 + this.lv.rain * 230) * this.budget * clamp((this.W * this.H) / (1440 * 900), 0.35, 1.4)); }
  private seed(n: number) { for (let i = 0; i < n; i++) this.drops.push(this.newDrop(Math.random() * this.W, Math.random() * this.H)); }
  private newDrop(x: number, y: number): Drop {
    const big = Math.random() < 0.14 + this.lv.rain * 0.14;
    return { x, y, r: big ? 6 + Math.random() * 6 : 1.5 + Math.random() * 3.5, vy: 0, vx: 0, slide: false, life: 0 };
  }

  // ---- Essuyer la buée / le givre ----
  private rub(x: number, y: number, size: number) {
    if (this.lv.mist + this.lv.frost < 0.05 || this.root.hidden) return;
    const s = this.fs, w = this.wctx;
    w.globalCompositeOperation = "source-over"; w.strokeStyle = "#000"; w.lineCap = "round"; w.lineWidth = size * s * 2;
    w.beginPath(); w.moveTo((this.px < 0 ? x : this.px) * s, (this.py < 0 ? y : this.py) * s); w.lineTo(x * s, y * s); w.stroke();
    this.px = x; this.py = y; this.wiped = true; this.lastWipe = performance.now();
    window.clearTimeout(this.penT); this.penT = window.setTimeout(() => { this.px = this.py = -1; }, 120);
    if (this.animate) this.start(); else this.paint(0);
  }

  // ---- Givre : cristaux ramifiés depuis les bords (généré une fois) ----
  private makeFrost(): HTMLCanvasElement {
    const c = document.createElement("canvas"), s = 0.5, W = Math.max(2, Math.round(this.W * s)), H = Math.max(2, Math.round(this.H * s));
    c.width = W; c.height = H; const x = c.getContext("2d")!;
    const edge = Math.min(W, H) * 0.2;
    const g1 = x.createLinearGradient(0, 0, edge, 0), g2 = x.createLinearGradient(W, 0, W - edge, 0), g3 = x.createLinearGradient(0, H, 0, H - edge * 1.2), g4 = x.createLinearGradient(0, 0, 0, edge * 0.8);
    for (const g of [g1, g2, g3, g4]) { g.addColorStop(0, "rgba(235,244,255,0.55)"); g.addColorStop(1, "rgba(235,244,255,0)"); }
    x.fillStyle = g1; x.fillRect(0, 0, edge, H); x.fillStyle = g2; x.fillRect(W - edge, 0, edge, H);
    x.fillStyle = g3; x.fillRect(0, H - edge * 1.2, W, edge * 1.2); x.fillStyle = g4; x.fillRect(0, 0, W, edge * 0.8);
    x.lineCap = "round";
    const branch = (px: number, py: number, a: number, len: number, depth: number) => {
      const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len;
      x.strokeStyle = `rgba(245,250,255,${0.18 + depth * 0.1})`; x.lineWidth = 0.4 + depth * 0.35;
      x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke();
      if (depth > 0) for (let i = 0; i < 3; i++) { const t = 0.3 + i * 0.25; branch(px + (ex - px) * t, py + (ey - py) * t, a + (i % 2 ? 1 : -1) * (0.9 + Math.random() * 0.3), len * 0.45, depth - 1); }
    };
    const n = Math.round((W + H) * 0.55);
    for (let i = 0; i < n; i++) {
      const side = Math.random(), d = Math.pow(Math.random(), 2.2) * edge;
      let px: number, py: number, a: number;
      if (side < 0.32) { px = d; py = Math.random() * H; a = (Math.random() - 0.5) * 1.6; }
      else if (side < 0.64) { px = W - d; py = Math.random() * H; a = Math.PI + (Math.random() - 0.5) * 1.6; }
      else if (side < 0.88) { px = Math.random() * W; py = H - d; a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6; }
      else { px = Math.random() * W; py = d; a = Math.PI / 2 + (Math.random() - 0.5) * 1.6; }
      branch(px, py, a, 4 + Math.random() * 14 * (1 - d / edge), 2);
    }
    return c;
  }

  // ---- Goutte : lentille qui montre le ciel à l'envers ----
  private dropSprite(): HTMLCanvasElement {
    const s = this.state!, key = s.sky.top + s.sky.bottom + this.mode;
    if (this.sprite && this.spriteKey === key) return this.sprite;
    const R = 32, c = document.createElement("canvas"); c.width = c.height = R * 2 + 8; const x = c.getContext("2d")!, cx = R + 4, cy = R + 4;
    const lift = (h: string, k: number) => { const n = parseInt(h.replace("#", ""), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * k)); return `rgb(${c.join(",")})`; };
    // ombre portée sur le verre
    x.fillStyle = "rgba(0,0,0,0.28)"; x.beginPath(); x.ellipse(cx + R * 0.06, cy + R * 0.2, R * 0.98, R * 0.92, 0, 0, Math.PI * 2); x.fill();
    // corps : le ciel vu à travers, à l'envers (l'horizon en haut), éclairci
    const g = x.createLinearGradient(0, cy - R, 0, cy + R); g.addColorStop(0, lift(s.sky.bottom, 0.35)); g.addColorStop(0.55, lift(s.sky.top, 0.12)); g.addColorStop(1, lift(s.sky.top, 0.45));
    x.globalAlpha = 0.9; x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.fill(); x.globalAlpha = 1;
    // bord réfracté : sombre en haut, lumineux en bas
    const rim = x.createLinearGradient(0, cy - R, 0, cy + R); rim.addColorStop(0, "rgba(10,16,30,0.55)"); rim.addColorStop(0.45, "rgba(10,16,30,0.08)"); rim.addColorStop(0.75, "rgba(255,255,255,0.15)"); rim.addColorStop(1, "rgba(255,255,255,0.85)");
    x.strokeStyle = rim; x.lineWidth = R * 0.16; x.beginPath(); x.arc(cx, cy, R * 0.92, 0, Math.PI * 2); x.stroke();
    const glow = x.createRadialGradient(cx, cy + R * 0.45, 1, cx, cy + R * 0.45, R * 0.75); glow.addColorStop(0, "rgba(255,255,255,0.55)"); glow.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = glow; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.fill();
    // reflet net
    x.fillStyle = "rgba(255,255,255,0.95)"; x.beginPath(); x.ellipse(cx - R * 0.32, cy - R * 0.45, R * 0.24, R * 0.14, -0.55, 0, Math.PI * 2); x.fill();
    x.fillStyle = "rgba(255,255,255,0.6)"; x.beginPath(); x.arc(cx + R * 0.38, cy - R * 0.2, R * 0.07, 0, Math.PI * 2); x.fill();
    this.sprite = c; this.spriteKey = key; return c;
  }

  private loop = (t: number) => {
    if (this.wiped && t - this.lastWipe > 30000) { this.wiped = false; this.wctx.clearRect(0, 0, this.wipe.width, this.wipe.height); }
    if (!this.needsLoop()) { this.raf = 0; this.paint(0.016); return; }
    this.raf = requestAnimationFrame(this.loop);
    const busy = this.lv.rain > 0 || this.wiped;
    if (t - this.lastPaint < (busy ? 33 : 100)) return;
    const dt = Math.min(0.1, (t - this.last) / 1000); this.last = t; this.lastPaint = t;
    if (dt > 0.07) { if (++this.slow > 30 && this.maskOn && !this.noBlur) { this.noBlur = true; this.slow = 0; } else if (this.slow > 30 && this.budget > 0.35) { this.budget *= 0.7; this.slow = 0; this.drops.length = Math.min(this.drops.length, this.maxDrops()); } } else this.slow = Math.max(0, this.slow - 1);
    this.step(dt); this.paint(dt);
  };

  private step(dt: number) {
    const s = this.state; if (!s || !this.lv.rain) return;
    const toward = ((s.weather.dir + 180) % 360) * Math.PI / 180, windX = -Math.sin(toward) * clamp(s.weather.wind / 40, 0, 1.2);
    // nouvelles gouttes (impacts)
    const rate = (6 + this.lv.rain * 40) * this.budget * dt * clamp((this.W * this.H) / (1440 * 900), 0.4, 1.4);
    for (let i = 0; i < rate || Math.random() < rate - i; i++) { if (this.drops.length < this.maxDrops()) this.drops.push(this.newDrop(Math.random() * this.W, Math.random() * this.H * 0.95)); else break; }
    const born: Drop[] = [];
    for (const d of this.drops) {
      d.life += dt;
      if (!d.slide && d.r > 6.2 && Math.random() < dt * 0.6) d.slide = true;
      if (d.slide) {
        d.vy = Math.min(260, d.vy + 90 * dt * (d.r / 8)); d.vx = windX * 40;
        const dx = (d.vx + Math.sin(d.life * 7 + d.x) * 18) * dt, dy = d.vy * dt;
        d.x += dx; d.y += dy;
        if (Math.random() < dt * 9) { born.push({ x: d.x - dx, y: d.y - dy - d.r * 0.6, r: 0.9 + Math.random() * 1.4, vy: 0, vx: 0, slide: false, life: 0 }); d.r = Math.max(4, d.r - 0.12); }
        if (this.lv.mist + this.lv.frost > 0.05) { const w = this.wctx, f = this.fs; w.fillStyle = "#000"; w.beginPath(); w.arc(d.x * f, d.y * f, d.r * 1.3 * f, 0, Math.PI * 2); w.fill(); this.wiped = true; this.lastWipe = performance.now(); }
      }
    }
    // fusion : une goutte qui glisse absorbe celles qu'elle touche
    for (const a of this.drops) if (a.slide) for (const b of this.drops) {
      if (a === b || b.r <= 0 || b.slide) continue;
      const dx = a.x - b.x, dy = a.y - b.y; if (dx * dx + dy * dy < (a.r + b.r) * (a.r + b.r)) { a.r = Math.min(11, Math.sqrt(a.r * a.r + b.r * b.r)); b.r = 0; }
    }
    // goutte statique qui grossit sous la pluie
    if (Math.random() < dt * this.lv.rain * 3) { const d = this.drops[Math.floor(Math.random() * this.drops.length)]; if (d && !d.slide) d.r = Math.min(9, d.r + 1.5); }
    this.drops = this.drops.filter((d) => d.r > 0 && d.y < this.H + 20 && d.x > -20 && d.x < this.W + 20).concat(born).slice(-Math.round(this.maxDrops() * 1.6));
  }

  private paint(dt: number) {
    const s = this.state; if (!s) return;
    const x = this.ctx; x.clearRect(0, 0, this.W, this.H);
    // Buée + givre, moins les traces essuyées (qui se recouvrent en ~20 s)
    if (this.lv.mist + this.lv.frost > 0.02) {
      const f = this.fctx, W = this.fog.width, H = this.fog.height;
      f.globalCompositeOperation = "source-over"; f.clearRect(0, 0, W, H);
      if (this.lv.mist > 0) {
        const m = this.lv.mist, tone = this.mode === "light" ? "240,244,250" : "178,190,214";
        const g = f.createRadialGradient(W / 2, H * 0.42, Math.min(W, H) * 0.15, W / 2, H * 0.5, Math.max(W, H) * 0.75);
        g.addColorStop(0, `rgba(${tone},${(0.2 * m).toFixed(3)})`); g.addColorStop(1, `rgba(${tone},${(0.62 * m).toFixed(3)})`);
        f.fillStyle = g; f.fillRect(0, 0, W, H);
        const b = f.createLinearGradient(0, H * 0.55, 0, H); b.addColorStop(0, `rgba(${tone},0)`); b.addColorStop(1, `rgba(${tone},${(0.22 * m).toFixed(3)})`);
        f.fillStyle = b; f.fillRect(0, H * 0.55, W, H * 0.45);
      }
      if (this.frostTex && this.lv.frost > 0) { f.globalAlpha = this.lv.frost; f.drawImage(this.frostTex, 0, 0, W, H); f.globalAlpha = 1; }
      if (this.wiped) {
        f.globalCompositeOperation = "destination-out"; f.filter = "blur(3px)"; f.drawImage(this.wipe, 0, 0); f.filter = "none"; f.globalCompositeOperation = "source-over";
        // la condensation revient doucement
        const w = this.wctx, a = 1 - Math.pow(0.86, dt); w.globalCompositeOperation = "destination-out"; w.fillStyle = `rgba(0,0,0,${a.toFixed(4)})`; w.fillRect(0, 0, W, H); w.globalCompositeOperation = "source-over";
      }
      x.drawImage(this.fog, 0, 0, this.W, this.H);
      const now = performance.now();
      if (this.noBlur) { if (this.maskOn) { this.blur.hidden = true; this.maskOn = false; } }
      else if (!this.maskOn || now - this.lastMask > (this.wiped ? 110 : 900)) {
        const mc = this.mctx; this.mask.width = this.fog.width; this.mask.height = this.fog.height;
        mc.drawImage(this.fog, 0, 0); mc.drawImage(this.fog, 0, 0); mc.drawImage(this.fog, 0, 0);
        const url = `url(${this.mask.toDataURL("image/png")})`, st = this.blur.style;
        st.setProperty("-webkit-mask-image", url); st.setProperty("mask-image", url);
        st.setProperty("--zn-blur", (1.5 + 3 * Math.max(this.lv.mist, this.lv.frost * 0.8)).toFixed(1) + "px");
        this.blur.hidden = false; this.maskOn = true; this.lastMask = now;
      }
    } else if (this.maskOn) { this.blur.hidden = true; this.maskOn = false; }
    // Gouttes
    if (this.drops.length) {
      const sp = this.dropSprite(), k = sp.width / 2 / 32, lit = performance.now() < this.flashUntil;
      x.globalAlpha = lit ? 1 : 0.92;
      for (const d of this.drops) {
        const r = d.r, h = d.slide ? r * 1.18 : r;
        x.drawImage(sp, d.x - r * k, d.y - h * k, r * 2 * k, h * 2 * k);
      }
      if (lit) { x.globalCompositeOperation = "lighter"; x.globalAlpha = 0.35; for (const d of this.drops) { x.fillStyle = "#DDE6FF"; x.beginPath(); x.arc(d.x, d.y, d.r * 0.8, 0, Math.PI * 2); x.fill(); } x.globalCompositeOperation = "source-over"; }
      x.globalAlpha = 1;
    }
  }
}
