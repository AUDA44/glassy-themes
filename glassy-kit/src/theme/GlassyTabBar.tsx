import { isValidElement } from "react";
import { GlassyIcon } from "./icons";
import type { GlassyNavItem } from "./nav-types";

interface GlassyTabBarProps {
  /** 4 onglets maximum (les plus utilisés) */
  items: GlassyNavItem[];
  activeKey?: string;
  onNavigate?: (key: string) => void;
  /** Bouton « Plus » : ouvre le menu complet */
  onMore?: () => void;
  moreOpen?: boolean;
  moreLabel?: string;
}

/** Barre d'onglets mobile (affichée sous 720 px). Gère la zone de geste de l'iPhone. */
export function GlassyTabBar({ items, activeKey, onNavigate, onMore, moreOpen = false, moreLabel = "Plus" }: GlassyTabBarProps) {
  return (
    <nav className="gtb" aria-label="Navigation mobile">
      {items.slice(0, 4).map((it) => {
        const n = it.badge ?? 0;
        return (
          <button key={it.key} type="button" className="gtb-item" aria-current={activeKey === it.key ? "page" : undefined}
            aria-label={it.label + (n ? `, ${n} nouveau${n > 1 ? "x" : ""}` : "")} onClick={() => onNavigate?.(it.key)}>
            {isValidElement(it.icon) ? it.icon : <GlassyIcon name={typeof it.icon === "string" ? it.icon : "grid"} />}
            <span aria-hidden="true">{it.label}</span>
            {n > 0 && <b className={`gtb-badge${it.badgeAccent ? " accent" : ""}`} aria-hidden="true">{n > 99 ? "99+" : n}</b>}
            {it.dot && <i className="gtb-dot" aria-hidden="true" />}
          </button>
        );
      })}
      {onMore && (
        <button type="button" className="gtb-item" aria-expanded={moreOpen} onClick={onMore}>
          <GlassyIcon name="more" />
          <span>{moreLabel}</span>
        </button>
      )}
    </nav>
  );
}
