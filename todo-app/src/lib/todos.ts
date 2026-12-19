export type Todo = {
  id: string;
  text: string;
  done: boolean;
  createdAt: number;
};

export type Filter = "all" | "active" | "done";

export const FILTERS: readonly Filter[] = ["all", "active", "done"];

export function createTodo(text: string, id: string, now: number = Date.now()): Todo {
  return { id, text: text.trim(), done: false, createdAt: now };
}

/** Appends a new todo. Blank text is ignored and the same list is returned. */
export function addTodo(todos: Todo[], text: string, id: string, now?: number): Todo[] {
  if (text.trim() === "") return todos;
  return [...todos, createTodo(text, id, now)];
}

export function toggleTodo<T extends Todo>(todos: T[], id: string): T[] {
  return todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
}

/** Changes a todo's text. Blank text is ignored and the same list is returned. */
export function editTodo<T extends Todo>(todos: T[], id: string, text: string): T[] {
  const trimmed = text.trim();
  if (trimmed === "") return todos;
  return todos.map((t) => (t.id === id ? { ...t, text: trimmed } : t));
}

export function deleteTodo<T extends Todo>(todos: T[], id: string): T[] {
  return todos.filter((t) => t.id !== id);
}

export function clearDone<T extends Todo>(todos: T[]): T[] {
  return todos.filter((t) => !t.done);
}

export function filterTodos<T extends Todo>(todos: T[], filter: Filter): T[] {
  if (filter === "active") return todos.filter((t) => !t.done);
  if (filter === "done") return todos.filter((t) => t.done);
  return todos;
}

export function countActive<T extends Todo>(todos: T[]): number {
  return todos.filter((t) => !t.done).length;
}

/** True when the value has the fields of a v1 todo. */
export function isTodo(value: unknown): value is Todo {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.text === "string" &&
    typeof v.done === "boolean" &&
    typeof v.createdAt === "number"
  );
}

/** Parses the stored JSON. Anything invalid yields an empty list. */
export function parseTodos(raw: string | null): Todo[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter(isTodo) : [];
  } catch {
    return [];
  }
}

export function serializeTodos(todos: Todo[]): string {
  return JSON.stringify(todos);
}
