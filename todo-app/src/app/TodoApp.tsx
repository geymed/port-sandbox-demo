"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { FILTERS, deleteTodo, toggleTodo, type Filter } from "@/lib/todos";
import {
  INBOX_ID,
  PRIORITIES,
  addItem,
  addProject,
  deleteProject,
  moveToProject,
  renameProject,
  updateItem,
  type AppData,
  type ItemPatch,
  type Priority,
  type Project,
} from "@/lib/model";
import { toDateString } from "@/lib/dates";
import { loadData, serializeData } from "@/lib/data";
import { getServerSnapshot, getSnapshot, save, subscribe } from "@/lib/store";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import {
  ALL_PROJECTS,
  SORT_MODES,
  clearDoneIn,
  countActiveIn,
  inProject,
  moveTodo,
  selectTodos,
  sortTodos,
  type SortMode,
} from "@/lib/view";
import DataTools from "./DataTools";
import ProjectBar from "./ProjectBar";
import ServiceWorker from "./ServiceWorker";
import ThemeToggle from "./ThemeToggle";
import TodoItem, { PRIORITY_LABELS } from "./TodoItem";
import styles from "./TodoApp.module.css";

const FILTER_LABELS: Record<Filter, string> = {
  all: "All",
  active: "Active",
  done: "Done",
};

const SORT_LABELS: Record<SortMode, string> = {
  manual: "Manual order",
  due: "Due date",
  priority: "Priority",
};

const EMPTY_MESSAGES: Record<Filter, string> = {
  all: "Nothing to do yet. Add your first todo above.",
  active: "No active todos.",
  done: "No completed todos.",
};

const SEARCH_DELAY_MS = 250;

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

const subscribeNoop = () => () => {};

export default function TodoApp() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const data = useMemo(() => loadData(raw), [raw]);

  const [projectId, setProjectId] = useState(INBOX_ID);
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<SortMode>("manual");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [draftDue, setDraftDue] = useState("");
  const [draftPriority, setDraftPriority] = useState<Priority>("medium");
  const [announcement, setAnnouncement] = useState("");
  const search = useDebouncedValue(query, SEARCH_DELAY_MS);

  // Element ids to try to focus after the next render, in order of preference.
  const focusAfterRender = useRef<string[] | null>(null);
  useEffect(() => {
    const candidates = focusAfterRender.current;
    if (!candidates) return;
    focusAfterRender.current = null;
    for (const id of candidates) {
      const el = document.getElementById(id) as HTMLButtonElement | HTMLInputElement | null;
      if (el && !el.disabled) {
        el.focus();
        return;
      }
    }
  });

  const commit = (next: AppData) => save(serializeData(next));
  const announce = (message: string) => setAnnouncement(message);

  // The selected project may be gone (deleted or replaced by an import).
  const currentId =
    projectId === ALL_PROJECTS || data.projects.some((p) => p.id === projectId)
      ? projectId
      : INBOX_ID;
  const currentProject = data.projects.find((p) => p.id === currentId);
  const addTarget = currentProject ?? data.projects.find((p) => p.id === INBOX_ID)!;

  const visible = sortTodos(
    selectTodos(data.todos, { projectId: currentId, filter, query: search }),
    sort,
  );
  const visibleIds = visible.map((t) => t.id);
  const scoped = inProject(data.todos, currentId);
  const active = countActiveIn(data.todos, currentId);
  const doneCount = scoped.length - active;
  const today = toDateString(new Date());
  const searching = search.trim() !== "";

  function onAdd(e: React.FormEvent) {
    e.preventDefault();
    if (draft.trim() === "") return;
    commit({
      ...data,
      todos: addItem(data.todos, draft, newId(), addTarget.id, {
        dueDate: draftDue || null,
        priority: draftPriority,
      }),
    });
    announce(`Added "${draft.trim()}" to ${addTarget.name}.`);
    setDraft("");
    setDraftDue("");
    focusAfterRender.current = ["new-todo"];
  }

  /** Where focus should go when the todo at `id` leaves the list. */
  function focusNeighbour(id: string) {
    const at = visibleIds.indexOf(id);
    const neighbour = visibleIds[at + 1] ?? visibleIds[at - 1];
    focusAfterRender.current = neighbour ? [`todo-check-${neighbour}`, "new-todo"] : ["new-todo"];
  }

  function onDelete(id: string, text: string) {
    focusNeighbour(id);
    commit({ ...data, todos: deleteTodo(data.todos, id) });
    announce(`Deleted "${text}".`);
  }

  function onMove(id: string, text: string, direction: -1 | 1) {
    const next = moveTodo(data.todos, id, direction, visibleIds);
    if (next === data.todos) return;
    commit({ ...data, todos: next });
    const position = visibleIds.indexOf(id) + direction + 1;
    announce(`Moved "${text}" ${direction === -1 ? "up" : "down"}. Position ${position} of ${visibleIds.length}.`);
    focusAfterRender.current =
      direction === -1
        ? [`move-up-${id}`, `move-down-${id}`]
        : [`move-down-${id}`, `move-up-${id}`];
  }

  function onChangeProject(id: string, text: string, target: string) {
    const name = data.projects.find((p) => p.id === target)?.name ?? "";
    if (currentId !== ALL_PROJECTS && currentId !== target) focusNeighbour(id);
    commit(moveToProject(data, id, target));
    announce(`Moved "${text}" to ${name}.`);
  }

  function onSave(id: string, patch: ItemPatch) {
    commit({ ...data, todos: updateItem(data.todos, id, patch) });
    announce("Todo saved.");
  }

  function onAddProject(name: string) {
    const id = newId();
    commit({ ...data, projects: addProject(data.projects, name, id) });
    setProjectId(id);
    announce(`Created project "${name}".`);
  }

  function onRenameProject(id: string, name: string) {
    commit({ ...data, projects: renameProject(data.projects, id, name) });
    announce(`Renamed project to "${name}".`);
  }

  function onDeleteProject(project: Project) {
    const moved = data.todos.filter((t) => t.projectId === project.id).length;
    commit(deleteProject(data, project.id));
    setProjectId(INBOX_ID);
    announce(
      `Deleted project "${project.name}".` +
        (moved > 0 ? ` ${plural(moved, "todo")} moved to Inbox.` : ""),
    );
    focusAfterRender.current = [`project-${INBOX_ID}`];
  }

  const emptyMessage = searching
    ? "No todos match your search."
    : EMPTY_MESSAGES[filter];

  return (
    <div className={styles.app}>
      <ServiceWorker />
      <header className={styles.header}>
        <h1 className={styles.title}>Todos</h1>
        <ThemeToggle />
      </header>

      <p className={styles.visuallyHidden} role="status" aria-live="polite">
        {announcement}
      </p>

      <ProjectBar
        projects={data.projects}
        currentId={currentId}
        onSelect={setProjectId}
        onAdd={onAddProject}
        onRename={onRenameProject}
        onDelete={onDeleteProject}
      />

      <form className={styles.addForm} onSubmit={onAdd}>
        <div className={styles.addRow}>
          <label htmlFor="new-todo" className={styles.visuallyHidden}>
            New todo
          </label>
          <input
            id="new-todo"
            className={styles.input}
            type="text"
            placeholder={`What needs doing? (adds to ${addTarget.name})`}
            autoComplete="off"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="submit" className={styles.primary}>
            Add
          </button>
        </div>
        <div className={styles.addRow}>
          <label htmlFor="new-due" className={styles.fieldLabel}>
            Due date (optional)
          </label>
          <input
            id="new-due"
            className={styles.input}
            type="date"
            value={draftDue}
            onChange={(e) => setDraftDue(e.target.value)}
          />
          <label htmlFor="new-priority" className={styles.fieldLabel}>
            Priority
          </label>
          <select
            id="new-priority"
            className={styles.select}
            value={draftPriority}
            onChange={(e) => setDraftPriority(e.target.value as Priority)}
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABELS[p]}
              </option>
            ))}
          </select>
        </div>
      </form>

      <div className={styles.searchRow}>
        <label htmlFor="search" className={styles.fieldLabel}>
          Search todos
        </label>
        <input
          id="search"
          className={styles.input}
          type="search"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <label htmlFor="sort" className={styles.fieldLabel}>
          Sort by
        </label>
        <select
          id="sort"
          className={styles.select}
          value={sort}
          onChange={(e) => setSort(e.target.value as SortMode)}
        >
          {SORT_MODES.map((m) => (
            <option key={m} value={m}>
              {SORT_LABELS[m]}
            </option>
          ))}
        </select>
      </div>
      {sort !== "manual" && (
        <p className={styles.hint}>Choose &ldquo;Manual order&rdquo; to move todos up and down.</p>
      )}

      <div className={styles.toolbar}>
        <div role="group" aria-label="Filter todos" className={styles.filters}>
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className={styles.filter}
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {FILTER_LABELS[f]}
            </button>
          ))}
        </div>
        <p className={styles.count} aria-live="polite">
          {hydrated ? `${active} ${active === 1 ? "item" : "items"} left` : "\u00a0"}
        </p>
      </div>

      <p className={styles.visuallyHidden} role="status" aria-live="polite">
        {hydrated && searching ? `${plural(visible.length, "todo")} match "${search.trim()}".` : ""}
      </p>

      {hydrated && visible.length === 0 ? (
        <p className={styles.empty}>{emptyMessage}</p>
      ) : (
        <ul className={styles.list} aria-label={`${FILTER_LABELS[filter]} todos`}>
          {visible.map((todo, index) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              projects={data.projects}
              today={today}
              showProject={currentId === ALL_PROJECTS}
              canMoveUp={index > 0}
              canMoveDown={index < visible.length - 1}
              reorderEnabled={sort === "manual"}
              onToggle={() => commit({ ...data, todos: toggleTodo(data.todos, todo.id) })}
              onDelete={() => onDelete(todo.id, todo.text)}
              onSave={(patch) => onSave(todo.id, patch)}
              onMove={(direction) => onMove(todo.id, todo.text, direction)}
              onChangeProject={(target) => onChangeProject(todo.id, todo.text, target)}
            />
          ))}
        </ul>
      )}

      {doneCount > 0 && (
        <button
          type="button"
          className={styles.clear}
          onClick={() => {
            commit({ ...data, todos: clearDoneIn(data.todos, currentId) });
            announce(`Cleared ${plural(doneCount, "completed todo")}.`);
            focusAfterRender.current = ["new-todo"];
          }}
        >
          Clear {doneCount} completed
        </button>
      )}

      <DataTools
        data={data}
        onReplace={(next) => {
          commit(next);
          setProjectId(INBOX_ID);
        }}
        onAnnounce={announce}
      />
    </div>
  );
}
