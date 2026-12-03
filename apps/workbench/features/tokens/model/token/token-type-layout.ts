import type {
  TokenTypeForest,
  TokenTypeForestNode,
} from "@/features/tokens/model/token/token-type-hierarchy";
import type { TokenCategory } from "@repo/contracts/validation/enum";

export type RenderedNodeSize = {
  width: number;
  height: number;
};

export type TokenTypeLayoutNode = {
  id: string;
  parentTypeId: string | null;
  depth: number;
  type: TokenTypeForestNode["type"];
  width: number;
  height: number;
  subtreeWidth: number;
  x: number;
  y: number;
  children: TokenTypeLayoutNode[];
};

export type TokenTypeLayoutCategory = {
  id: string;
  category: TokenCategory;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type TokenTypeLayoutForest = {
  category: TokenCategory;
  width: number;
  height: number;
  roots: TokenTypeLayoutNode[];
};

export type TokenTypeLayout = {
  width: number;
  height: number;
  categories: TokenTypeLayoutCategory[];
  forests: TokenTypeLayoutForest[];
  nodes: TokenTypeLayoutNode[];
};

export type TokenTypeLayoutOptions = {
  fallbackNodeWidth?: number;
  fallbackNodeHeight?: number;
  fallbackTokenHeight?: number;
  siblingGap?: number;
  depthGap?: number;
  categoryHeaderHeight?: number;
  categoryContentGap?: number;
  categoryGap?: number;
};

export const DEFAULT_TOKEN_TYPE_LAYOUT_OPTIONS = {
  fallbackNodeWidth: 320,
  fallbackNodeHeight: 160,
  fallbackTokenHeight: 56,
  siblingGap: 24,
  depthGap: 180,
  categoryHeaderHeight: 40,
  categoryContentGap: 80,
  categoryGap: 80,
} satisfies Required<TokenTypeLayoutOptions>;

function normalizeSize(
  size: RenderedNodeSize | undefined,
  fallbackSize: RenderedNodeSize,
): RenderedNodeSize {
  if (
    size &&
    Number.isFinite(size.width) &&
    Number.isFinite(size.height) &&
    size.width > 0 &&
    size.height > 0
  ) {
    return size;
  }

  return fallbackSize;
}

function flattenNodes(nodes: readonly TokenTypeLayoutNode[]): TokenTypeLayoutNode[] {
  return nodes.flatMap((node) => [node, ...flattenNodes(node.children)]);
}

function getFallbackNodeSize(
  node: TokenTypeForestNode,
  options: Required<TokenTypeLayoutOptions>,
): RenderedNodeSize {
  return {
    width: options.fallbackNodeWidth,
    height:
      options.fallbackNodeHeight +
      Math.max(0, node.type.values.length) * options.fallbackTokenHeight,
  };
}

export function layoutTokenTypeForest(
  forests: readonly TokenTypeForest[],
  nodeSizes: ReadonlyMap<string, RenderedNodeSize>,
  options: TokenTypeLayoutOptions = {},
): TokenTypeLayout {
  const resolvedOptions = {
    ...DEFAULT_TOKEN_TYPE_LAYOUT_OPTIONS,
    ...options,
  } satisfies Required<TokenTypeLayoutOptions>;

  const layoutCategories: TokenTypeLayoutCategory[] = [];
  const layoutForests: TokenTypeLayoutForest[] = [];
  const layoutNodes: TokenTypeLayoutNode[] = [];

  let categoryTop = 0;
  let layoutWidth = 0;

  for (const forest of forests) {
    const depthMaxHeight = new Map<number, number>();

    function buildLayoutNode(node: TokenTypeForestNode): TokenTypeLayoutNode {
      const fallbackSize = getFallbackNodeSize(node, resolvedOptions);
      const size = normalizeSize(nodeSizes.get(node.id), fallbackSize);
      const children = node.children.map(buildLayoutNode);

      depthMaxHeight.set(
        node.depth,
        Math.max(depthMaxHeight.get(node.depth) ?? 0, size.height),
      );

      return {
        id: node.id,
        parentTypeId: node.type.parentTypeId,
        depth: node.depth,
        type: node.type,
        width: size.width,
        height: size.height,
        subtreeWidth: 0,
        x: 0,
        y: 0,
        children,
      };
    }

    function calculateSubtreeWidth(node: TokenTypeLayoutNode): number {
      if (node.children.length === 0) {
        node.subtreeWidth = node.width;
        return node.subtreeWidth;
      }

      const childrenWidth =
        node.children.reduce(
          (width, child) => width + calculateSubtreeWidth(child),
          0,
        ) +
        resolvedOptions.siblingGap * (node.children.length - 1);

      node.subtreeWidth = Math.max(node.width, childrenWidth);
      return node.subtreeWidth;
    }

    const roots = forest.roots.map(buildLayoutNode);

    const forestWidth =
      roots.reduce((width, root) => width + calculateSubtreeWidth(root), 0) +
      resolvedOptions.siblingGap * Math.max(0, roots.length - 1);

    const depthY = new Map<number, number>();
    let nextDepthY = 0;

    for (const depth of [...depthMaxHeight.keys()].sort((left, right) => left - right)) {
      depthY.set(depth, nextDepthY);
      nextDepthY +=
        (depthMaxHeight.get(depth) ?? 0) + resolvedOptions.depthGap;
    }

    function placeNode(
      node: TokenTypeLayoutNode,
      left: number,
      top: number,
    ): void {
      node.x = left + (node.subtreeWidth - node.width) / 2;
      node.y = top + (depthY.get(node.depth) ?? 0);

      if (node.children.length === 0) return;

      const childrenWidth =
        node.children.reduce((width, child) => width + child.subtreeWidth, 0) +
        resolvedOptions.siblingGap * (node.children.length - 1);
      let childLeft = left + (node.subtreeWidth - childrenWidth) / 2;

      for (const child of node.children) {
        placeNode(child, childLeft, top);
        childLeft += child.subtreeWidth + resolvedOptions.siblingGap;
      }
    }

    let rootLeft = roots.length === 0 ? 0 : -forestWidth / 2;

    for (const root of roots) {
      placeNode(root, rootLeft, 0);
      rootLeft += root.subtreeWidth + resolvedOptions.siblingGap;
    }

    const forestHeight =
      roots.length === 0
        ? 0
        : Math.max(
            ...roots
              .flatMap((root) => flattenNodes([root]))
              .map(
                (node) =>
                  (depthY.get(node.depth) ?? 0) + node.height,
              ),
          );

    const categoryContentTop =
      resolvedOptions.categoryHeaderHeight +
      resolvedOptions.categoryContentGap;
    const categoryHeight =
      roots.length === 0
        ? resolvedOptions.categoryHeaderHeight
        : categoryContentTop + forestHeight;

    for (const root of roots) {
      for (const node of flattenNodes([root])) {
        node.y += categoryTop + categoryContentTop;
      }
    }

    layoutCategories.push({
      id: `category:${forest.category}`,
      category: forest.category,
      x: 0,
      y: categoryTop,
      width: forestWidth,
      height: resolvedOptions.categoryHeaderHeight,
    });

    layoutForests.push({
      category: forest.category,
      width: forestWidth,
      height: forestHeight,
      roots,
    });
    layoutNodes.push(...roots.flatMap((root) => flattenNodes([root])));

    layoutWidth = Math.max(layoutWidth, forestWidth);
    categoryTop += categoryHeight + resolvedOptions.categoryGap;
  }

  return {
    width: layoutWidth,
    height: Math.max(0, categoryTop - resolvedOptions.categoryGap),
    categories: layoutCategories,
    forests: layoutForests,
    nodes: layoutNodes,
  };
}
