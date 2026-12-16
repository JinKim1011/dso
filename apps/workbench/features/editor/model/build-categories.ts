import type {
  CategoryViewModel,
  TokenTypeViewModel,
} from "@/features/tokens/model/token/token-graph";
import type { TokenCategory } from "@repo/contracts/validation/enum";

export const CATEGORY_ORDER = [
  "color",
  "typography",
  "spacing",
  "radius",
  "shadow",
  "motion",
] as const;

export function buildCategories(tokenTypes: TokenTypeViewModel[]): CategoryViewModel[] {
  const rank = new Map(CATEGORY_ORDER.map((category, index) => [category, index]));
  const categoryMap = new Map<TokenCategory, string[]>();

  for (const tokenType of tokenTypes) {
    const ids = categoryMap.get(tokenType.category) ?? [];
    ids.push(tokenType.id);
    categoryMap.set(tokenType.category, ids);
  }

  const categories: CategoryViewModel[] = [...categoryMap.entries()].map(
    ([category, tokenTypeIds]) => ({
      id: `category:${category}`,
      category,
      tokenTypeIds: [...tokenTypeIds].sort(),
    }),
  );

  return categories.sort((left, right) => {
    const leftRank = rank.get(left.category);
    const rightRank = rank.get(right.category);

    if (leftRank !== undefined && rightRank !== undefined) {
      return leftRank - rightRank;
    }
    if (leftRank !== undefined) return -1;
    if (rightRank !== undefined) return 1;

    return left.category.localeCompare(right.category);
  });
}
