import type {
  TokenGraphViewModel,
  TokenReferenceOption,
} from "@/features/tokens/model/token/token-graph";
import type { TokenCategory } from "@/domain/document/enums";
import { containsCssVariable } from "@/domain/document/validation/primitive-value";

type ModeCategory = Extract<TokenCategory, "color" | "shadow">;

export function buildModeOptions(
  draftModel: TokenGraphViewModel,
  category: ModeCategory,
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
