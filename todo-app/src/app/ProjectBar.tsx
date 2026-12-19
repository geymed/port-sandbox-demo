"use client";

import { useState } from "react";
import { INBOX_ID, validateProjectName, type Project } from "@/lib/model";
import { ALL_PROJECTS } from "@/lib/view";
import styles from "./TodoApp.module.css";

export default function ProjectBar({
  projects,
  currentId,
  onSelect,
  onAdd,
  onRename,
  onDelete,
}: {
  projects: Project[];
  currentId: string;
  onSelect: (id: string) => void;
  onAdd: (name: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (project: Project) => void;
}) {
  const [newName, setNewName] = useState("");
  const [error, setError] = useState("");
  const current = projects.find((p) => p.id === currentId);

  function submitNew(e: React.FormEvent) {
    e.preventDefault();
    const problem = validateProjectName(projects, newName);
    setError(problem ?? "");
    if (problem) return;
    onAdd(newName.trim());
    setNewName("");
  }

  return (
    <section aria-labelledby="projects-heading" className={styles.projects}>
      <h2 id="projects-heading" className={styles.sectionTitle}>
        Projects
      </h2>
      <div role="group" aria-label="Choose project" className={styles.filters}>
        <button
          type="button"
          id={`project-${ALL_PROJECTS}`}
          className={styles.filter}
          aria-pressed={currentId === ALL_PROJECTS}
          onClick={() => onSelect(ALL_PROJECTS)}
        >
          All projects
        </button>
        {projects.map((p) => (
          <button
            key={p.id}
            type="button"
            id={`project-${p.id}`}
            className={styles.filter}
            aria-pressed={currentId === p.id}
            onClick={() => onSelect(p.id)}
          >
            {p.name}
          </button>
        ))}
      </div>

      <form className={styles.inlineForm} onSubmit={submitNew}>
        <label htmlFor="new-project" className={styles.fieldLabel}>
          New project name
        </label>
        <input
          id="new-project"
          className={styles.input}
          type="text"
          autoComplete="off"
          aria-describedby={error ? "project-error" : undefined}
          aria-invalid={error ? true : undefined}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <button type="submit" className={styles.secondary}>
          Add project
        </button>
      </form>

      {current && (
        <RenameForm
          key={`${current.id}:${current.name}`}
          project={current}
          projects={projects}
          onRename={onRename}
          onDelete={onDelete}
          onError={setError}
        />
      )}

      {error && (
        <p id="project-error" role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </section>
  );
}

function RenameForm({
  project,
  projects,
  onRename,
  onDelete,
  onError,
}: {
  project: Project;
  projects: Project[];
  onRename: (id: string, name: string) => void;
  onDelete: (project: Project) => void;
  onError: (message: string) => void;
}) {
  const [name, setName] = useState(project.name);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = validateProjectName(projects, name, project.id);
    onError(problem ?? "");
    if (problem) return;
    onRename(project.id, name.trim());
  }

  return (
    <form className={styles.inlineForm} onSubmit={submit}>
      <label htmlFor="rename-project" className={styles.fieldLabel}>
        Rename current project
      </label>
      <input
        id="rename-project"
        className={styles.input}
        type="text"
        autoComplete="off"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <button type="submit" className={styles.secondary}>
        Rename
      </button>
      {project.id !== INBOX_ID && (
        <button
          type="button"
          className={styles.danger}
          aria-label={`Delete project "${project.name}"`}
          onClick={() => onDelete(project)}
        >
          Delete project
        </button>
      )}
    </form>
  );
}
