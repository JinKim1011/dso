import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const cliRoot = resolve(scriptDirectory, "..");
const packageJson = JSON.parse(readFileSync(resolve(cliRoot, "package.json"), "utf8"));

const packDirectory = mkdtempSync(join(tmpdir(), "dso-cli-pack-check-"));
let packResult;

try {
  packResult = spawnSync(
    "npm",
    ["pack", "--ignore-scripts", "--pack-destination", packDirectory],
    {
      cwd: cliRoot,
      encoding: "utf8",
    },
  );

  if (packResult.status !== 0) {
    process.stderr.write(packResult.stderr || "npm pack validation failed.\n");
    process.exit(packResult.status ?? 1);
  }

  const tarballs = readdirSync(packDirectory).filter((name) => name.endsWith(".tgz"));
  if (tarballs.length !== 1) {
    throw new Error(`Expected one npm tarball, found ${tarballs.length}.`);
  }

  const tarballPath = join(packDirectory, tarballs[0]);
  const tarResult = spawnSync("tar", ["-tzf", tarballPath], {
    cwd: cliRoot,
    encoding: "utf8",
  });

  if (tarResult.status !== 0) {
    throw new Error(tarResult.stderr || "Unable to inspect npm tarball.");
  }

  const filePaths = tarResult.stdout
    .split("\n")
    .map((path) => path.replace(/^package\//u, "").replace(/\/$/u, ""))
    .filter(Boolean);

  const bundleMode = statSync(resolve(cliRoot, "dist/cli.js")).mode;

if (packageJson.name !== "@jin_kim/dso-cli") {
  throw new Error("Package name must be @jin_kim/dso-cli.");
}

if (packageJson.bin?.dso !== "dist/cli.js") {
  throw new Error("The dso executable must point to dist/cli.js.");
}

if ((bundleMode & 0o777) !== 0o755) {
  throw new Error("dist/cli.js must be executable.");
}

if (
  filePaths.length !== 3 ||
  !filePaths.includes("package.json") ||
  !filePaths.includes("README.md") ||
  !filePaths.includes("dist/cli.js")
) {
  throw new Error(`Unexpected npm tarball contents: ${filePaths.join(", ")}`);
}

const bundle = readFileSync(resolve(cliRoot, "dist/cli.js"), "utf8");

if (!bundle.startsWith("#!/usr/bin/env node\n")) {
  throw new Error("dist/cli.js must start with the Node shebang.");
}

for (const forbidden of [
  "@repo/cli/",
  "@repo/generator/",
  "@repo/release-protocol/",
  "@repo/contracts/",
  "-----BEGIN PRIVATE KEY-----",
  "-----BEGIN RSA PRIVATE KEY-----",
  "-----BEGIN EC PRIVATE KEY-----",
  "-----BEGIN OPENSSH PRIVATE KEY-----",
]) {
  if (bundle.includes(forbidden)) {
    throw new Error(`Standalone bundle contains forbidden content: ${forbidden}`);
  }
}

  process.stdout.write(`Validated ${tarballs[0]}: ${filePaths.length} package files.\n`);
} finally {
  rmSync(packDirectory, { recursive: true, force: true });
}
