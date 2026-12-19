import { describe, expect, it } from "vitest";
import { dueLabel, dueStatus, formatDate, isValidDate, toDateString } from "./dates";

describe("isValidDate", () => {
  it("accepts real dates", () => {
    expect(isValidDate("2026-03-31")).toBe(true);
    expect(isValidDate("2028-02-29")).toBe(true);
  });

  it("rejects bad formats and impossible dates", () => {
    expect(isValidDate("2026-02-30")).toBe(false);
    expect(isValidDate("2027-02-29")).toBe(false);
    expect(isValidDate("2026-13-01")).toBe(false);
    expect(isValidDate("3/31/2026")).toBe(false);
    expect(isValidDate("")).toBe(false);
  });
});

describe("toDateString", () => {
  it("pads month and day using local time", () => {
    expect(toDateString(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("dueStatus", () => {
  const today = "2026-06-15";

  it("is none without a due date", () => {
    expect(dueStatus(null, today)).toBe("none");
  });

  it("detects overdue, today and upcoming", () => {
    expect(dueStatus("2026-06-14", today)).toBe("overdue");
    expect(dueStatus("2026-06-15", today)).toBe("today");
    expect(dueStatus("2026-06-16", today)).toBe("upcoming");
  });

  it("never marks finished todos overdue or due today", () => {
    expect(dueStatus("2026-06-14", today, true)).toBe("upcoming");
    expect(dueStatus("2026-06-15", today, true)).toBe("upcoming");
  });
});

describe("dueLabel", () => {
  const today = "2026-06-15";

  it("writes the state out as text", () => {
    expect(dueLabel(null, today)).toBe("");
    expect(dueLabel("2026-06-10", today)).toBe("Overdue: Jun 10, 2026");
    expect(dueLabel("2026-06-15", today)).toBe("Due today");
    expect(dueLabel("2026-06-20", today)).toBe("Due Jun 20, 2026");
    expect(dueLabel("2026-06-10", today, true)).toBe("Due Jun 10, 2026");
  });

  it("formats dates", () => {
    expect(formatDate("2026-12-03")).toBe("Dec 3, 2026");
  });
});
