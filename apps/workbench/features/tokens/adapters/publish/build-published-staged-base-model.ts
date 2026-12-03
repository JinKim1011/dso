import { createTokenReferenceLookup } from "@/features/tokens/adapters/database/create-token-reference-lookup";
import { mapTokenValue } from "@/features/tokens/adapters/database/map-token-value";
import type { SavedRows } from "@/features/tokens/model/staged/publish/staged-published-result-validation";
import type { TokenGraphViewModel } from "@/features/tokens/model/token/token-graph";
import type { Token, TokenReference, TokenType } from "@repo/contracts/type";
import { tokenReferenceSlots } from "@repo/contracts/validation/token-reference-slots";

export function buildPublishedStagedBaseModel({
  base,
  projectId,
  result,
}: {
  base: TokenGraphViewModel;
  projectId: string;
  result: SavedRows;
}): TokenGraphViewModel {
  const saved = new Map(result.tokens.map((token) => [token.id.toLowerCase(), token]));
  const savedIds = new Set(saved.keys());

  const deletedIds = new Set(
    result.deletedTokenIds.map((tokenId) => tokenId.toLowerCase()),
  );

  const types: TokenType[] = base.tokenTypes.map((type) => ({
    id: type.id,
    projectId,
    parentTypeId: type.parentTypeId,
    category: type.category,
    name: type.type,
    kind: type.kind,
  }));

  const tokens: Token[] = [
    ...base.tokenTypes.flatMap((type) =>
      type.values
        .filter((row) => !deletedIds.has(row.id.toLowerCase()))
        .map(
          (row) =>
            saved.get(row.id.toLowerCase()) ?? {
              id: row.id,
              projectId,
              tokenTypeId: type.id,
              name: row.name,
              cssVar: row.cssVar ?? null,
              value: row.value,
            },
        ),
    ),
    ...result.tokens
      .filter(
        (token) =>
          !base.tokenTypes.some((type) =>
            type.values.some((row) => row.id.toLowerCase() === token.id.toLowerCase()),
          ),
      )
      .map((token) => ({ ...token, projectId })),
  ];

  const references: TokenReference[] = base.tokenTypes.flatMap((type) =>
    type.values.flatMap((row) =>
      deletedIds.has(row.id.toLowerCase()) || savedIds.has(row.id.toLowerCase())
        ? []
        : tokenReferenceSlots.flatMap((slot) => {
            const target = row.references?.[slot];
            return target
              ? [
                  {
                    projectId,
                    referencingTokenId: row.id,
                    referencedTokenId: target,
                    slot,
                  },
                ]
              : [];
          }),
    ),
  );

  references.push(...result.references);

  const lookup = createTokenReferenceLookup(types, tokens, references);

  const tokenById = new Map(tokens.map((token) => [token.id.toLowerCase(), token]));
  const typeById = new Map(types.map((type) => [type.id, type]));

  return {
    ...base,
    tokenTypes: base.tokenTypes.map((type) => {
      const survivingValues = type.values
        .filter((row) => !deletedIds.has(row.id.toLowerCase()))
        .map((row) => {
          const token = tokenById.get(row.id.toLowerCase())!;
          return {
            id: token.id,
            name: token.name,
            cssVar: token.cssVar ?? undefined,
            ...mapTokenValue(token, typeById.get(type.id)!, lookup),
          };
        });

      const createdValues = result.tokens
        .filter((token) => token.tokenTypeId.toLowerCase() === type.id.toLowerCase())
        .filter(
          (token) =>
            !survivingValues.some(
              (row) => row.id.toLowerCase() === token.id.toLowerCase(),
            ),
        )
        .map((token) => {
          const resolvedType = typeById.get(type.id.toLowerCase());
          if (!resolvedType) throw new Error("Created token type is missing.");
          return {
            id: token.id,
            name: token.name,
            cssVar: token.cssVar ?? undefined,
            ...mapTokenValue(token, resolvedType, lookup),
          };
        });

      return { ...type, values: [...survivingValues, ...createdValues] };
    }),
  };
}
