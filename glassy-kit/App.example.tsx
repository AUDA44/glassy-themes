// Exemple d’intégration (à adapter) : main.tsx ou App.tsx
import { ThemeProvider } from "@/theme/ThemeProvider";
import { GlassyBackground } from "@/theme/GlassyBackground";
import { GlassyEffects } from "@/theme/GlassyEffects";
import { GlassyDecor } from "@/theme/GlassyDecor";
import { GlassySky, GlassySkyPill } from "@/theme/GlassySky";
import { GlassySidebar } from "@/theme/GlassySidebar";
import type { GlassyNavSection } from "@/theme/nav-types";
import { useState } from "react";

const SECTIONS: GlassyNavSection[] = [
  { title: "Principal", items: [
    { key: "overview", label: "Vue d’ensemble", icon: "grid" },
    { key: "activity", label: "Activité", icon: "zap", badge: 12 },
    { key: "billing", label: "Facturation", icon: "wallet" },
    { key: "agenda", label: "Agenda", icon: "calendar", dot: true },
  ] },
  { title: "Espace de travail", items: [
    { key: "messages", label: "Messages", icon: "message", badge: 3, badgeAccent: true },
    { key: "projects", label: "Projets", icon: "layers", children: [
      { key: "p-site", label: "Refonte du site", color: "var(--g-c2)" },
      { key: "p-app", label: "Appli mobile", color: "var(--g-c1)" },
    ] },
    { key: "reports", label: "Rapports", icon: "chart" },
    { key: "settings", label: "Paramètres", icon: "gear" },
  ] },
];

export default function App() {
  const [page, setPage] = useState("overview");
  return (
    <ThemeProvider>
      <GlassyBackground />
      <GlassyEffects />
      <GlassyDecor />
      {/* Thème Zénith : ciel vivant + couleurs calculées (inactif sur les autres thèmes) */}
      <GlassySky />
      <div className="glassy-app" style={{ display: "flex", gap: 24, padding: 16, position: "relative", zIndex: 1 }}>
        <GlassySidebar sections={SECTIONS} activeKey={page} onNavigate={setPage}
          brand={{ name: "Mon appli", subtitle: "Espace client" }} user={{ name: "Léa Martin", email: "lea@exemple.fr" }}
          mobileTabs={["overview", "activity", "messages", "agenda"]} />
        <main style={{ flex: 1, minWidth: 0 }}>
          <header style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}><GlassySkyPill /></header>
          <div className="glass-group" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
            <article className="glass glass-aurora" data-tilt style={{ padding: 20 }}>Revenus</article>
            <article className="glass" data-tilt style={{ padding: 20 }}>Utilisateurs</article>
          </div>
        </main>
      </div>
    </ThemeProvider>
  );
}
