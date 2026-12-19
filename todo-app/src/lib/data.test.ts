import { describe, expect, it } from "vitest";
import {
  exportData,
  exportFileName,
  loadData,
  migrateV1,
  parseImport,
  serializeData,
} from "./data";
import { emptyData, type AppData } from "./model";

const v1 = [
  { id: "1", text: "one", done: false, createdAt: 1 },
  { id: "2", text: "two", done: true, createdAt: 2 },
];

const v2: AppData = {
  version: 2,
  projects: [
    { id: "inbox", name: "Inbox" },
    { id: "w", name: "Work" },
  ],
  todos: [
    {
      id: "1",
      text: "one",
      done: false,
      createdAt: 1,
      projectId: "w",
      dueDate: "2026-04-01",
      priority: "high",
    },
  ],
};

describe("migrateV1", () => {
  it("keeps every todo and puts them in Inbox with defaults", () => {
    const data = migrateV1(v1);
    expect(data.version).toBe(2);
    expect(data.projects).toEqual([{ id: "inbox", name: "Inbox" }]);
    expect(data.todos).toEqual([
      { ...v1[0], projectId: "inbox", dueDate: null, priority: "medium" },
      { ...v1[1], projectId: "inbox", dueDate: null, priority: "medium" },
    ]);
  });

  it("drops malformed entries and keeps the ids unique", () => {
    const data = migrateV1([v1[0], { id: 5 }, null, v1[0]]);
    expect(data.todos.map((t) => t.id)).toEqual(["1", "1-2"]);
  });

  it("produces data that passes the schema", () => {
    const migrated = migrateV1(v1);
    expect(loadData(serializeData(migrated))).toEqual(migrated);
  });
});

describe("loadData", () => {
  it("returns empty data for null, bad JSON and unknown shapes", () => {
    expect(loadData(null)).toEqual(emptyData());
    expect(loadData("{oops")).toEqual(emptyData());
    expect(loadData('{"a":1}')).toEqual(emptyData());
    expect(loadData('{"version":2,"projects":[],"todos":[]}')).toEqual(emptyData());
  });

  it("migrates the stored v1 array", () => {
    expect(loadData(JSON.stringify(v1)).todos).toHaveLength(2);
  });

  it("round-trips v2 data", () => {
    expect(loadData(serializeData(v2))).toEqual(v2);
  });
});

describe("parseImport", () => {
  const error = (text: string) => {
    const result = parseImport(text);
    if (result.ok) throw new Error("expected an error");
    return result.error;
  };

  it("accepts an export file", () => {
    expect(parseImport(exportData(v2))).toEqual({ ok: true, data: v2 });
  });

  it("accepts and migrates a v1 list", () => {
    const result = parseImport(JSON.stringify(v1));
    expect(result.ok && result.data.todos).toHaveLength(2);
  });

  it("accepts an empty v1 list", () => {
    expect(parseImport("[]")).toEqual({ ok: true, data: emptyData() });
  });

  it("rejects text that is not JSON", () => {
    expect(error("hello")).toMatch(/not valid JSON/);
  });

  it("rejects JSON that is not a todo export", () => {
    expect(error("42")).toMatch(/does not look like/);
    expect(error("null")).toMatch(/does not look like/);
    expect(error("[1,2]")).toMatch(/does not contain any valid todos/);
  });

  it("rejects newer versions", () => {
    expect(error(JSON.stringify({ ...v2, version: 3 }))).toMatch(/version 3.*newer/);
  });

  it("names the problem and where it is", () => {
    const bad = { ...v2, todos: [{ ...v2.todos[0], priority: "urgent" }] };
    expect(error(JSON.stringify(bad))).toMatch(/todos\.0\.priority/);
    const badDate = { ...v2, todos: [{ ...v2.todos[0], dueDate: "2026-02-31" }] };
    expect(error(JSON.stringify(badDate))).toMatch(/todos\.0\.dueDate: must be a date/);
  });

  it("rejects a missing version, missing Inbox, unknown projects and duplicate ids", () => {
    expect(error(JSON.stringify({ projects: v2.projects, todos: [] }))).toMatch(/version/);
    expect(error(JSON.stringify({ ...v2, projects: [{ id: "w", name: "Work" }], todos: [] }))).toMatch(
      /default "Inbox"/,
    );
    const unknown = { ...v2, todos: [{ ...v2.todos[0], projectId: "zzz" }] };
    expect(error(JSON.stringify(unknown))).toMatch(/unknown project "zzz"/);
    const dup = { ...v2, todos: [v2.todos[0], v2.todos[0]] };
    expect(error(JSON.stringify(dup))).toMatch(/duplicate id/);
  });

  it("limits how many problems it lists", () => {
    const many = { ...v2, todos: Array.from({ length: 6 }, () => ({ nope: true })) };
    expect(error(JSON.stringify(many))).toMatch(/and \d+ more problems/);
  });
});

describe("exportData / exportFileName", () => {
  it("writes readable JSON that ends with a newline", () => {
    const text = exportData(v2);
    expect(text.endsWith("\n")).toBe(true);
    expect(JSON.parse(text)).toEqual(v2);
  });

  it("names the file after the date", () => {
    expect(exportFileName(new Date("2026-03-04T10:00:00Z"))).toBe("todo-app-export-2026-03-04.json");
  });
});
