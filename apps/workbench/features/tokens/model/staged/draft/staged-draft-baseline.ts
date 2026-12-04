import type { TokenGraphViewModel } from "@/features/tokens/model/token/token-graph";

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }

  if (value && typeof value === "object") {
    return Object.keys(value)
      .sort()
      .reduce<Record<string, unknown>>((canonical, key) => {
        canonical[key] = canonicalize((value as Record<string, unknown>)[key]);
        return canonical;
      }, {});
  }

  return value;
}

function draftBaselineSnapshot(model: TokenGraphViewModel) {
  return {
    schemaVersion: model.schemaVersion,
    categories: model.categories
      .map((category) => ({
        id: category.id,
        category: category.category,
        tokenTypeIds: [...category.tokenTypeIds].sort(),
      }))
      .sort((left, right) => left.id.localeCompare(right.id)),
    tokenTypes: model.tokenTypes
      .map((type) => ({
        id: type.id,
        parentTypeId: type.parentTypeId,
        category: type.category,
        type: type.type,
        kind: type.kind,
        values: type.values
          .map((row) => ({
            id: row.id,
            name: row.name,
            cssVar: row.cssVar ?? null,
            tokenTypeId: type.id,
            value: canonicalize(row.value),
            references: Object.entries(row.references ?? {})
              .sort(([left], [right]) => left.localeCompare(right))
              .map(([slot, tokenId]) => [slot, tokenId]),
          }))
          .sort((left, right) => left.id.localeCompare(right.id)),
      }))
      .sort((left, right) => left.id.localeCompare(right.id)),
  };
}

export function isDraftBaselineInSync(
  persistedBaseline: TokenGraphViewModel,
  currentBaseline: TokenGraphViewModel,
): boolean {
  return (
    JSON.stringify(draftBaselineSnapshot(persistedBaseline)) ===
    JSON.stringify(draftBaselineSnapshot(currentBaseline))
  );
}
