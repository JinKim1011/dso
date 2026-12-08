import { spawnSync } from "node:child_process";
import { generateKeyPairSync, sign } from "node:crypto";
import {
  access,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const cliRoot = resolve(scriptDirectory, "..");
const packageJson = JSON.parse(await readFile(resolve(cliRoot, "package.json"), "utf8"));
const releaseId = "00000000-0000-4000-8000-000000000020";
const projectId = "00000000-0000-4000-8000-000000000010";
const keyId = "release-key-installed-smoke";

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd,
    encoding: "utf8",
    env: options.env,
  });

  if (result.status !== 0) {
    process.stderr.write(result.stdout || "");
    process.stderr.write(result.stderr || "");
    throw new Error(
      `${command} ${args.join(" ")} failed with exit code ${result.status}.`,
    );
  }

  return result;
}

function canonicalizeJson(value) {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map((entry) => canonicalizeJson(entry)).join(",")}]`;
  }

  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonicalizeJson(value[key])}`)
    .join(",")}}`;
}

const root = await mkdtemp(join(tmpdir(), "dso-cli-installed-smoke-"));

try {
  const packResult = run(
    "npm",
    ["pack", "--ignore-scripts", "--pack-destination", root],
    { cwd: cliRoot },
  );
  const tarballs = (await readdir(root)).filter((name) => name.endsWith(".tgz"));
  if (tarballs.length !== 1) {
    throw new Error(`Expected one npm tarball, found ${tarballs.length}.`);
  }
  const tarballPath = join(root, tarballs[0]);
  const consumerRoot = join(root, "consumer");
  await mkdir(consumerRoot);
  await writeFile(join(consumerRoot, "package.json"), JSON.stringify({ private: true }));

  run("npm", ["install", "--ignore-scripts", tarballPath], { cwd: consumerRoot });

  const dsoPath = join(
    consumerRoot,
    "node_modules",
    ".bin",
    process.platform === "win32" ? "dso.cmd" : "dso",
  );

  const help = run(dsoPath, ["--help"], { cwd: consumerRoot });
  if (
    !help.stdout.includes("pull --release") ||
    !help.stdout.includes("generate --release")
  ) {
    throw new Error("Installed dso --help output is incomplete.");
  }

  const version = run(dsoPath, ["--version"], { cwd: consumerRoot });
  if (version.stdout.trim() !== packageJson.version) {
    throw new Error(
      `Expected version ${packageJson.version}, received ${version.stdout.trim()}.`,
    );
  }

  const unknown = spawnSync(dsoPath, ["unknown"], {
    cwd: consumerRoot,
    encoding: "utf8",
  });
  if (unknown.status !== 2 || !unknown.stderr.includes("Unknown command")) {
    throw new Error("Installed dso unknown-command behavior is incorrect.");
  }

  const keyPair = generateKeyPairSync("ed25519");
  const publicKey = keyPair.publicKey.export({ format: "pem", type: "spki" });

  const payload = {
    schemaVersion: 1,
    release: {
      id: releaseId,
      projectId,
      version: "1",
      status: "published",
      createdAt: "2026-11-20T10:00:00.000Z",
      publishedAt: "2026-11-20T10:05:00.000Z",
    },
    tokenTypes: [
      {
        id: "00000000-0000-4000-8000-000000000101",
        projectId,
        parentTypeId: null,
        category: "color",
        name: "Base",
        kind: "primitive",
      },
    ],
    tokens: [
      {
        id: "00000000-0000-4000-8000-000000000201",
        projectId,
        tokenTypeId: "00000000-0000-4000-8000-000000000101",
        name: "neutral-0",
        cssVar: "--neutral-0",
        value: { kind: "single", value: "#ffffff" },
      },
    ],
    references: [],
    components: [],
    templates: [],
  };

  const signature = sign(
    null,
    Buffer.from(canonicalizeJson(payload), "utf8"),
    keyPair.privateKey,
  ).toString("base64url");

  const envelope = {
    ...payload,
    signature: {
      algorithm: "Ed25519",
      keyId,
      value: signature,
    },
  };

  const cacheDirectory = join(consumerRoot, ".dso-cache");
  const trustFilePath = join(consumerRoot, "dso-trust.json");
  const outputDirectory = join(consumerRoot, "generated");
  await mkdir(cacheDirectory);
  await mkdir(outputDirectory);
  await writeFile(join(cacheDirectory, `${releaseId}.json`), JSON.stringify(envelope));
  await writeFile(trustFilePath, JSON.stringify({ keys: { [keyId]: publicKey } }));

  run(
    dsoPath,
    [
      "generate",
      "--release",
      releaseId,
      "--cache-dir",
      cacheDirectory,
      "--trust-file",
      trustFilePath,
      "--output",
      outputDirectory,
      "--force",
    ],
    { cwd: consumerRoot },
  );

  await access(join(outputDirectory, "tokens.json"));
  await access(join(outputDirectory, "tokens.css"));

  const tokensJson = await readFile(join(outputDirectory, "tokens.json"), "utf8");
  const tokensCss = await readFile(join(outputDirectory, "tokens.css"), "utf8");
  if (
    !tokensJson.includes("--base-neutral-0") ||
    !tokensCss.includes("--base-neutral-0")
  ) {
    throw new Error(
      `Generated artifacts do not contain the expected primitive token.\n` +
        `tokens.json:\n${tokensJson}\n` +
        `tokens.css:\n${tokensCss}`,
    );
  }

  process.stdout.write(
    `Installed package smoke passed: help, version ${packageJson.version}, generate, tokens.json, and tokens.css.\n`,
  );
} finally {
  await rm(root, { recursive: true, force: true });
}
