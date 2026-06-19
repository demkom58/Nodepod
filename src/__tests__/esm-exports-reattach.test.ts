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

describe("ESM named exports survive a reassigned `exports` binding", () => {
  it("keeps named exports when bundled CJS interop reassigns exports", () => {
    const engine = createEngine({
      // `exports = {}` detaches the binding (as bundled CJS interop does);
      // the ESM `export` must still reach module.exports.
      "/project/m.js": ["exports = {};", "export const named = 2;"].join("\n"),
    });

    const { exports } = engine.execute(
      'module.exports = require("./m");',
      "/project/index.js",
    );

    expect((exports as { named: number }).named).toBe(2);
  });
});
