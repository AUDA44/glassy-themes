import { useTheme } from "./theme-context";
import { GLASSY_DECOR_GEN, GLASSY_DECOR_LAYERS } from "./decors";

/** Décors animés des thèmes (neige, cœurs, pluie, VHS…). Purement décoratifs, ignorés par les lecteurs d'écran.
 *  À placer une fois, juste sous <ThemeProvider>. Respecte les animations réduites et se met en pause onglet caché. */
export function GlassyDecor() {
  const { current, decors } = useTheme();
  if (!decors) return null;
  return (
    <div className="glassy-decor" aria-hidden="true">
      {Object.entries(GLASSY_DECOR_LAYERS).map(([key, html]) => (
        <div key={key} className={`decor decor-${key}`} dangerouslySetInnerHTML={{ __html: html }} />
      ))}
      <div className="decor decor-gen" dangerouslySetInnerHTML={{ __html: GLASSY_DECOR_GEN[current.id] ?? "" }} />
    </div>
  );
}
