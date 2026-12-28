// Stop before a release is announced if npm would refuse it, and say what to fix.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const { name, version } = JSON.parse(readFileSync(new URL("../viewer/package.json", import.meta.url)));

function npm(...args) {
  try {
    return execFileSync("npm", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  } catch (error) {
    // Report only the code. The full output can hold account details.
    throw new Error(/code (E\w+)/.exec(error.stderr)?.[1] ?? "unknown error");
  }
}

function check(run, help) {
  try {
    return run();
  } catch (error) {
    console.error(`npm release check failed (${error.message}). ${help}`);
    process.exit(1);
  }
}

const user = check(() => npm("whoami"), "Run npm login, then try again.");
const owners = check(() => npm("owner", "ls", name), "Check the registry and your connection.");
const published = check(() => JSON.parse(npm("view", name, "versions", "--json", "--prefer-online")),
  "Check the registry and your connection.");

if (!owners.split("\n").some(line => line.split(" ")[0] === user)) {
  console.error(`The signed-in npm account does not own ${name}. Run npm login with an owner account.`);
  process.exit(1);
}
if ([published].flat().includes(version)) {
  console.error(`${name} ${version} is already on npm. Bump the version in viewer/package.json.`);
  process.exit(1);
}
console.log(`${name} ${version} is unpublished and this account can publish it.`);
