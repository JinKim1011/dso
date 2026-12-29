import type { ResolvedDocument, ResolvedToken } from "@/features/export/model/types";
import { ExportGenerationError } from "@/features/export/model/errors";

const CSS_CUSTOM_PROPERTY_PATTERN = /^--[A-Za-z0-9_-]+$/u;
const CSS_CLASS_SEGMENT_PATTERN = /^[A-Za-z0-9_-]+$/u;

function compareIds(left: ResolvedToken, right: ResolvedToken): number {
  return left.id.localeCompare(right.id);
}

function requireCssVar(token: ResolvedToken): string {
  if (!token.cssVar) {
    throw new ExportGenerationError(
      "missing-css-var",
      `Token "${token.id}" needs a CSS custom property name.`,
    );
  }

  if (!CSS_CUSTOM_PROPERTY_PATTERN.test(token.cssVar)) {
    throw new ExportGenerationError(
      "invalid-css-var",
      `Token "${token.id}" has an unsafe CSS custom property name.`,
    );
  }

  return token.cssVar;
}

function validatePrimitiveValue(token: ResolvedToken, value: string): void {
  const unsafe =
    value.length === 0 ||
    value.trim() !== value ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    /[;{}\[\]\\]/u.test(value) ||
    /\/\*|\*\//u.test(value) ||
    /@import\b/iu.test(value) ||
    /\b(?:url|var)\s*\(/iu.test(value);

  if (unsafe) {
    throw new ExportGenerationError(
      "unsafe-css-value",
      `Primitive token "${token.id}" has an unsafe CSS value.`,
    );
  }
}

function renderRootAndDark(
  tokens: readonly ResolvedToken[],
): { root: string[]; dark: string[] } {
  const root: string[] = [];
  const dark: string[] = [];

  for (const token of tokens) {
    if (token.kind === "primitive") {
      if (token.value.kind !== "single") {
        throw new ExportGenerationError(
          "unresolved-primitive",
          `Primitive token "${token.id}" does not have a single CSS value.`,
        );
      }

      validatePrimitiveValue(token, token.value.value);
      root.push(`  ${requireCssVar(token)}: ${token.value.value};`);
      continue;
    }

    if (token.value.kind === "single") {
      if (!/^var\(--[A-Za-z0-9_-]+\)$/.test(token.value.value)) {
        throw new ExportGenerationError(
          "unresolved-reference",
          `Semantic token "${token.id}" has an unresolved reference.`,
        );
      }
      root.push(`  ${requireCssVar(token)}: ${token.value.value};`);
      continue;
    }

    if (token.value.kind === "modes") {
      if (token.value.light !== undefined) {
        root.push(`  ${requireCssVar(token)}: ${token.value.light};`);
      }
      if (token.value.dark !== undefined) {
        dark.push(`  ${requireCssVar(token)}: ${token.value.dark};`);
      }
    }

    if (token.value.kind === "unresolved") {
      if (["spacing", "radius", "motion"].includes(token.category)) continue;
      throw new ExportGenerationError(
        "unresolved-reference",
        `Semantic token "${token.id}" has an unresolved reference.`,
      );
    }
  }

  return { root, dark };
}

function renderTypography(tokens: readonly ResolvedToken[]): string[] {
  const seen = new Set<string>();
  const blocks: string[] = [];

  for (const token of tokens) {
    if (
      token.category !== "typography" ||
      token.kind !== "semantic" ||
      token.value.kind !== "typography"
    ) {
      continue;
    }

    if (!CSS_CLASS_SEGMENT_PATTERN.test(token.name)) {
      throw new ExportGenerationError(
        "invalid-class-name",
        `Typography token "${token.id}" cannot produce a safe CSS class name.`,
      );
    }

    const className = `text-${token.name}`;
    if (seen.has(className)) {
      throw new ExportGenerationError(
        "duplicate-class-name",
        `Typography tokens produce duplicate CSS class name "${className}".`,
      );
    }
    seen.add(className);

    const declarations: string[] = [];
    if (token.value.fontSize) {
      declarations.push(`    font-size: ${token.value.fontSize};`);
    }
    if (token.value.fontWeight) {
      declarations.push(`    font-weight: ${token.value.fontWeight};`);
    }
    if (token.value.lineHeight) {
      declarations.push(`    line-height: ${token.value.lineHeight};`);
    }

    if (declarations.length > 0) {
      blocks.push([`  .${className} {`, ...declarations, "  }"].join("\n"));
    }
  }

  return blocks;
}

function renderTailwindTheme(tokens: readonly ResolvedToken[]): string[] {
  const names = new Set<string>();

  for (const token of tokens) {
    if (!token.cssVar) continue;
    if (
      /^(--(?:color|spacing|radius|shadow|motion)-)/.test(token.cssVar) ||
      /^(--(?:text|font|leading)-)/.test(token.cssVar)
    ) {
      names.add(token.cssVar);
    }
  }

  return [...names]
    .sort()
    .map((name) => `  ${name}: var(${name});`);
}

export function renderArtifactsCss(resolved: ResolvedDocument): string {
  const tokens = [...resolved.tokens].sort(compareIds);
  const { root, dark } = renderRootAndDark(tokens);
  const blocks: string[] = [];

  if (root.length > 0) {
    blocks.push([":root {", ...root, "}"].join("\n"));
  }

  if (dark.length > 0) {
    blocks.push(['[data-theme="dark"] {', ...dark, "}"].join("\n"));
  }

  const typography = renderTypography(tokens);
  if (typography.length > 0) {
    blocks.push(["@layer components {", ...typography.flatMap((block, index) =>
      index === 0 ? [block] : ["", block],
    ), "}"].join("\n"));
  }

  const theme = renderTailwindTheme(tokens);
  if (theme.length > 0) {
    blocks.push(["@theme inline {", ...theme, "}"].join("\n"));
  }

  return blocks.length === 0 ? "" : `${blocks.join("\n\n")}\n`;
}
