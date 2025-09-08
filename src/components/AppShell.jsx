// src/components/AppShell.jsx
import React, { useEffect, useMemo, useState } from "react";
import BottomNav from "./BottomNav.jsx";
import EventChip from "./EventChip.jsx";

const THEME_KEY = "bb.themePreview"; // 'gutters' | 'inner'

export default function AppShell({
  children,
  title = "Booth Babe",
  activeTab = "sales",     // ✅ added
  onTabChange,             // ✅ added
}) {
  // Persist theme preview choice
  const [theme, setTheme] = useState(
    () => localStorage.getItem(THEME_KEY) || "gutters"
  );
  useEffect(() => {
    try { localStorage.setItem(THEME_KEY, theme); } catch {}
  }, [theme]);

  // Apply inner halo frame class when previewing that mode
  const frameClass = useMemo(
    () => `bb-frame${theme === "inner" ? " bb-frame-inner-halo" : ""}`,
    [theme]
  );

  const toggleThemePreview = () =>
    setTheme((t) => (t === "gutters" ? "inner" : "gutters"));

  return (
    <>
      {/* Wallpaper layer (defined in globals.css) */}
      <div className="bb-wallpaper" />

      {/* Centered app frame */}
      <div className={frameClass}>
        {/* Header */}
        <header className="bb-header">
          <div className="bb-titlebar">
            <div className="title">{title}</div>

            <div className="bb-actions" style={{ display: "flex", gap: ".5rem", alignItems: "center" }}>
              {/* Theme Preview Toggle */}
              <button
                type="button"
                className="bb-chip"
                data-variant="inactive"
                aria-pressed={theme === "inner"}
                onClick={toggleThemePreview}
                title="Toggle wallpaper mode"
              >
                {theme === "gutters" ? "Preview: Inner Halo" : "Preview: Gutters"}
              </button>

              {/* Event Start/End chip */}
              <EventChip />
            </div>
          </div>
        </header>

        {/* Page body */}
        <main className="bb-card">
          <section className="bb-pane">{children}</section>
        </main>

        {/* Bottom navigation */}
        <nav className="bb-nav">
          {/* ✅ wire nav to router without changing visuals */}
          <BottomNav active={activeTab} onSelect={onTabChange} />
        </nav>
      </div>
    </>
  );
}
