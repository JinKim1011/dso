import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const cliRoot = resolve(scriptDirectory, "..");
const packageJson = JSON.parse(readFileSync(resolve(cliRoot, "package.json"), "utf8"));

const packResult = spawnSync(
  "npm",
  ["pack", "--dry-run", "--ignore-scripts", "--json"],
  {
    cwd: cliRoot,
    encoding: "utf8",
  },
);

if (packResult.status !== 0) {
  process.stderr.write(packResult.stderr || "npm pack validation failed.\n");
  process.exit(packResult.status ?? 1);
}

const parsedPack = JSON.parse(packResult.stdout);
const packed = Array.isArray(parsedPack) ? parsedPack[0] : parsedPack;
const filePaths = packed.files.map((file) => file.path);
const bundleFile = packed.files.find((file) => file.path === "dist/cli.js");

if (packageJson.name !== "@jin_kim/dso-cli") {
  throw new Error("Package name must be @jin_kim/dso-cli.");
}

if (packageJson.bin?.dso !== "dist/cli.js") {
  throw new Error("The dso executable must point to dist/cli.js.");
}

if (bundleFile?.mode !== 493) {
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

process.stdout.write(`Validated ${packed.filename}: ${packed.entryCount} package files.\n`);
