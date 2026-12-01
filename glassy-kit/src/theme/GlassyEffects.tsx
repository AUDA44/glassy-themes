import { useGlassyEffects } from "./effects";

/** Active les effets interactifs (onde, reflet, inclinaison, profondeur) et l'économie automatique.
 *  À placer une fois, sous <ThemeProvider>. onEco est appelé si les effets lourds sont coupés. */
export function GlassyEffects({ onEco }: { onEco?: (fps: number) => void }) {
  useGlassyEffects(onEco);
  return null;
}
