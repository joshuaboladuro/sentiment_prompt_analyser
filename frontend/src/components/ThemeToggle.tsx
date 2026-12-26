"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { ICON_BUTTON } from "./buttonStyle";
import { THEME_STORAGE_KEY } from "./theme";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
    } catch {
      // Private browsing can block storage. The theme still changes for this visit.
    }
    setDark(next);
  };

  const Icon = dark ? Sun : Moon;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className={ICON_BUTTON}
    >
      <Icon size={18} aria-hidden />
    </button>
  );
}
