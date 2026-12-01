import { isValidElement, useCallback, useEffect, useMemo, useRef, useState, type FocusEvent, type PointerEvent, type ReactNode } from "react";
import { useTheme } from "./theme-context";
import { GlassyIcon } from "./icons";
import { GlassyTabBar } from "./GlassyTabBar";
import type { GlassyNavItem, GlassyNavSection, GlassyNavUser } from "./nav-types";

interface GlassySidebarProps {
  sections: GlassyNavSection[];
  activeKey?: string;
  onNavigate?: (key: string) => void;
  brand?: { name: string; subtitle?: string; logo?: ReactNode };
  user?: GlassyNavUser;
  /** Clés des 4 onglets de la barre mobile (sinon : les 4 premiers éléments) */
  mobileTabs?: string[];
  /** Interrupteur « Mode nuit » en bas du menu */
  showNightMode?: boolean;
  /** Recherche de pages (⌘K / Ctrl+K) */
  showSearch?: boolean;
  defaultCollapsed?: boolean;
  /** Clé de mémorisation de l'état replié */
  storageKey?: string;
  className?: string;
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
function useMedia(q: string) {
  const [m, setM] = useState(() => typeof window !== "undefined" && !!window.matchMedia?.(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q), on = () => setM(mq.matches);
    on(); mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [q]);
  return m;
}
function Icon({ icon }: { icon?: string | ReactNode }) {
  if (isValidElement(icon)) return <>{icon}</>;
  return <GlassyIcon name={typeof icon === "string" ? icon : "grid"} />;
}

/** Menu latéral Glassy : repliable en rail d'icônes, recherche ⌘K, sections, badges, arborescence, mode nuit, profil.
 *  Sous 720 px : barre d'onglets en bas + menu complet dans un panneau qui monte du bas. */
export function GlassySidebar({
  sections, activeKey, onNavigate, brand = { name: "Glassy" }, user, mobileTabs, showNightMode = true, showSearch = true,
  defaultCollapsed = false, storageKey = "glassy-sidebar", className = "",
}: GlassySidebarProps) {
  const { resolvedMode, setMode } = useTheme();
  const isMobile = useMedia("(max-width: 720px)");
  const [collapsed, setCollapsedState] = useState<boolean>(() => {
    try { const v = localStorage.getItem(storageKey); return v ? v === "collapsed" : defaultCollapsed; } catch { return defaultCollapsed; }
  });
  const [query, setQuery] = useState("");
  const [closedTrees, setClosedTrees] = useState<Set<string>>(new Set());
  const [hl, setHl] = useState<{ top: number; height: number } | null>(null);
  const [tip, setTip] = useState<{ text: string; badge?: number; x: number; y: number } | null>(null);
  const [sheet, setSheet] = useState(false);
  const listRef = useRef<HTMLDivElement>(null), searchRef = useRef<HTMLInputElement>(null), moreRef = useRef<HTMLElement | null>(null);
  const isCollapsed = collapsed && !isMobile;

  const setCollapsed = useCallback((v: boolean) => {
    setCollapsedState(v); setHl(null); setTip(null);
    try { localStorage.setItem(storageKey, v ? "collapsed" : "open"); } catch { /* ignoré */ }
  }, [storageKey]);

  // Raccourcis : ⌘K / Ctrl+K pour chercher, [ pour replier
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName) || (e.target as HTMLElement).isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && showSearch) {
        e.preventDefault();
        if (isMobile) setSheet(true); else if (collapsed) setCollapsed(false);
        window.setTimeout(() => searchRef.current?.focus(), 80);
      } else if (e.key === "[" && !typing && !e.metaKey && !e.ctrlKey && !isMobile) {
        e.preventDefault(); setCollapsed(!collapsed);
      } else if (e.key === "Escape" && sheet) setSheet(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [collapsed, isMobile, sheet, showSearch, setCollapsed]);
  useEffect(() => { if (!isMobile) setSheet(false); }, [isMobile]);
  // Panneau mobile : focus sur la page active à l'ouverture
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!sheet) return;
    const t = window.setTimeout(() => navRef.current?.querySelector<HTMLElement>('[aria-current="page"], .gsb-item')?.focus({ preventScroll: true }), 60);
    return () => window.clearTimeout(t);
  }, [sheet]);
  // Glisser vers le bas pour fermer le panneau
  const touchY = useRef<number | null>(null);

  const q = norm(query.trim());
  const filtered = useMemo(() => sections.map((s) => ({
    ...s,
    items: s.items.filter((it) => !q || norm(it.label).includes(q) || (it.children ?? []).some((c) => norm(c.label).includes(q))),
  })).filter((s) => s.items.length), [sections, q]);
  const allItems = useMemo(() => sections.flatMap((s) => s.items), [sections]);

  const go = (key: string) => {
    onNavigate?.(key);
    if (isMobile) { setSheet(false); moreRef.current?.focus(); }
  };
  const showTip = (el: HTMLElement, text: string, badge?: number) => {
    if (!isCollapsed) return;
    const r = el.getBoundingClientRect();
    setTip({ text, badge, x: r.right + 14, y: r.top + r.height / 2 });
  };
  const moveHl = (el: HTMLElement) => setHl({ top: el.offsetTop, height: el.offsetHeight });

  const itemProps = (it: GlassyNavItem) => ({
    onPointerEnter: (e: PointerEvent<HTMLElement>) => { moveHl(e.currentTarget); showTip(e.currentTarget, it.label, it.badge); },
    onFocus: (e: FocusEvent<HTMLElement>) => { moveHl(e.currentTarget); showTip(e.currentTarget, it.label, it.badge); },
    onBlur: () => setTip(null),
  });

  const tabs = (mobileTabs?.length ? mobileTabs.map((k) => allItems.find((i) => i.key === k)).filter(Boolean) as GlassyNavItem[] : allItems.filter((i) => !i.children)).slice(0, 4);

  return (
    <>
      <nav ref={navRef} className={`gsb glass ${isCollapsed ? "is-collapsed" : ""} ${isMobile ? "is-sheet" : ""} ${sheet ? "is-open" : ""} ${className}`}
        aria-label="Navigation principale" role={isMobile && sheet ? "dialog" : undefined} aria-modal={isMobile && sheet ? true : undefined}
        onPointerLeave={() => { setHl(null); setTip(null); }}
        onTouchStart={(e) => { touchY.current = isMobile && e.currentTarget.scrollTop <= 0 ? e.touches[0].clientY : null; }}
        onTouchMove={(e) => { if (touchY.current !== null && e.touches[0].clientY - touchY.current > 90) { touchY.current = null; setSheet(false); } }}>
        <span className="gsb-glow" aria-hidden="true" />
        {isMobile && <span className="gsb-grab" aria-hidden="true" />}
        {!isMobile && (
          <button type="button" className="gsb-toggle" aria-expanded={!isCollapsed} aria-label={isCollapsed ? "Déplier le menu" : "Replier le menu"}
            title={`${isCollapsed ? "Déplier" : "Replier"} le menu ([)`} onClick={() => setCollapsed(!collapsed)}>
            <GlassyIcon name="chevronLeft" />
          </button>
        )}
        <div className="gsb-brand">
          <span className="gsb-logo" aria-hidden="true">{brand.logo ?? brand.name.slice(0, 1)}</span>
          <span className="gsb-brand-text"><strong>{brand.name}</strong>{brand.subtitle && <span>{brand.subtitle}</span>}</span>
        </div>
        {showSearch && (
          <div className="gsb-search" role="search">
            <button type="button" className="gsb-search-ico" aria-label="Rechercher une page" tabIndex={isCollapsed ? 0 : -1}
              onClick={() => { setCollapsed(false); window.setTimeout(() => searchRef.current?.focus(), 80); }}
              onPointerEnter={(e) => showTip(e.currentTarget, "Rechercher (⌘K)")} onFocus={(e) => showTip(e.currentTarget, "Rechercher (⌘K)")} onBlur={() => setTip(null)}>
              <GlassyIcon name="search" />
            </button>
            <input ref={searchRef} type="search" value={query} placeholder="Rechercher une page" aria-label="Rechercher une page" autoComplete="off"
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") { setQuery(""); e.currentTarget.blur(); }
                if (e.key === "Enter") { const f = filtered[0]?.items[0]; if (f) go(f.key); }
              }} />
            <kbd aria-hidden="true">⌘K</kbd>
          </div>
        )}
        <div className="gsb-list" ref={listRef}>
          <span className="gsb-hl" aria-hidden="true" style={hl ? { transform: `translateY(${hl.top}px)`, height: hl.height, opacity: 1 } : undefined} />
          {filtered.length === 0 && <p className="gsb-empty">Aucune page ne correspond.</p>}
          {filtered.map((s, si) => (
            <div key={s.title ?? si} className="gsb-section">
              {s.title && !q && <span className="gsb-sec">{s.title}</span>}
              {s.items.map((it) => {
                const tree = !!it.children?.length, open = tree && (!closedTrees.has(it.key) || !!q);
                const n = it.badge ?? 0;
                return (
                  <div key={it.key}>
                    <button type="button" className="gsb-item" {...itemProps(it)}
                      aria-current={!tree && activeKey === it.key ? "page" : undefined}
                      aria-expanded={tree ? open : undefined}
                      aria-label={it.label + (n ? `, ${n} nouveau${n > 1 ? "x" : ""}` : "")}
                      onClick={() => {
                        if (!tree) return go(it.key);
                        if (isCollapsed) { setCollapsed(false); return; }
                        setClosedTrees((prev) => { const next = new Set(prev); if (next.has(it.key)) next.delete(it.key); else next.add(it.key); return next; });
                      }}>
                      <Icon icon={it.icon} />
                      <span className="gsb-label" aria-hidden="true">{it.label}</span>
                      {n > 0 && <span className={`gsb-badge${it.badgeAccent ? " accent" : ""}`} aria-hidden="true">{n > 99 ? "99+" : n}</span>}
                      {it.dot && <span className="gsb-dot" aria-hidden="true" />}
                      {tree && <span className="gsb-caret" aria-hidden="true"><GlassyIcon name="chevronDown" /></span>}
                    </button>
                    {tree && (
                      <div className={`gsb-tree${open ? "" : " is-closed"}`}>
                        <div>
                          {it.children!.filter((c) => !q || norm(c.label).includes(q) || norm(it.label).includes(q)).map((c) => (
                            <button type="button" key={c.key} className="gsb-sub" aria-current={activeKey === c.key ? "page" : undefined} tabIndex={open ? 0 : -1} onClick={() => go(c.key)}>
                              <i style={{ background: c.color ?? "var(--g-c1)" }} aria-hidden="true" /><span>{c.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        {(showNightMode || user) && (
          <div className="gsb-foot">
            {showNightMode && (
              <button type="button" className="gsb-night" role="switch" aria-checked={resolvedMode === "dark"}
                onClick={() => setMode(resolvedMode === "dark" ? "light" : "dark")}
                onPointerEnter={(e) => showTip(e.currentTarget, "Mode nuit")} onFocus={(e) => showTip(e.currentTarget, "Mode nuit")} onBlur={() => setTip(null)}>
                <GlassyIcon name={resolvedMode === "dark" ? "sun" : "moon"} />
                <span className="gsb-label">Mode nuit</span>
                <span className="gsb-switch" aria-hidden="true"><span /></span>
              </button>
            )}
            {user && (
              <button type="button" className="gsb-user" onClick={user.onClick} aria-label={user.name + (user.email ? `, ${user.email}` : "")}
                onPointerEnter={(e) => showTip(e.currentTarget, user.name)} onFocus={(e) => showTip(e.currentTarget, user.name)} onBlur={() => setTip(null)}>
                <span className="gsb-avatar" aria-hidden="true">
                  {user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : (user.initials ?? user.name.split(" ").map((w) => w[0]).join("").slice(0, 2))}
                  {user.online !== false && <i />}
                </span>
                <span className="gsb-who" aria-hidden="true"><strong>{user.name}</strong>{user.email && <span>{user.email}</span>}</span>
                <span className="gsb-caret" aria-hidden="true"><GlassyIcon name="upDown" /></span>
              </button>
            )}
          </div>
        )}
      </nav>
      {tip && (
        <div className="gsb-tip" style={{ left: tip.x, top: tip.y }} aria-hidden="true">
          {tip.text}{tip.badge ? <b>{tip.badge}</b> : null}
        </div>
      )}
      {isMobile && (
        <>
          <div className={`gsb-scrim${sheet ? " is-open" : ""}`} aria-hidden="true" onClick={() => setSheet(false)} />
          <div ref={(el) => { moreRef.current = el?.querySelector<HTMLElement>(".gtb-item[aria-expanded]") ?? null; }}>
            <GlassyTabBar items={tabs} activeKey={activeKey} onNavigate={go} onMore={() => setSheet(!sheet)} moreOpen={sheet} />
          </div>
        </>
      )}
    </>
  );
}
