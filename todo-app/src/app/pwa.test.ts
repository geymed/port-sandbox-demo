import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "./manifest";

const publicDir = join(__dirname, "..", "..", "public");

describe("web app manifest", () => {
  const m = manifest();

  it("is installable", () => {
    expect(m.name).toBeTruthy();
    expect(m.start_url).toBe("/");
    expect(m.display).toBe("standalone");
  });

  it("lists 192 and 512 icons that exist as PNG files", () => {
    const sizes = (m.icons ?? []).map((i) => i.sizes);
    expect(sizes).toContain("192x192");
    expect(sizes).toContain("512x512");
    for (const icon of m.icons ?? []) {
      const bytes = readFileSync(join(publicDir, icon.src));
      expect(bytes.subarray(1, 4).toString()).toBe("PNG");
    }
  });
});

describe("service worker", () => {
  const source = readFileSync(join(publicDir, "sw.js"), "utf8");

  it("is valid JavaScript", () => {
    expect(() => new Function(source)).not.toThrow();
  });

  it("caches the shell and every file it lists exists", () => {
    expect(source).toContain("caches.open");
    expect(source).toContain('addEventListener("fetch"');
    const shell = /const SHELL = (\[[^\]]*\])/.exec(source);
    expect(shell).not.toBeNull();
    for (const path of JSON.parse(shell![1]) as string[]) {
      if (path === "/" || path === "/manifest.webmanifest") continue;
      expect(() => readFileSync(join(publicDir, path))).not.toThrow();
    }
  });

  it("uses no external services", () => {
    expect(source).not.toMatch(/https?:\/\//);
  });
});
