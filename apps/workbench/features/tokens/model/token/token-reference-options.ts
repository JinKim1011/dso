import type {
  TokenGraphViewModel,
  TokenReferenceOption,
} from "@/features/tokens/model/token/token-graph";
import type { SingleReferenceCategory } from "@/features/tokens/model/token/single-reference";
import { containsCssVariable } from "@/domain/document/validation/primitive-value";

export function buildSingleReferenceOptions(
  draftModel: TokenGraphViewModel,
  category: SingleReferenceCategory,
): TokenReferenceOption[] {
  return draftModel.tokenTypes
    .filter((type) => type.category === category && type.kind === "primitive")
    .flatMap((type) =>
      type.values.flatMap((token) =>
        token.value.kind === "single" && !containsCssVariable(token.value.value)
          ? [
              {
                value: token.id,
                label: token.name,
                resolvedValue: token.value.value,
                cssVar: token.cssVar,
              },
            ]
          : [],
      ),
    )
    .sort((a, b) => a.label.localeCompare(b.label));
}
