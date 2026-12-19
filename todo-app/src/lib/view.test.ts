import { describe, expect, it } from "vitest";
import type { Item, Priority } from "./model";
import {
  ALL_PROJECTS,
  clearDoneIn,
  countActiveIn,
  matchesQuery,
  moveTodo,
  selectTodos,
  sortTodos,
} from "./view";

function item(
  id: string,
  text: string,
  extra: Partial<Item> = {},
): Item {
  return {
    id,
    text,
    done: false,
    createdAt: 1,
    projectId: "inbox",
    dueDate: null,
    priority: "medium",
    ...extra,
  };
}

const list: Item[] = [
  item("1", "Buy milk", { priority: "low", dueDate: "2026-03-10" }),
  item("2", "Write report", { projectId: "work", priority: "high" }),
  item("3", "Call mom", { done: true, dueDate: "2026-03-01" }),
  item("4", "Milk the cow", { projectId: "work", priority: "high", dueDate: "2026-03-05" }),
];

const ids = (todos: Item[]) => todos.map((t) => t.id);

describe("matchesQuery", () => {
  it("is case-insensitive and trims", () => {
    expect(matchesQuery(list[0], "  MILK ")).toBe(true);
    expect(matchesQuery(list[0], "report")).toBe(false);
  });

  it("matches everything for a blank query", () => {
    expect(matchesQuery(list[0], "   ")).toBe(true);
  });
});

describe("selectTodos", () => {
  it("combines project, status filter and search", () => {
    const all = { projectId: ALL_PROJECTS, filter: "all", query: "" } as const;
    expect(ids(selectTodos(list, all))).toEqual(["1", "2", "3", "4"]);
    expect(ids(selectTodos(list, { ...all, projectId: "work" }))).toEqual(["2", "4"]);
    expect(ids(selectTodos(list, { ...all, filter: "done" }))).toEqual(["3"]);
    expect(ids(selectTodos(list, { ...all, query: "milk" }))).toEqual(["1", "4"]);
    expect(ids(selectTodos(list, { projectId: "work", filter: "active", query: "milk" }))).toEqual([
      "4",
    ]);
  });

  it("returns nothing when nothing matches", () => {
    expect(selectTodos(list, { projectId: "inbox", filter: "done", query: "milk" })).toEqual([]);
  });
});

describe("sortTodos", () => {
  it("keeps the manual order", () => {
    expect(sortTodos(list, "manual")).toBe(list);
  });

  it("sorts by due date with undated todos last, keeping ties in order", () => {
    expect(ids(sortTodos(list, "due"))).toEqual(["3", "4", "1", "2"]);
  });

  it("sorts by priority, high first, keeping ties in order", () => {
    expect(ids(sortTodos(list, "priority"))).toEqual(["2", "4", "3", "1"]);
  });

  it("does not mutate the input", () => {
    const copy = [...list];
    sortTodos(list, "priority");
    expect(list).toEqual(copy);
  });

  it("covers every priority", () => {
    const priorities: Priority[] = ["low", "high", "medium"];
    const mixed = priorities.map((p, i) => item(String(i), p, { priority: p }));
    expect(sortTodos(mixed, "priority").map((t) => t.priority)).toEqual(["high", "medium", "low"]);
  });
});

describe("moveTodo", () => {
  const all = ids(list);

  it("moves a todo down and up", () => {
    expect(ids(moveTodo(list, "1", 1, all))).toEqual(["2", "1", "3", "4"]);
    expect(ids(moveTodo(list, "3", -1, all))).toEqual(["1", "3", "2", "4"]);
  });

  it("does nothing at the ends", () => {
    expect(moveTodo(list, "1", -1, all)).toBe(list);
    expect(moveTodo(list, "4", 1, all)).toBe(list);
  });

  it("swaps with the visible neighbour and leaves hidden todos in place", () => {
    // Only 1 and 4 are visible (for example a search for "milk").
    expect(ids(moveTodo(list, "1", 1, ["1", "4"]))).toEqual(["4", "2", "3", "1"]);
  });

  it("ignores ids that are not visible", () => {
    expect(moveTodo(list, "2", 1, ["1", "4"])).toBe(list);
  });
});

describe("countActiveIn / clearDoneIn", () => {
  it("counts per project", () => {
    expect(countActiveIn(list, ALL_PROJECTS)).toBe(3);
    expect(countActiveIn(list, "work")).toBe(2);
  });

  it("clears completed todos only in the given project", () => {
    expect(ids(clearDoneIn(list, "work"))).toEqual(["1", "2", "3", "4"]);
    expect(ids(clearDoneIn(list, "inbox"))).toEqual(["1", "2", "4"]);
    expect(ids(clearDoneIn(list, ALL_PROJECTS))).toEqual(["1", "2", "4"]);
  });
});
