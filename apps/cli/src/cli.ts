#!/usr/bin/env node

import { runPull } from "./commands/pull";
import { runGenerate } from "./commands/generate";
import { CliUsageError } from "./errors";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

export type CliIo = {
  stdout: Pick<NodeJS.WriteStream, "write">;
  stderr: Pick<NodeJS.WriteStream, "write">;
};

declare const DSO_CLI_VERSION: string;

const CLI_VERSION =
  typeof DSO_CLI_VERSION === "undefined" ? "0.0.0" : DSO_CLI_VERSION;

type CliDependencies = {
  runPull: (args: readonly string[]) => Promise<string>;
  runGenerate: (args: readonly string[]) => Promise<string>;
};

const defaultDependencies: CliDependencies = {
  runPull,
  runGenerate,
};

const HELP = `Usage: dso <command> [options]

Commands:
  pull --release <release-id>  Download and verify a published release
  generate --release <release-id>
                               Generate tokens.json and tokens.css

Options:
  -h, --help         Show this help
  -v, --version      Show the CLI version
      --release       Release ID
      --trust-file    Trust file path
      --cache-dir     Cache directory
      --output        Generated artifact directory
      --force         Replace existing generated artifacts
      --api-url       API base URL

Authentication:
  The pull command reads its API key from DSO_API_KEY.
`;

export async function runCli(
  args: readonly string[],
  io: CliIo = { stdout: process.stdout, stderr: process.stderr },
  dependencies: CliDependencies = defaultDependencies,
): Promise<number> {
  const [command, ...commandArgs] = args;

  if (command === undefined || command === "--help" || command === "-h") {
    io.stdout.write(HELP);
    return 0;
  }

  if (command === "--version" || command === "-v") {
    io.stdout.write(`${CLI_VERSION}\n`);
    return 0;
  }

  if (command !== "pull" && command !== "generate") {
    io.stderr.write(`Unknown command: ${command}\n`);
    return 2;
  }

  if (commandArgs.includes("--help") || commandArgs.includes("-h")) {
    io.stdout.write(HELP);
    return 0;
  }

  if (command === "pull") {
    const cacheFilePath = await dependencies.runPull(commandArgs);
    io.stdout.write(`Release cached at ${cacheFilePath}\n`);
    return 0;
  }

  const outputPath = await dependencies.runGenerate(commandArgs);
  io.stdout.write(`Generated tokens.json and tokens.css in ${outputPath}\n`);
  return 0;
}

export async function main(
  args: readonly string[] = process.argv.slice(2),
): Promise<number> {
  try {
    return await runCli(args);
  } catch (error) {
    if (error instanceof CliUsageError) {
      process.stderr.write(`${error.message}\n`);

      return error.exitCode;
    }

    process.stderr.write("The command could not be completed.\n");
    return 1;
  }
}

if (process.argv[1]) {
  const entryPath = realpathSync(process.argv[1]);
  const modulePath = realpathSync(fileURLToPath(import.meta.url));

  if (entryPath === modulePath) {
    process.exitCode = await main();
  }
}
