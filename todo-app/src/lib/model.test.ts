import { describe, expect, it } from "vitest";
import {
  INBOX_ID,
  addItem,
  addProject,
  deleteProject,
  emptyData,
  moveToProject,
  renameProject,
  updateItem,
  validateProjectName,
  type AppData,
  type Item,
} from "./model";

const item = (id: string, projectId = INBOX_ID): Item => ({
  id,
  text: id,
  done: false,
  createdAt: 1,
  projectId,
  dueDate: null,
  priority: "medium",
});

describe("emptyData", () => {
  it("has the Inbox project and no todos", () => {
    expect(emptyData()).toEqual({
      version: 2,
      projects: [{ id: "inbox", name: "Inbox" }],
      todos: [],
    });
  });
});

describe("addItem", () => {
  it("adds a trimmed todo with defaults", () => {
    expect(addItem([], " milk ", "a", INBOX_ID, {}, 5)).toEqual([
      {
        id: "a",
        text: "milk",
        done: false,
        createdAt: 5,
        projectId: "inbox",
        dueDate: null,
        priority: "medium",
      },
    ]);
  });

  it("stores the due date and priority", () => {
    const [added] = addItem([], "x", "a", "p", { dueDate: "2026-01-02", priority: "high" });
    expect(added.dueDate).toBe("2026-01-02");
    expect(added.priority).toBe("high");
    expect(added.projectId).toBe("p");
  });

  it("ignores blank text", () => {
    const list = [item("1")];
    expect(addItem(list, "  ", "x", INBOX_ID)).toBe(list);
  });
});

describe("updateItem", () => {
  const list = [item("1"), item("2")];

  it("changes only the given fields of the matching todo", () => {
    const result = updateItem(list, "2", { text: " new ", dueDate: "2026-05-05", priority: "low" });
    expect(result[1]).toMatchObject({ text: "new", dueDate: "2026-05-05", priority: "low" });
    expect(result[0]).toBe(list[0]);
  });

  it("can clear the due date", () => {
    const dated = updateItem(list, "1", { dueDate: "2026-05-05" });
    expect(updateItem(dated, "1", { dueDate: null })[0].dueDate).toBeNull();
  });

  it("ignores blank text", () => {
    expect(updateItem(list, "1", { text: " ", priority: "high" })).toBe(list);
  });
});

describe("projects", () => {
  const projects = emptyData().projects;

  it("validates names", () => {
    expect(validateProjectName(projects, "  ")).toMatch(/enter/i);
    expect(validateProjectName(projects, "x".repeat(41))).toMatch(/at most/);
    expect(validateProjectName(projects, "inbox")).toMatch(/already exists/);
    expect(validateProjectName(projects, "Work")).toBeNull();
    expect(validateProjectName(projects, "INBOX", INBOX_ID)).toBeNull();
  });

  it("adds a trimmed project", () => {
    expect(addProject(projects, " Work ", "w")).toEqual([...projects, { id: "w", name: "Work" }]);
  });

  it("ignores invalid and duplicate names", () => {
    expect(addProject(projects, "", "w")).toBe(projects);
    expect(addProject(projects, "Inbox", "w")).toBe(projects);
  });

  it("renames a project", () => {
    const withWork = addProject(projects, "Work", "w");
    expect(renameProject(withWork, "w", " Job ")[1].name).toBe("Job");
    expect(renameProject(withWork, "w", "inbox")).toBe(withWork);
    expect(renameProject(withWork, "w", " ")).toBe(withWork);
  });
});

describe("moveToProject / deleteProject", () => {
  const data: AppData = {
    version: 2,
    projects: [
      { id: "inbox", name: "Inbox" },
      { id: "w", name: "Work" },
    ],
    todos: [item("1"), item("2", "w"), item("3", "w")],
  };

  it("moves a todo to another project", () => {
    const moved = moveToProject(data, "1", "w");
    expect(moved.todos.map((t) => t.projectId)).toEqual(["w", "w", "w"]);
  });

  it("ignores unknown projects", () => {
    expect(moveToProject(data, "1", "nope")).toBe(data);
  });

  it("moves the todos of a deleted project to Inbox", () => {
    const result = deleteProject(data, "w");
    expect(result.projects.map((p) => p.id)).toEqual(["inbox"]);
    expect(result.todos.map((t) => t.projectId)).toEqual(["inbox", "inbox", "inbox"]);
    expect(result.todos).toHaveLength(3);
  });

  it("cannot delete Inbox and ignores unknown ids", () => {
    expect(deleteProject(data, INBOX_ID)).toBe(data);
    expect(deleteProject(data, "nope")).toBe(data);
  });
});
