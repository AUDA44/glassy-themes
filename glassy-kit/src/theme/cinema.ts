import { flushSync } from "react-dom";

/**
 * Transition « cinéma » entre deux thèmes : le nouveau thème s'étend en cercle depuis le clic (bord lumineux),
 * l'ancien recule et se floute, puis les cartes `.glass` arrivent en cascade 3D.
 * Désactivée avec prefers-reduced-motion ou <html data-g-cinema="off">. Sans View Transitions : onde + cascade seules.
 */
export function cinemaSwitch(apply: () => void, x?: number, y?: number) {
  const r = document.documentElement;
  if (r.getAttribute("data-g-cinema") === "off" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { apply(); return; }
  const px = x ?? window.innerWidth / 2, py = y ?? window.innerHeight / 2;
  r.style.setProperty("--vt-x", `${Math.round(px)}px`); r.style.setProperty("--vt-y", `${Math.round(py)}px`);
  const after = () => { wave(px, py); cascade(); };
  const d = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void>; skipTransition: () => void } };
  const rapid = Date.now() - lastGo < 1500; lastGo = Date.now();
  if (d.startViewTransition && !rapid) {
    r.classList.add("g-wow-vt");
    const t = d.startViewTransition(() => { flushSync(apply); after(); });
    // un clic ou une touche pendant le dévoilement le termine aussitôt : l'interface n'est jamais bloquée
    const skip = () => { try { t.skipTransition(); } catch { /* déjà fini */ } };
    window.addEventListener("pointerdown", skip, true); window.addEventListener("keydown", skip, true);
    const done = () => { r.classList.remove("g-wow-vt"); window.removeEventListener("pointerdown", skip, true); window.removeEventListener("keydown", skip, true); };
    t.finished.then(done, done);
  } else { apply(); after(); }
}

function wave(x: number, y: number) {
  const w = document.createElement("div");
  w.className = "g-wow-wave"; w.setAttribute("aria-hidden", "true");
  w.style.setProperty("--wx", `${Math.round(x)}px`); w.style.setProperty("--wy", `${Math.round(y)}px`);
  document.body.appendChild(w); window.setTimeout(() => w.remove(), 1200);
}
let timer = 0, lastGo = 0;
function cascade() {
  const r = document.documentElement, H = window.innerHeight; let i = 0;
  document.querySelectorAll<HTMLElement>(".glassy-app .glass").forEach((n) => {
    const b = n.getBoundingClientRect(); n.style.setProperty("--g-wow-i", String(b.bottom > 0 && b.top < H ? Math.min(i++, 12) : 0));
  });
  r.classList.remove("g-wow-cascade"); void r.offsetWidth; r.classList.add("g-wow-cascade");
  window.clearTimeout(timer); timer = window.setTimeout(() => r.classList.remove("g-wow-cascade"), 1700);
}
