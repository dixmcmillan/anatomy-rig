import { execFile } from "node:child_process";
import test from "node:test";
import { promisify } from "node:util";

// Measures every reviewed movement again, which takes a few minutes.
test("#217 the checked-in figure build coverage matches the contact check", async () => {
  await promisify(execFile)(process.execPath, ["scripts/check_figure_builds.mjs", "--coverage", "--check"]);
});
