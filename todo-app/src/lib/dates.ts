/** Dates are plain `YYYY-MM-DD` strings in local time, so there is no time zone maths. */

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidDate(value: string): boolean {
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/** Today's (local) date as `YYYY-MM-DD`. */
export function toDateString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${String(date.getFullYear()).padStart(4, "0")}-${month}-${day}`;
}

export type DueStatus = "none" | "overdue" | "today" | "upcoming";

/** Due state of a todo. Finished todos are never overdue or due today. */
export function dueStatus(dueDate: string | null, today: string, done = false): DueStatus {
  if (dueDate === null) return "none";
  if (done) return "upcoming";
  if (dueDate < today) return "overdue";
  if (dueDate === today) return "today";
  return "upcoming";
}

export function formatDate(value: string): string {
  const match = DATE_PATTERN.exec(value);
  if (!match) return value;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** Text for the due badge. The state is written out, so it never relies on color alone. */
export function dueLabel(dueDate: string | null, today: string, done = false): string {
  if (dueDate === null) return "";
  const status = dueStatus(dueDate, today, done);
  if (status === "overdue") return `Overdue: ${formatDate(dueDate)}`;
  if (status === "today") return "Due today";
  return `Due ${formatDate(dueDate)}`;
}
