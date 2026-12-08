import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const packageJson = JSON.parse(
  readFileSync(new URL("../apps/cli/package.json", import.meta.url), "utf8"),
);
const tag = process.env.GITHUB_REF_NAME;

if (!tag) {
  throw new Error("GITHUB_REF_NAME is required.");
}

const match = /^cli-v(.+)$/u.exec(tag);
if (!match) {
  throw new Error(`Release tag must use cli-v<package-version>; received ${tag}.`);
}

if (match[1] !== packageJson.version) {
  throw new Error(
    `Tag cli-v${match[1]} does not match package version ${packageJson.version}.`,
  );
}

const existing = spawnSync(
  "npm",
  ["view", `${packageJson.name}@${packageJson.version}`, "version", "--json"],
  { encoding: "utf8" },
);

if (existing.status === 0) {
  throw new Error(
    `${packageJson.name}@${packageJson.version} is already published.`,
  );
}

if (existing.status !== 0 && existing.stderr.includes("E404")) {
  process.stdout.write(
    `Release tag matches ${packageJson.name}@${packageJson.version}; package version is available.\n`,
  );
  process.exit(0);
}

throw new Error(existing.stderr || "Unable to query npm package availability.");
