import { existsSync, readFileSync } from "node:fs";
import { chmod } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const cliRoot = resolve(scriptDirectory, "..");
const repositoryRoot = resolve(cliRoot, "../..");
const packageJson = JSON.parse(readFileSync(resolve(cliRoot, "package.json"), "utf8"));

function repositorySourcePath(packagePrefix, sourceRoot, suffix) {
  if (suffix === "seed" && packagePrefix === "@repo/contracts") {
    return resolve(sourceRoot, "validation/seed/index.ts");
  }

  if (packagePrefix === "@repo/contracts" && suffix === "operation") {
    return resolve(sourceRoot, "operation.ts");
  }

  if (packagePrefix === "@repo/contracts" && suffix === "type") {
    return resolve(sourceRoot, "type.ts");
  }

  if (packagePrefix === "@repo/contracts" && suffix === "seed") {
    return resolve(sourceRoot, "seed.ts");
  }

  if (packagePrefix === "@repo/contracts") {
    if (suffix.startsWith("validation/")) {
      return resolve(sourceRoot, `${suffix}.ts`);
    }
    if (suffix.startsWith("fixtures/")) {
      return resolve(sourceRoot, `${suffix}.ts`);
    }
  }

  return resolve(sourceRoot, `${suffix}.ts`);
}

const sourceAliasPlugin = {
  name: "dso-source-alias",
  setup(buildContext) {
    buildContext.onResolve({ filter: /^@repo\/cli\// }, (args) => {
      const suffix = args.path.slice("@repo/cli/".length);
      const sourcePath = resolve(cliRoot, "src", `${suffix}.ts`);

      if (!existsSync(sourcePath)) {
        return null;
      }

      return { path: sourcePath };
    });

    for (const [packagePrefix, sourceRoot] of [
      ["@repo/generator", resolve(repositoryRoot, "packages/generator/src")],
      ["@repo/release-protocol", resolve(repositoryRoot, "packages/release-protocol/src")],
      ["@repo/contracts", resolve(repositoryRoot, "packages/contracts")],
    ]) {
      const escapedPrefix = packagePrefix.replaceAll("/", "\\/");
      buildContext.onResolve({ filter: new RegExp(`^${escapedPrefix}/(.+)$`) }, (args) => {
        const suffix = args.path.slice(packagePrefix.length + 1);
        const sourcePath = repositorySourcePath(packagePrefix, sourceRoot, suffix);

        if (!existsSync(sourcePath)) {
          return null;
        }

        return { path: sourcePath };
      });
    }
  },
};

await build({
  absWorkingDir: cliRoot,
  entryPoints: [resolve(cliRoot, "src/cli.ts")],
  outfile: resolve(cliRoot, "dist/cli.js"),
  bundle: true,
  format: "esm",
  platform: "node",
  target: "node18",
  sourcemap: false,
  minify: false,
  packages: "bundle",
  plugins: [sourceAliasPlugin],
  define: {
    DSO_CLI_VERSION: JSON.stringify(packageJson.version),
  },
});

await chmod(resolve(cliRoot, "dist/cli.js"), 0o755);
