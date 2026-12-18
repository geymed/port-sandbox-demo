const KEY = "todo-app:todos";
const listeners = new Set<() => void>();

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Raw JSON string from localStorage (a stable value for useSyncExternalStore). */
export function getSnapshot(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function getServerSnapshot(): string | null {
  return null;
}

export function save(json: string): void {
  try {
    window.localStorage.setItem(KEY, json);
  } catch {
    // Storage may be full or blocked; the app keeps working for this session only.
  }
  listeners.forEach((l) => l());
}
