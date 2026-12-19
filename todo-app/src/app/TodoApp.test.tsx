// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toDateString } from "@/lib/dates";
import { loadData, serializeData } from "@/lib/data";
import type { AppData, Item } from "@/lib/model";
import TodoApp from "./TodoApp";

const KEY = "todo-app:todos";

function item(id: string, text: string, extra: Partial<Item> = {}): Item {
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

function seed(data: Partial<AppData>) {
  const full: AppData = {
    version: 2,
    projects: [{ id: "inbox", name: "Inbox" }],
    todos: [],
    ...data,
  };
  window.localStorage.setItem(KEY, serializeData(full));
}

function stored(): AppData {
  return loadData(window.localStorage.getItem(KEY));
}

/** The text of each todo in the list, in order. */
function listTexts(): string[] {
  const list = screen.queryByRole("list", { name: /todos/i });
  if (!list) return [];
  return within(list)
    .getAllByRole("listitem")
    .map((li) => within(li).getByRole("checkbox").closest("label")!.textContent ?? "");
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("adding and deleting", () => {
  it("adds a todo to Inbox, clears the form and returns focus to the input", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);
    const input = screen.getByLabelText("New todo");
    await user.type(input, "Buy milk");
    await user.click(screen.getByRole("button", { name: "Add" }));

    expect(listTexts()).toEqual(["Buy milk"]);
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    expect(screen.getAllByRole("status")[0]).toHaveTextContent('Added "Buy milk" to Inbox.');
    expect(stored().todos[0]).toMatchObject({ text: "Buy milk", projectId: "inbox", priority: "medium" });
  });

  it("stores the chosen due date and priority", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);
    await user.type(screen.getByLabelText("New todo"), "Pay rent");
    fireEvent.change(screen.getByLabelText("Due date (optional)"), { target: { value: "2030-01-15" } });
    await user.selectOptions(screen.getByLabelText("Priority"), "high");
    await user.click(screen.getByRole("button", { name: "Add" }));

    expect(stored().todos[0]).toMatchObject({ dueDate: "2030-01-15", priority: "high" });
    expect(screen.getByText("Priority: High")).toBeInTheDocument();
    expect(screen.getByText("Due Jan 15, 2030")).toBeInTheDocument();
  });

  it("ignores a blank todo", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);
    await user.type(screen.getByLabelText("New todo"), "   ");
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByText(/nothing to do yet/i)).toBeInTheDocument();
  });

  it("moves focus to the next todo after a delete, and to the input after the last one", async () => {
    seed({ todos: [item("1", "one"), item("2", "two")] });
    const user = userEvent.setup();
    render(<TodoApp />);

    await user.click(screen.getByRole("button", { name: 'Delete "one"' }));
    expect(listTexts()).toEqual(["two"]);
    expect(screen.getByRole("checkbox", { name: "two" })).toHaveFocus();
    expect(screen.getAllByRole("status")[0]).toHaveTextContent('Deleted "one".');

    await user.click(screen.getByRole("button", { name: 'Delete "two"' }));
    expect(screen.getByLabelText("New todo")).toHaveFocus();
  });

  it("edits text, due date and priority", async () => {
    seed({ todos: [item("1", "one")] });
    const user = userEvent.setup();
    render(<TodoApp />);
    await user.click(screen.getByRole("button", { name: 'Edit "one"' }));
    const text = screen.getByLabelText("Edit todo");
    await user.clear(text);
    await user.type(text, "uno");
    fireEvent.change(screen.getByLabelText("Due date (optional)", { selector: "#edit-due-1" }), {
      target: { value: "2031-02-03" },
    });
    await user.selectOptions(screen.getByLabelText("Priority", { selector: "#edit-priority-1" }), "low");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(stored().todos[0]).toMatchObject({ text: "uno", priority: "low", dueDate: "2031-02-03" });
  });
});

describe("migration", () => {
  it("shows todos saved by the v1 app and keeps them in Inbox", async () => {
    window.localStorage.setItem(
      KEY,
      JSON.stringify([
        { id: "a", text: "old one", done: false, createdAt: 1 },
        { id: "b", text: "old two", done: true, createdAt: 2 },
      ]),
    );
    const user = userEvent.setup();
    render(<TodoApp />);
    expect(listTexts()).toEqual(["old one", "old two"]);

    // The first change writes the v2 format and keeps the old todos.
    await user.click(screen.getByRole("checkbox", { name: "old one" }));
    const data = stored();
    expect(data.version).toBe(2);
    expect(data.todos.map((t) => [t.text, t.projectId, t.done])).toEqual([
      ["old one", "inbox", true],
      ["old two", "inbox", true],
    ]);
  });
});

describe("projects", () => {
  it("creates, renames, switches and deletes a project", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);

    await user.type(screen.getByLabelText("New project name"), "Work");
    await user.click(screen.getByRole("button", { name: "Add project" }));
    expect(screen.getByRole("button", { name: "Work" })).toHaveAttribute("aria-pressed", "true");

    await user.type(screen.getByLabelText("New todo"), "Write report");
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(stored().todos[0].projectId).toBe(stored().projects[1].id);

    await user.click(screen.getByRole("button", { name: "Inbox" }));
    expect(listTexts()).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Work" }));
    expect(listTexts()).toEqual(["Write report"]);

    const rename = screen.getByLabelText("Rename current project");
    await user.clear(rename);
    await user.type(rename, "Job");
    await user.click(screen.getByRole("button", { name: "Rename" }));
    expect(screen.getByRole("button", { name: "Job" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: 'Delete project "Job"' }));
    expect(screen.getByRole("button", { name: "Inbox" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Inbox" })).toHaveFocus();
    expect(listTexts()).toEqual(["Write report"]);
    expect(stored().projects).toHaveLength(1);
  });

  it("cannot delete Inbox", () => {
    render(<TodoApp />);
    expect(screen.queryByRole("button", { name: /delete project/i })).not.toBeInTheDocument();
  });

  it("shows an error for a duplicate project name", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);
    await user.type(screen.getByLabelText("New project name"), "inbox");
    await user.click(screen.getByRole("button", { name: "Add project" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/already exists/);
    expect(stored().projects).toHaveLength(1);
  });

  it("moves a todo to another project", async () => {
    seed({
      projects: [
        { id: "inbox", name: "Inbox" },
        { id: "w", name: "Work" },
      ],
      todos: [item("1", "one"), item("2", "two")],
    });
    const user = userEvent.setup();
    render(<TodoApp />);
    await user.selectOptions(screen.getByLabelText('Project of "one"'), "Work");

    expect(listTexts()).toEqual(["two"]);
    expect(stored().todos.find((t) => t.id === "1")?.projectId).toBe("w");
    await user.click(screen.getByRole("button", { name: "Work" }));
    expect(listTexts()).toEqual(["one"]);
    await user.click(screen.getByRole("button", { name: "All projects" }));
    expect(listTexts()).toEqual(["one", "two"]);
    expect(screen.getByText("Project: Work")).toBeInTheDocument();
  });
});

describe("due dates and sorting", () => {
  const today = toDateString(new Date());
  const yesterday = toDateString(new Date(Date.now() - 24 * 60 * 60 * 1000 * 1.5));

  it("states overdue and due-today in text", () => {
    seed({
      todos: [
        item("1", "late", { dueDate: yesterday }),
        item("2", "now", { dueDate: today }),
        item("3", "finished late", { dueDate: yesterday, done: true }),
      ],
    });
    render(<TodoApp />);
    expect(screen.getByText(/^Overdue:/)).toBeInTheDocument();
    expect(screen.getByText("Due today")).toBeInTheDocument();
    // A finished todo is not shown as overdue.
    expect(screen.getAllByText(/Overdue/)).toHaveLength(1);
  });

  it("sorts by due date and by priority", async () => {
    seed({
      todos: [
        item("1", "no date", { priority: "low" }),
        item("2", "later", { dueDate: "2031-05-01", priority: "medium" }),
        item("3", "sooner", { dueDate: "2031-01-01", priority: "high" }),
      ],
    });
    const user = userEvent.setup();
    render(<TodoApp />);
    await user.selectOptions(screen.getByLabelText("Sort by"), "Due date");
    expect(listTexts()).toEqual(["sooner", "later", "no date"]);
    await user.selectOptions(screen.getByLabelText("Sort by"), "Priority");
    expect(listTexts()).toEqual(["sooner", "later", "no date"]);
    await user.selectOptions(screen.getByLabelText("Sort by"), "Manual order");
    expect(listTexts()).toEqual(["no date", "later", "sooner"]);
  });
});

describe("search and filters", () => {
  it("filters as you type after a short delay, together with the status filter", () => {
    vi.useFakeTimers();
    seed({
      todos: [
        item("1", "Buy milk"),
        item("2", "Milk the cow", { done: true }),
        item("3", "Write code"),
      ],
    });
    render(<TodoApp />);
    const search = screen.getByLabelText("Search todos");

    fireEvent.change(search, { target: { value: "milk" } });
    expect(listTexts()).toEqual(["Buy milk", "Milk the cow", "Write code"]);
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(listTexts()).toEqual(["Buy milk", "Milk the cow"]);
    expect(screen.getAllByRole("status").at(-1)).toHaveTextContent('2 todos match "milk".');

    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(listTexts()).toEqual(["Milk the cow"]);

    fireEvent.change(search, { target: { value: "zzz" } });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.getByText("No todos match your search.")).toBeInTheDocument();
  });
});

describe("reordering", () => {
  it("moves todos with the buttons and keeps focus on the pressed button", async () => {
    seed({ todos: [item("1", "one"), item("2", "two"), item("3", "three")] });
    const user = userEvent.setup();
    render(<TodoApp />);

    expect(screen.getByRole("button", { name: 'Move "one" up' })).toBeDisabled();
    expect(screen.getByRole("button", { name: 'Move "three" down' })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: 'Move "three" up' }));
    expect(listTexts()).toEqual(["one", "three", "two"]);
    expect(screen.getByRole("button", { name: 'Move "three" up' })).toHaveFocus();
    expect(screen.getAllByRole("status")[0]).toHaveTextContent('Moved "three" up. Position 2 of 3.');

    await user.click(screen.getByRole("button", { name: 'Move "three" up' }));
    expect(listTexts()).toEqual(["three", "one", "two"]);
    // At the top the Up button is disabled, so focus falls back to Down.
    expect(screen.getByRole("button", { name: 'Move "three" down' })).toHaveFocus();
    expect(stored().todos.map((t) => t.id)).toEqual(["3", "1", "2"]);
  });

  it("is disabled while sorting by due date", async () => {
    seed({ todos: [item("1", "one"), item("2", "two")] });
    const user = userEvent.setup();
    render(<TodoApp />);
    await user.selectOptions(screen.getByLabelText("Sort by"), "Due date");
    expect(screen.getByRole("button", { name: 'Move "two" up' })).toBeDisabled();
  });
});

describe("import and export", () => {
  const importFile = (text: string) =>
    new File([text], "todos.json", { type: "application/json" });

  const valid: AppData = {
    version: 2,
    projects: [
      { id: "inbox", name: "Inbox" },
      { id: "p", name: "Imported project" },
    ],
    todos: [item("x", "imported todo", { projectId: "p" })],
  };

  it("exports all data as a JSON file", async () => {
    seed({ todos: [item("1", "one")] });
    const blobs: Blob[] = [];
    URL.createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob);
      return "blob:test";
    });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const user = userEvent.setup();
    render(<TodoApp />);
    await user.click(screen.getByRole("button", { name: "Export JSON" }));

    expect(blobs).toHaveLength(1);
    expect(JSON.parse(await blobs[0].text())).toEqual(stored());
    expect(screen.getAllByRole("status")[0]).toHaveTextContent("Exported 1 todo in 1 project.");
  });

  it("shows a clear error for a bad file and keeps the data", async () => {
    seed({ todos: [item("1", "one")] });
    const user = userEvent.setup();
    render(<TodoApp />);
    await user.upload(screen.getByLabelText("Import from JSON file"), importFile("not json"));
    expect(await screen.findByRole("alert")).toHaveTextContent("This file is not valid JSON.");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(stored().todos).toHaveLength(1);

    const bad = { ...valid, todos: [{ ...valid.todos[0], priority: "urgent" }] };
    await user.upload(screen.getByLabelText("Import from JSON file"), importFile(JSON.stringify(bad)));
    expect(await screen.findByRole("alert")).toHaveTextContent(/todos\.0\.priority/);
    expect(stored().todos[0].text).toBe("one");
  });

  it("asks before replacing data, and cancel keeps everything", async () => {
    seed({ todos: [item("1", "one")] });
    const user = userEvent.setup();
    render(<TodoApp />);
    await user.upload(
      screen.getByLabelText("Import from JSON file"),
      importFile(JSON.stringify(valid)),
    );
    const dialog = await screen.findByRole("alertdialog", { name: "Replace your data?" });
    expect(dialog).toHaveTextContent(/1 todo in 2 projects/);
    // Nothing changes until the user confirms.
    expect(stored().todos[0].text).toBe("one");
    expect(screen.getByRole("button", { name: "Cancel import" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Cancel import" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(stored().todos[0].text).toBe("one");
  });

  it("replaces the data after the user confirms", async () => {
    seed({ todos: [item("1", "one")] });
    const user = userEvent.setup();
    render(<TodoApp />);
    await user.upload(
      screen.getByLabelText("Import from JSON file"),
      importFile(JSON.stringify(valid)),
    );
    await user.click(await screen.findByRole("button", { name: "Replace my data" }));

    expect(stored()).toEqual(valid);
    await user.click(screen.getByRole("button", { name: "All projects" }));
    expect(listTexts()).toEqual(["imported todo"]);
  });
});

describe("dark / light toggle", () => {
  it("remembers the choice", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<TodoApp />);
    const toggle = screen.getByRole("button", { name: "Dark mode" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(window.localStorage.getItem("todo-app:theme")).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");

    unmount();
    render(<TodoApp />);
    expect(screen.getByRole("button", { name: "Dark mode" })).toHaveAttribute("aria-pressed", "true");
  });
});
