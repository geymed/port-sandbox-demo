"use client";

import { useRef, useState } from "react";
import { exportData, exportFileName, parseImport } from "@/lib/data";
import type { AppData } from "@/lib/model";
import styles from "./TodoApp.module.css";

function readFileText(file: File): Promise<string> {
  if (typeof file.text === "function") return file.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

function summary(data: AppData): string {
  const todos = data.todos.length;
  const projects = data.projects.length;
  return `${todos} ${todos === 1 ? "todo" : "todos"} in ${projects} ${projects === 1 ? "project" : "projects"}`;
}

export default function DataTools({
  data,
  onReplace,
  onAnnounce,
}: {
  data: AppData;
  onReplace: (next: AppData) => void;
  onAnnounce: (message: string) => void;
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState<AppData | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  function onExport() {
    const blob = new Blob([exportData(data)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = exportFileName();
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onAnnounce(`Exported ${summary(data)}.`);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPending(null);
    let text: string;
    try {
      text = await readFileText(file);
    } catch {
      setError("The file could not be read.");
      return;
    }
    const result = parseImport(text);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError("");
    setPending(result.data);
  }

  function finish(message: string) {
    setPending(null);
    onAnnounce(message);
    fileInput.current?.focus();
  }

  return (
    <section aria-labelledby="data-heading" className={styles.data}>
      <h2 id="data-heading" className={styles.sectionTitle}>
        Import and export
      </h2>
      <div className={styles.inlineForm}>
        <button type="button" className={styles.secondary} onClick={onExport}>
          Export JSON
        </button>
        <label htmlFor="import-file" className={styles.fieldLabel}>
          Import from JSON file
        </label>
        <input
          ref={fileInput}
          id="import-file"
          type="file"
          accept="application/json,.json"
          aria-describedby={error ? "import-error" : undefined}
          onChange={onFile}
        />
      </div>

      {error && (
        <p id="import-error" role="alert" className={styles.error}>
          {error}
        </p>
      )}

      {pending && (
        <div role="alertdialog" aria-labelledby="confirm-title" aria-describedby="confirm-text" className={styles.confirm}>
          <h3 id="confirm-title" className={styles.confirmTitle}>
            Replace your data?
          </h3>
          <p id="confirm-text">
            The file has {summary(pending)}. Importing replaces your current {summary(data)}. This
            cannot be undone, so export first if you want a backup.
          </p>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.danger}
              onClick={() => {
                onReplace(pending);
                finish(`Imported ${summary(pending)}.`);
              }}
            >
              Replace my data
            </button>
            <button
              type="button"
              className={styles.secondary}
              autoFocus
              onClick={() => finish("Import cancelled. Your data was not changed.")}
            >
              Cancel import
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
