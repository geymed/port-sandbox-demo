"use client";

import { useSyncExternalStore } from "react";
import {
  getServerThemeSnapshot,
  getThemeSnapshot,
  otherTheme,
  saveTheme,
  subscribeTheme,
} from "@/lib/theme";
import styles from "./TodoApp.module.css";

export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot);
  return (
    <button
      type="button"
      className={styles.secondary}
      aria-pressed={theme === "dark"}
      onClick={() => saveTheme(otherTheme(theme))}
    >
      <span aria-hidden="true">{theme === "dark" ? "\u263E" : "\u2600"} </span>
      Dark mode
    </button>
  );
}
