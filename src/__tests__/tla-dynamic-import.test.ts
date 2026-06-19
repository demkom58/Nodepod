import { describe, it, expect } from "vitest";
import { ScriptEngine } from "../script-engine";
import { MemoryVolume } from "../memory-volume";

function createEngine(files: Record<string, string>) {
  const vol = new MemoryVolume();
  vol.mkdirSync("/project", { recursive: true });
  for (const [path, content] of Object.entries(files)) {
    const dir = path.substring(0, path.lastIndexOf("/")) || "/";
    if (dir !== "/") vol.mkdirSync(dir, { recursive: true });
    vol.writeFileSync(path, content);
  }
  return new ScriptEngine(vol, { cwd: "/project" });
}

describe("dynamic import() of a top-level-await module", () => {
  it("resolves to the post-await exports", async () => {
    const engine = createEngine({
      "/project/tla.js": [
        "const v = await Promise.resolve(42);",
        "export const value = v;",
        "export function createServer() { return 'ok'; }",
      ].join("\n"),
      "/project/main.js": "export const ns = await import('./tla.js');",
    });

    const { exports } = await engine.runFileTLA("/project/main.js");
    const ns = (exports as { ns: Record<string, unknown> }).ns;

    // enumeration must not throw on the async-module proxy
    expect(Object.keys(ns)).toEqual(
      expect.arrayContaining(["value", "createServer"]),
    );
    expect(ns.value).toBe(42);
    expect((ns.createServer as () => string)()).toBe("ok");
  });
});
