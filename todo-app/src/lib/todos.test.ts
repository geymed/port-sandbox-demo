import { describe, expect, it } from "vitest";
import {
  addTodo,
  clearDone,
  countActive,
  deleteTodo,
  editTodo,
  filterTodos,
  parseTodos,
  serializeTodos,
  toggleTodo,
  type Todo,
} from "./todos";

const sample: Todo[] = [
  { id: "1", text: "one", done: false, createdAt: 1 },
  { id: "2", text: "two", done: true, createdAt: 2 },
  { id: "3", text: "three", done: false, createdAt: 3 },
];

describe("addTodo", () => {
  it("appends a trimmed, unfinished todo", () => {
    const result = addTodo([], "  buy milk ", "a", 100);
    expect(result).toEqual([{ id: "a", text: "buy milk", done: false, createdAt: 100 }]);
  });

  it("ignores blank text", () => {
    expect(addTodo(sample, "   ", "x")).toBe(sample);
  });

  it("does not mutate the input", () => {
    const copy = [...sample];
    addTodo(sample, "new", "x");
    expect(sample).toEqual(copy);
  });
});

describe("toggleTodo", () => {
  it("flips done for the matching id only", () => {
    const result = toggleTodo(sample, "1");
    expect(result.map((t) => t.done)).toEqual([true, true, false]);
    expect(toggleTodo(result, "1")[0].done).toBe(false);
  });
});

describe("editTodo", () => {
  it("updates and trims text", () => {
    expect(editTodo(sample, "3", "  updated ")[2].text).toBe("updated");
  });

  it("ignores blank text", () => {
    expect(editTodo(sample, "3", " ")).toBe(sample);
  });

  it("leaves other todos unchanged", () => {
    const result = editTodo(sample, "3", "updated");
    expect(result[0]).toBe(sample[0]);
    expect(result[1]).toBe(sample[1]);
  });
});

describe("deleteTodo", () => {
  it("removes the matching todo", () => {
    expect(deleteTodo(sample, "2").map((t) => t.id)).toEqual(["1", "3"]);
  });

  it("is a no-op for unknown ids", () => {
    expect(deleteTodo(sample, "nope")).toEqual(sample);
  });
});

describe("clearDone", () => {
  it("removes completed todos", () => {
    expect(clearDone(sample).map((t) => t.id)).toEqual(["1", "3"]);
  });
});

describe("filterTodos / countActive", () => {
  it("filters by all, active and done", () => {
    expect(filterTodos(sample, "all")).toHaveLength(3);
    expect(filterTodos(sample, "active").map((t) => t.id)).toEqual(["1", "3"]);
    expect(filterTodos(sample, "done").map((t) => t.id)).toEqual(["2"]);
  });

  it("counts active todos", () => {
    expect(countActive(sample)).toBe(2);
    expect(countActive([])).toBe(0);
  });
});

describe("parseTodos / serializeTodos", () => {
  it("round-trips", () => {
    expect(parseTodos(serializeTodos(sample))).toEqual(sample);
  });

  it("returns an empty list for null, bad JSON and non-arrays", () => {
    expect(parseTodos(null)).toEqual([]);
    expect(parseTodos("{oops")).toEqual([]);
    expect(parseTodos('{"a":1}')).toEqual([]);
  });

  it("drops malformed entries", () => {
    const raw = JSON.stringify([sample[0], { id: 5 }, null, "x"]);
    expect(parseTodos(raw)).toEqual([sample[0]]);
  });
});
