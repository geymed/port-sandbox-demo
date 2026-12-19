import { z } from "zod";
import { isValidDate } from "./dates";
import {
  DATA_VERSION,
  INBOX_ID,
  INBOX_NAME,
  emptyData,
  type AppData,
  type Item,
} from "./model";
import { isTodo } from "./todos";

const notBlank = (value: string) => value.trim() !== "";

const projectSchema = z.object({
  id: z.string().min(1),
  name: z.string().refine(notBlank, "must not be blank"),
});

const itemSchema = z.object({
  id: z.string().min(1),
  text: z.string().refine(notBlank, "must not be blank"),
  done: z.boolean(),
  createdAt: z.number().finite(),
  projectId: z.string().min(1),
  dueDate: z
    .string()
    .refine(isValidDate, "must be a date like 2026-03-31")
    .nullable(),
  priority: z.enum(["low", "medium", "high"]),
});

/** Schema of the v2 data: what is stored in localStorage and what an export file contains. */
export const dataSchema = z
  .object({
    version: z.literal(DATA_VERSION),
    projects: z.array(projectSchema).min(1),
    todos: z.array(itemSchema),
  })
  .superRefine((data, ctx) => {
    const projectIds = new Set<string>();
    data.projects.forEach((p, i) => {
      if (projectIds.has(p.id)) {
        ctx.addIssue({ code: "custom", path: ["projects", i, "id"], message: "is a duplicate id" });
      }
      projectIds.add(p.id);
    });
    if (!projectIds.has(INBOX_ID)) {
      ctx.addIssue({
        code: "custom",
        path: ["projects"],
        message: `must include the default "${INBOX_NAME}" project (id "${INBOX_ID}")`,
      });
    }
    const todoIds = new Set<string>();
    data.todos.forEach((t, i) => {
      if (todoIds.has(t.id)) {
        ctx.addIssue({ code: "custom", path: ["todos", i, "id"], message: "is a duplicate id" });
      }
      todoIds.add(t.id);
      if (!projectIds.has(t.projectId)) {
        ctx.addIssue({
          code: "custom",
          path: ["todos", i, "projectId"],
          message: `refers to the unknown project "${t.projectId}"`,
        });
      }
    });
  });

/** Turns a v1 stored list (a bare array of todos) into v2 data. Valid todos all land in Inbox. */
export function migrateV1(list: unknown[]): AppData {
  const seen = new Set<string>();
  const todos: Item[] = [];
  for (const entry of list) {
    if (!isTodo(entry)) continue;
    let id = entry.id;
    for (let n = 2; seen.has(id); n++) id = `${entry.id}-${n}`;
    seen.add(id);
    todos.push({
      id,
      text: entry.text,
      done: entry.done,
      createdAt: entry.createdAt,
      projectId: INBOX_ID,
      dueDate: null,
      priority: "medium",
    });
  }
  return { ...emptyData(), todos };
}

/**
 * Reads the stored JSON. v1 data (a bare array) is migrated, v2 data is validated.
 * Anything else yields empty data.
 */
export function loadData(raw: string | null): AppData {
  if (!raw) return emptyData();
  try {
    const data: unknown = JSON.parse(raw);
    if (Array.isArray(data)) return migrateV1(data);
    const result = dataSchema.safeParse(data);
    return result.success ? (result.data as AppData) : emptyData();
  } catch {
    return emptyData();
  }
}

export function serializeData(data: AppData): string {
  return JSON.stringify(data);
}

/** The text of the export file: the v2 data, pretty-printed. */
export function exportData(data: AppData): string {
  return JSON.stringify(data, null, 2) + "\n";
}

export function exportFileName(now: Date = new Date()): string {
  return `todo-app-export-${now.toISOString().slice(0, 10)}.json`;
}

export type ImportResult = { ok: true; data: AppData } | { ok: false; error: string };

const MAX_SHOWN_ISSUES = 3;

function describeIssues(error: z.ZodError): string {
  const issues = error.issues.slice(0, MAX_SHOWN_ISSUES).map((issue) => {
    const where = issue.path.length > 0 ? issue.path.join(".") : "file";
    return `${where}: ${issue.message}`;
  });
  const more = error.issues.length - issues.length;
  return issues.join("; ") + (more > 0 ? `; and ${more} more problem${more === 1 ? "" : "s"}` : "");
}

/** Validates the text of an import file. v1 lists are migrated; v2 files are checked against the schema. */
export function parseImport(text: string): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "This file is not valid JSON." };
  }
  if (Array.isArray(data)) {
    const migrated = migrateV1(data);
    if (data.length > 0 && migrated.todos.length === 0) {
      return { ok: false, error: "This file does not contain any valid todos." };
    }
    return { ok: true, data: migrated };
  }
  if (typeof data !== "object" || data === null) {
    return { ok: false, error: "This file does not look like a todo export." };
  }
  const version = (data as Record<string, unknown>).version;
  if (typeof version === "number" && version > DATA_VERSION) {
    return {
      ok: false,
      error: `This file uses data version ${version}, which is newer than this app understands (version ${DATA_VERSION}).`,
    };
  }
  const result = dataSchema.safeParse(data);
  if (!result.success) {
    return { ok: false, error: `This file is not a valid todo export. ${describeIssues(result.error)}` };
  }
  return { ok: true, data: result.data as AppData };
}
