import { useMemo, useState } from "react";
import { cinemaSwitch } from "./cinema";
import { useTheme } from "./theme-context";
import type { GlassyMode } from "./types";

const MODE_LABELS: Record<GlassyMode, string> = { system: "Système", light: "Clair", dark: "Sombre" };

/** Sélecteur prêt à l'emploi : recherche, thèmes par catégorie, mode. Styles Tailwind + utilitaires Glassy. */
export function ThemeSwitcher({ className = "" }: { className?: string }) {
  const { theme, mode, themes, setTheme, setMode } = useTheme();
  const [query, setQuery] = useState("");
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<string, typeof themes>();
    themes
      .filter((t) => !q || `${t.name} ${t.category} ${t.description}`.toLowerCase().includes(q))
      .forEach((t) => map.set(t.category, [...(map.get(t.category) ?? []), t]));
    return [...map.entries()];
  }, [themes, query]);

  return (
    <section className={`glass glass-panel flex flex-col gap-4 p-4 ${className}`} aria-label="Apparence">
      <div className="flex gap-1 rounded-ctl p-1 glass-chip" role="group" aria-label="Mode d'affichage">
        {(Object.keys(MODE_LABELS) as GlassyMode[]).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}
            className="min-h-10 flex-1 rounded-ctl px-3 text-sm font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground">
            {MODE_LABELS[m]}
          </button>
        ))}
      </div>
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher un thème"
        aria-label="Rechercher un thème" className="min-h-10 rounded-ctl border border-input bg-transparent px-3 text-sm" />
      {groups.length === 0 && <p className="text-sm text-muted-foreground">Aucun thème ne correspond.</p>}
      {groups.map(([category, list]) => (
        <div key={category} className="flex flex-col gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{category}</h3>
          <div className="grid grid-cols-2 gap-2">
            {list.map((t) => (
              <button key={t.id} type="button" aria-pressed={theme === t.id} onClick={(e) => cinemaSwitch(() => setTheme(t.id), e.clientX || undefined, e.clientY || undefined)}
                className="flex min-h-11 items-center gap-2 rounded-ctl border border-transparent p-2 text-left text-sm hover:bg-secondary aria-pressed:border-primary">
                <span className="flex shrink-0" aria-hidden="true">
                  {t.swatches.map((c, i) => (
                    <i key={i} className="-ml-1 block h-4 w-4 rounded-full border border-background first:ml-0" style={{ background: c }} />
                  ))}
                </span>
                <span className="truncate font-medium">{t.name}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
