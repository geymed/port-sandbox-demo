"use client";

import { useRef, useState } from "react";
import { dueLabel, dueStatus } from "@/lib/dates";
import { PRIORITIES, type Item, type ItemPatch, type Priority, type Project } from "@/lib/model";
import styles from "./TodoApp.module.css";

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export default function TodoItem({
  todo,
  projects,
  today,
  showProject,
  canMoveUp,
  canMoveDown,
  reorderEnabled,
  onToggle,
  onDelete,
  onSave,
  onMove,
  onChangeProject,
}: {
  todo: Item;
  projects: Project[];
  today: string;
  showProject: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  reorderEnabled: boolean;
  onToggle: () => void;
  onDelete: () => void;
  onSave: (patch: ItemPatch) => void;
  onMove: (direction: -1 | 1) => void;
  onChangeProject: (projectId: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(todo.text);
  const [dueDate, setDueDate] = useState(todo.dueDate ?? "");
  const [priority, setPriority] = useState<Priority>(todo.priority);
  const editButton = useRef<HTMLButtonElement>(null);

  function startEditing() {
    setText(todo.text);
    setDueDate(todo.dueDate ?? "");
    setPriority(todo.priority);
    setEditing(true);
  }

  function finish(commit: boolean) {
    if (commit && text.trim() !== "") onSave({ text, dueDate: dueDate || null, priority });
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
          onKeyDown={(e) => {
            if (e.key === "Escape") finish(false);
          }}
        >
          <div className={styles.editRow}>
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
            />
          </div>
          <div className={styles.editRow}>
            <label htmlFor={`edit-due-${todo.id}`} className={styles.fieldLabel}>
              Due date (optional)
            </label>
            <input
              id={`edit-due-${todo.id}`}
              className={styles.input}
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
            <label htmlFor={`edit-priority-${todo.id}`} className={styles.fieldLabel}>
              Priority
            </label>
            <select
              id={`edit-priority-${todo.id}`}
              className={styles.select}
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABELS[p]}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.editRow}>
            <button type="submit" className={styles.primary}>
              Save
            </button>
            <button type="button" className={styles.secondary} onClick={() => finish(false)}>
              Cancel
            </button>
          </div>
        </form>
      </li>
    );
  }

  const status = dueStatus(todo.dueDate, today, todo.done);
  const due = dueLabel(todo.dueDate, today, todo.done);
  const projectName = projects.find((p) => p.id === todo.projectId)?.name ?? "";

  return (
    <li className={styles.item}>
      <label className={styles.check}>
        <input
          id={`todo-check-${todo.id}`}
          type="checkbox"
          checked={todo.done}
          onChange={onToggle}
        />
        <span className={todo.done ? styles.doneText : undefined}>{todo.text}</span>
      </label>
      <div className={styles.meta}>
        <span className={`${styles.badge} ${styles[`priority_${todo.priority}`]}`}>
          Priority: {PRIORITY_LABELS[todo.priority]}
        </span>
        {due && (
          <span className={`${styles.badge} ${styles[`due_${status}`]}`}>
            {status === "overdue" && <span aria-hidden="true">{"\u26A0 "}</span>}
            {status === "today" && <span aria-hidden="true">{"\u25CF "}</span>}
            {due}
          </span>
        )}
        {showProject && <span className={styles.badge}>Project: {projectName}</span>}
      </div>
      <div className={styles.actions}>
        <button
          id={`move-up-${todo.id}`}
          type="button"
          className={styles.secondary}
          aria-label={`Move "${todo.text}" up`}
          disabled={!reorderEnabled || !canMoveUp}
          onClick={() => onMove(-1)}
        >
          <span aria-hidden="true">{"\u2191"}</span>
        </button>
        <button
          id={`move-down-${todo.id}`}
          type="button"
          className={styles.secondary}
          aria-label={`Move "${todo.text}" down`}
          disabled={!reorderEnabled || !canMoveDown}
          onClick={() => onMove(1)}
        >
          <span aria-hidden="true">{"\u2193"}</span>
        </button>
        <label htmlFor={`project-of-${todo.id}`} className={styles.visuallyHidden}>
          {`Project of "${todo.text}"`}
        </label>
        <select
          id={`project-of-${todo.id}`}
          className={styles.select}
          value={todo.projectId}
          onChange={(e) => onChangeProject(e.target.value)}
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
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
