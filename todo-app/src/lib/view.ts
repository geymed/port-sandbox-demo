import { filterTodos, type Filter } from "./todos";
import type { Item } from "./model";

/** Project filter value that shows every project. */
export const ALL_PROJECTS = "all";

export type SortMode = "manual" | "due" | "priority";

export const SORT_MODES: readonly SortMode[] = ["manual", "due", "priority"];

export type View = {
  /** A project id or ALL_PROJECTS. */
  projectId: string;
  filter: Filter;
  query: string;
};

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 } as const;

export function matchesQuery(item: Item, query: string): boolean {
  const q = query.trim().toLowerCase();
  return q === "" || item.text.toLowerCase().includes(q);
}

export function inProject<T extends Item>(todos: T[], projectId: string): T[] {
  return projectId === ALL_PROJECTS ? todos : todos.filter((t) => t.projectId === projectId);
}

/** Applies the project filter, the All / Active / Done filter and the search text together. */
export function selectTodos(todos: Item[], view: View): Item[] {
  return filterTodos(inProject(todos, view.projectId), view.filter).filter((t) =>
    matchesQuery(t, view.query),
  );
}

/** Returns a sorted copy. "manual" keeps the stored order; ties keep it too. */
export function sortTodos(todos: Item[], mode: SortMode): Item[] {
  if (mode === "manual") return todos;
  const sorted = [...todos];
  if (mode === "priority") {
    return sorted.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
  }
  return sorted.sort((a, b) => {
    if (a.dueDate === b.dueDate) return 0;
    if (a.dueDate === null) return 1;
    if (b.dueDate === null) return -1;
    return a.dueDate < b.dueDate ? -1 : 1;
  });
}

/**
 * Moves a todo up (-1) or down (1) relative to its neighbour in `visibleIds`
 * (the todos currently shown). The two swap places in the full list, so
 * hidden todos keep their positions.
 */
export function moveTodo(
  todos: Item[],
  id: string,
  direction: -1 | 1,
  visibleIds: string[],
): Item[] {
  const at = visibleIds.indexOf(id);
  const neighbour = visibleIds[at + direction];
  if (at === -1 || neighbour === undefined) return todos;
  const from = todos.findIndex((t) => t.id === id);
  const to = todos.findIndex((t) => t.id === neighbour);
  if (from === -1 || to === -1) return todos;
  const next = [...todos];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

export function countActiveIn(todos: Item[], projectId: string): number {
  return inProject(todos, projectId).filter((t) => !t.done).length;
}

/** Removes completed todos in the given project (or all projects). */
export function clearDoneIn(todos: Item[], projectId: string): Item[] {
  return todos.filter((t) => !(t.done && (projectId === ALL_PROJECTS || t.projectId === projectId)));
}
