"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  FILTERS,
  addTodo,
  clearDone,
  countActive,
  deleteTodo,
  editTodo,
  filterTodos,
  parseTodos,
  serializeTodos,
  toggleTodo,
  type Filter,
  type Todo,
} from "@/lib/todos";
import { getServerSnapshot, getSnapshot, save, subscribe } from "@/lib/store";
import styles from "./TodoApp.module.css";

const FILTER_LABELS: Record<Filter, string> = {
  all: "All",
  active: "Active",
  done: "Done",
};

const EMPTY_MESSAGES: Record<Filter, string> = {
  all: "Nothing to do yet. Add your first todo above.",
  active: "No active todos.",
  done: "No completed todos.",
};

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

const subscribeNoop = () => () => {};

export default function TodoApp() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const todos = useMemo(() => parseTodos(raw), [raw]);

  const [filter, setFilter] = useState<Filter>("all");
  const [draft, setDraft] = useState("");

  const update = (next: Todo[]) => save(serializeTodos(next));

  const visible = filterTodos(todos, filter);
  const active = countActive(todos);
  const doneCount = todos.length - active;

  function onAdd(e: React.FormEvent) {
    e.preventDefault();
    if (draft.trim() === "") return;
    update(addTodo(todos, draft, newId()));
    setDraft("");
  }

  return (
    <div className={styles.app}>
      <h1 className={styles.title}>Todos</h1>

      <form className={styles.addForm} onSubmit={onAdd}>
        <label htmlFor="new-todo" className={styles.visuallyHidden}>
          New todo
        </label>
        <input
          id="new-todo"
          className={styles.input}
          type="text"
          placeholder="What needs doing?"
          autoComplete="off"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className={styles.primary}>
          Add
        </button>
      </form>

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

      {hydrated && visible.length === 0 ? (
        <p className={styles.empty}>{EMPTY_MESSAGES[filter]}</p>
      ) : (
        <ul className={styles.list} aria-label={`${FILTER_LABELS[filter]} todos`}>
          {visible.map((todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              onToggle={() => update(toggleTodo(todos, todo.id))}
              onDelete={() => update(deleteTodo(todos, todo.id))}
              onSave={(text) => update(editTodo(todos, todo.id, text))}
            />
          ))}
        </ul>
      )}

      {doneCount > 0 && (
        <button
          type="button"
          className={styles.clear}
          onClick={() => update(clearDone(todos))}
        >
          Clear {doneCount} completed
        </button>
      )}
    </div>
  );
}

function TodoItem({
  todo,
  onToggle,
  onDelete,
  onSave,
}: {
  todo: Todo;
  onToggle: () => void;
  onDelete: () => void;
  onSave: (text: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(todo.text);
  const editButton = useRef<HTMLButtonElement>(null);

  function startEditing() {
    setText(todo.text);
    setEditing(true);
  }

  function finish(commit: boolean) {
    if (commit && text.trim() !== "") onSave(text);
    setEditing(false);
    // Return focus to the Edit button once it is rendered again.
    requestAnimationFrame(() => editButton.current?.focus());
  }

  if (editing) {
    return (
      <li className={styles.item}>
        <form
          className={styles.editForm}
          onSubmit={(e) => {
            e.preventDefault();
            finish(true);
          }}
        >
          <label htmlFor={`edit-${todo.id}`} className={styles.visuallyHidden}>
            Edit todo
          </label>
          <input
            id={`edit-${todo.id}`}
            className={styles.input}
            type="text"
            autoFocus
            autoComplete="off"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") finish(false);
            }}
          />
          <button type="submit" className={styles.primary}>
            Save
          </button>
          <button type="button" className={styles.secondary} onClick={() => finish(false)}>
            Cancel
          </button>
        </form>
      </li>
    );
  }

  return (
    <li className={styles.item}>
      <label className={styles.check}>
        <input type="checkbox" checked={todo.done} onChange={onToggle} />
        <span className={todo.done ? styles.doneText : undefined}>{todo.text}</span>
      </label>
      <div className={styles.actions}>
        <button
          ref={editButton}
          type="button"
          className={styles.secondary}
          onClick={startEditing}
          aria-label={`Edit "${todo.text}"`}
        >
          Edit
        </button>
        <button
          type="button"
          className={styles.danger}
          onClick={onDelete}
          aria-label={`Delete "${todo.text}"`}
        >
          Delete
        </button>
      </div>
    </li>
  );
}
