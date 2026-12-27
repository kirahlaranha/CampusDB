"use client";

import { useEffect, useSyncExternalStore } from "react";

function isDark() {
  return document.documentElement.dataset.theme === "dark";
}

function subscribe(update: () => void) {
  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

export default function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === "campusdb-theme" || event.key === null) {
        document.documentElement.dataset.theme = event.newValue === "dark" ? "dark" : "light";
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function toggle() {
    const theme = isDark() ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("campusdb-theme", theme); } catch { /* This tab still works. */ }
  }

  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  return (
    <button className="theme-toggle" aria-label={label} title={label} onClick={toggle}>
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <g className="sun">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5" />
        </g>
        <path className="moon" d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z" />
      </svg>
    </button>
  );
}
