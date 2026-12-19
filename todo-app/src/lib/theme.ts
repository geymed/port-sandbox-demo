export type Theme = "light" | "dark";

export const THEME_KEY = "todo-app:theme";

export function parseTheme(raw: string | null): Theme | null {
  return raw === "light" || raw === "dark" ? raw : null;
}

/** The stored choice wins; without one the system preference decides. */
export function resolveTheme(stored: Theme | null, prefersDark: boolean): Theme {
  return stored ?? (prefersDark ? "dark" : "light");
}

export function otherTheme(theme: Theme): Theme {
  return theme === "dark" ? "light" : "dark";
}

const listeners = new Set<() => void>();

export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** The theme in effect, read from localStorage and the system preference. */
export function getThemeSnapshot(): Theme {
  let stored: Theme | null = null;
  try {
    stored = parseTheme(window.localStorage.getItem(THEME_KEY));
  } catch {
    // Storage may be blocked; fall back to the system preference.
  }
  const prefersDark =
    typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  return resolveTheme(stored, prefersDark);
}

export function getServerThemeSnapshot(): Theme {
  return "light";
}

export function saveTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // The choice then only lasts for this session.
  }
  document.documentElement.dataset.theme = theme;
  listeners.forEach((l) => l());
}
