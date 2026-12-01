import { useEffect, useRef } from "react";
import { useTheme } from "./theme-context";

/** Vrai si l'utilisateur a demandé moins d'animations (réglage de l'appareil ou data-motion="off"). */
export function prefersReducedMotion(): boolean {
  const m = document.documentElement.dataset.motion;
  return m === "off" || (m !== "on" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}
const finePointer = () => !!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;
function ensurePositioned(el: HTMLElement) {
  if (getComputedStyle(el).position === "static") el.style.position = "relative";
}

/** Onde au clic sur les boutons, liens-boutons et éléments [data-ripple]. */
export function useRipple(enabled = true, selector = "button, [role='button'], .glass-chip, [data-ripple]") {
  useEffect(() => {
    if (!enabled) return;
    const onDown = (e: PointerEvent) => {
      if (e.button > 0 || prefersReducedMotion()) return;
      const t = (e.target as Element | null)?.closest<HTMLElement>(selector);
      if (!t || (t as HTMLButtonElement).disabled || t.closest("[data-no-ripple]")) return;
      ensurePositioned(t);
      const r = t.getBoundingClientRect();
      const d = Math.hypot(Math.max(e.clientX - r.left, r.right - e.clientX), Math.max(e.clientY - r.top, r.bottom - e.clientY)) * 2;
      let w = t.querySelector<HTMLSpanElement>(":scope > .g-rpl");
      if (!w) { w = document.createElement("span"); w.className = "g-rpl"; w.setAttribute("aria-hidden", "true"); t.appendChild(w); }
      const i = document.createElement("i");
      i.style.cssText = `--x:${e.clientX - r.left}px;--y:${e.clientY - r.top}px;--d:${d}px`;
      w.appendChild(i);
      window.setTimeout(() => i.remove(), 600);
    };
    document.addEventListener("pointerdown", onDown, { passive: true });
    return () => document.removeEventListener("pointerdown", onDown);
  }, [enabled, selector]);
}

/** Reflet lumineux qui suit le pointeur sur les cartes .glass (souris uniquement). */
export function useSpotlight(enabled = true, selector = ".glass") {
  useEffect(() => {
    if (!enabled || !finePointer()) return;
    let lit: HTMLElement | null = null, pending: PointerEvent | null = null, queued = false;
    const clear = () => { lit?.classList.remove("g-lit"); lit = null; };
    const onMove = (e: PointerEvent) => {
      pending = e;
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        const ev = pending; pending = null;
        if (!ev || prefersReducedMotion()) return clear();
        const card = (ev.target as Element | null)?.closest<HTMLElement>(selector) ?? null;
        if (lit && lit !== card) clear();
        if (!card) return;
        ensurePositioned(card);
        card.style.isolation = "isolate";
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${ev.clientX - r.left}px`);
        card.style.setProperty("--my", `${ev.clientY - r.top}px`);
        card.classList.add("g-lit"); lit = card;
      });
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", clear);
    return () => { document.removeEventListener("pointermove", onMove); document.removeEventListener("pointerleave", clear); clear(); };
  }, [enabled, selector]);
}

/** Inclinaison 3D au survol des éléments [data-tilt] (5° max, data-tilt="2" pour 2°). */
export function useTilt(enabled = true) {
  useEffect(() => {
    if (!enabled || !finePointer()) return;
    let cur: HTMLElement | null = null;
    const reset = () => { if (cur) { cur.classList.remove("g-tilting"); cur.style.removeProperty("--rx"); cur.style.removeProperty("--ry"); cur = null; } };
    const onMove = (e: PointerEvent) => {
      if (prefersReducedMotion()) return reset();
      const c = (e.target as Element | null)?.closest<HTMLElement>("[data-tilt]") ?? null;
      if (cur && cur !== c) reset();
      if (!c) return;
      const r = c.getBoundingClientRect(), max = Number(c.dataset.tilt) || 5;
      const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      c.style.setProperty("--ry", `${(nx * max * 2).toFixed(2)}deg`);
      c.style.setProperty("--rx", `${(-ny * max * 2).toFixed(2)}deg`);
      c.classList.add("g-tilting"); cur = c;
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", reset);
    return () => { document.removeEventListener("pointermove", onMove); document.removeEventListener("pointerleave", reset); reset(); };
  }, [enabled]);
}

/** Profondeur : les halos suivent légèrement la souris, ou l'inclinaison du téléphone. */
export function useDepth(enabled = true) {
  useEffect(() => {
    const root = document.documentElement;
    if (!enabled) { root.style.removeProperty("--g-px"); root.style.removeProperty("--g-py"); return; }
    const tgt = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
    let raf = 0;
    const loop = () => {
      cur.x += (tgt.x - cur.x) * 0.08; cur.y += (tgt.y - cur.y) * 0.08;
      root.style.setProperty("--g-px", cur.x.toFixed(3)); root.style.setProperty("--g-py", cur.y.toFixed(3));
      raf = Math.abs(tgt.x - cur.x) + Math.abs(tgt.y - cur.y) > 0.002 ? requestAnimationFrame(loop) : 0;
    };
    const aim = (x: number, y: number) => {
      if (prefersReducedMotion()) return;
      tgt.x = Math.max(-1, Math.min(1, x)); tgt.y = Math.max(-1, Math.min(1, y));
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const onMove = (e: PointerEvent) => { if (e.pointerType === "mouse") aim(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); };
    const onTilt = (e: DeviceOrientationEvent) => { if (e.gamma !== null && e.beta !== null) aim(e.gamma / 30, (e.beta - 40) / 30); };
    document.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("deviceorientation", onTilt);
    return () => { document.removeEventListener("pointermove", onMove); window.removeEventListener("deviceorientation", onTilt); cancelAnimationFrame(raf); };
  }, [enabled]);
}

/** Économie automatique : sous 40 images/s pendant 2 s, appelle onLow (une fois). */
export function useEco(enabled: boolean, heavy: boolean, onLow: (fps: number) => void) {
  const cb = useRef(onLow);
  cb.current = onLow;
  useEffect(() => {
    if (!enabled || !heavy || prefersReducedMotion()) return;
    let raf = 0, last = performance.now(), sec = last, low = 0, frames: number[] = [];
    const start = window.setTimeout(() => {
      const f = (t: number) => {
        const dt = t - last; last = t;
        if (!document.hidden && dt < 1000) frames.push(dt);
        if (t - sec >= 1000) {
          sec = t;
          if (frames.length > 3) {
            const fps = 1000 / (frames.reduce((a, b) => a + b, 0) / frames.length);
            low = fps < 40 ? low + 1 : 0;
            if (low >= 2) { cb.current(Math.round(fps)); return; }
          }
          frames = [];
        }
        raf = requestAnimationFrame(f);
      };
      raf = requestAnimationFrame(f);
    }, 2500);
    return () => { window.clearTimeout(start); cancelAnimationFrame(raf); };
  }, [enabled, heavy]);
}

/** Active les effets choisis dans la configuration (à placer une fois, sous <ThemeProvider>). */
export function useGlassyEffects(onEco?: (fps: number) => void) {
  const { effects, render, eco, setEffects, setRender } = useTheme();
  useRipple(effects.ripple);
  useSpotlight(effects.spotlight);
  useTilt(effects.tilt);
  useDepth(effects.depth);
  const heavy = effects.drift || effects.aurora || effects.grain || effects.depth || render === "liquid" || render === "holo";
  useEco(eco, heavy, (fps) => {
    setEffects({ drift: false, aurora: false, grain: false, depth: false });
    if (render === "liquid" || render === "holo") setRender("classic");
    onEco?.(fps);
  });
}
