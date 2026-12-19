import type { Todo } from "./todos";

export type Priority = "low" | "medium" | "high";

export const PRIORITIES: readonly Priority[] = ["low", "medium", "high"];

export type Project = {
  id: string;
  name: string;
};

/** A todo in the v2 data: a v1 todo plus its project, due date and priority. */
export type Item = Todo & {
  projectId: string;
  /** `YYYY-MM-DD` or null. */
  dueDate: string | null;
  priority: Priority;
};

export type AppData = {
  version: 2;
  projects: Project[];
  /** The array order is the manual order. */
  todos: Item[];
};

export const DATA_VERSION = 2;
export const INBOX_ID = "inbox";
export const INBOX_NAME = "Inbox";
export const MAX_PROJECT_NAME = 40;

export function emptyData(): AppData {
  return {
    version: DATA_VERSION,
    projects: [{ id: INBOX_ID, name: INBOX_NAME }],
    todos: [],
  };
}

export type ItemOptions = {
  dueDate?: string | null;
  priority?: Priority;
};

/** Appends a new todo to a project. Blank text is ignored and the same list is returned. */
export function addItem(
  todos: Item[],
  text: string,
  id: string,
  projectId: string,
  options: ItemOptions = {},
  now: number = Date.now(),
): Item[] {
  if (text.trim() === "") return todos;
  const item: Item = {
    id,
    text: text.trim(),
    done: false,
    createdAt: now,
    projectId,
    dueDate: options.dueDate ?? null,
    priority: options.priority ?? "medium",
  };
  return [...todos, item];
}

export type ItemPatch = ItemOptions & { text?: string };

/** Changes a todo's text, due date or priority. Blank text is ignored (same list returned). */
export function updateItem(todos: Item[], id: string, patch: ItemPatch): Item[] {
  const next: Partial<Item> = {};
  if (patch.text !== undefined) {
    const text = patch.text.trim();
    if (text === "") return todos;
    next.text = text;
  }
  if (patch.dueDate !== undefined) next.dueDate = patch.dueDate;
  if (patch.priority !== undefined) next.priority = patch.priority;
  return todos.map((t) => (t.id === id ? { ...t, ...next } : t));
}

/** Moves a todo to another project. Unknown projects are ignored. */
export function moveToProject(data: AppData, id: string, projectId: string): AppData {
  if (!data.projects.some((p) => p.id === projectId)) return data;
  return {
    ...data,
    todos: data.todos.map((t) => (t.id === id ? { ...t, projectId } : t)),
  };
}

/** Returns an error message for a bad project name, or null when it is fine. */
export function validateProjectName(
  projects: Project[],
  name: string,
  exceptId?: string,
): string | null {
  const trimmed = name.trim();
  if (trimmed === "") return "Enter a project name.";
  if (trimmed.length > MAX_PROJECT_NAME) {
    return `Project names can have at most ${MAX_PROJECT_NAME} characters.`;
  }
  const taken = projects.some(
    (p) => p.id !== exceptId && p.name.toLowerCase() === trimmed.toLowerCase(),
  );
  return taken ? `A project named "${trimmed}" already exists.` : null;
}

/** Adds a project. An invalid name is ignored and the same list is returned. */
export function addProject(projects: Project[], name: string, id: string): Project[] {
  if (validateProjectName(projects, name) !== null) return projects;
  return [...projects, { id, name: name.trim() }];
}

/** Renames a project. An invalid name is ignored and the same list is returned. */
export function renameProject(projects: Project[], id: string, name: string): Project[] {
  if (validateProjectName(projects, name, id) !== null) return projects;
  return projects.map((p) => (p.id === id ? { ...p, name: name.trim() } : p));
}

/** Deletes a project and moves its todos to Inbox. Inbox itself cannot be deleted. */
export function deleteProject(data: AppData, id: string): AppData {
  if (id === INBOX_ID || !data.projects.some((p) => p.id === id)) return data;
  return {
    ...data,
    projects: data.projects.filter((p) => p.id !== id),
    todos: data.todos.map((t) => (t.projectId === id ? { ...t, projectId: INBOX_ID } : t)),
  };
}
