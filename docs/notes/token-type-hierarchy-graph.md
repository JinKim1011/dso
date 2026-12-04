# Token type hierarchy graph

This document describes the implementation plan for rendering token type hierarchies as React Flow trees. It keeps the graph independent from DB access, staged mutation, and token type editing.

Find relevant reads in:

- [token-graph.ts](../../apps/workbench/features/tokens/model/token/token-graph.ts) for the flat token graph view model
- [map-to-flow.ts](../../apps/workbench/features/tokens/graph/map-to-flow.ts) for the current React Flow adapter
- [tokens-view.tsx](../../apps/workbench/features/tokens/views/tokens-view.tsx) for graph assembly and React Flow configuration
- [token-type-hierarchy.ts](../../packages/contracts/validation/token-type-hierarchy.ts) for hierarchy validation

## Rendering pipeline

The implementation will use the following one-way pipeline:

```text
TokenGraphViewModel
  -> token type forest
  -> node layout
  -> React Flow nodes and edges
```

The layout must accept the complete current model at each render and produce a complete layout again. Token and token type mutations must update `TokenGraphViewModel` and then use the same pipeline. The graph must not retain positions or hierarchy state outside this pipeline.

## Stage 1: Build the token type forest

Add a pure model transformation that converts `TokenGraphViewModel` into a category-scoped hierarchy.

```ts
type TokenTypeForestNode = {
  id: string;
  depth: number;
  type: TokenTypeViewModel;
  children: TokenTypeForestNode[];
};

type TokenTypeForest = {
  category: TokenCategory;
  roots: TokenTypeForestNode[];
};
```

Stage 1 will:

- Use `model.tokenTypes` as the source of truth.
- Filter token types by category.
- Treat `parentTypeId === null` as a root.
- Build children using `parentTypeId`.
- Assign each node a depth.
- Sort roots and siblings by a stable rule, preferably name and ID for deterministic output.
- Reject missing parents, cycles, cross-category parents, and depth-limit violations.

This stage must not read from the DB, mutate staged state, or know about React Flow.

Reuse [validateTokenTypeHierarchy](../../packages/contracts/validation/token-type-hierarchy.ts) for invalid hierarchy cases when the view model has enough project context. The forest builder should surface a clear error for any hierarchy that passes into React Flow conversion without validation.

## Stage 2: Calculate the dynamic layout

Add a pure layout transformation that receives the forest and node size information.

```ts
type RenderedNodeSize = {
  width: number;
  height: number;
};

type TokenTypeLayoutNode = TokenTypeForestNode & {
  width: number;
  height: number;
  subtreeWidth: number;
  x: number;
  y: number;
};
```

Stage 2 will use a post-order tree layout:

1. Assign a fallback width and height to nodes that have not been measured.
2. Calculate each leaf node's width.
3. Calculate each parent subtree's width from its remaining children and sibling gaps.
4. Place sibling subtrees from left to right.
5. Place each parent at the horizontal center of its children.
6. Accumulate depth positions using the tallest node in the previous depth.
7. Place multiple category roots as independent forests.

The layout must not use `tokenIndex * fixedGap` or `categoryIndex * fixedGap` as a final implementation rule. Those formulas cannot recover correctly after node height, token count, child count, or subtree width changes.

For a forest with children, subtree width is calculated as:

```text
subtreeWidth =
  sum(childSubtreeWidths)
  + siblingGap * (childCount - 1)
```

For a leaf, subtree width is the node width. A node with no remaining children therefore has no reserved width left behind after deletion.

The node height must be dynamic. The token type card height grows when its token list grows. The layout should support either:

- an explicit measured height map from React Flow or the DOM, or
- a deterministic fallback height map before measurement completes.

The layout function must remain pure. It can accept a node-size map and return complete coordinates for every node.

```ts
export function layoutTokenTypeForest(
  forest: readonly TokenTypeForest[],
  nodeSizes: ReadonlyMap<string, RenderedNodeSize>,
): TokenTypeLayout[];
```

When model or size changes, the layout function must recalculate the entire forest rather than updating one position locally. This keeps addition, deletion, and height changes symmetric.

The React rendering flow should be:

```text
model change
  -> forest
  -> initial layout
  -> React Flow and custom node render
  -> measured node sizes
  -> layout again
  -> fitView if desired
```

## Stage 3: Adapt layout to React Flow

Replace the category-only and flat type-row logic in [map-to-flow.ts](../../apps/workbench/features/tokens/graph/map-to-flow.ts) with a layout-to-React-Flow adapter.

The adapter will create:

- One category node for each category.
- One token type node for each layout node.
- A category-to-root edge for each root token type.
- A parent-to-child edge for every `parentTypeId` relationship.

```text
Category
  -> root token type
       -> child token type
            -> grandchild token type
```

The adapter must be limited to node, edge, and interactive data conversion. It must not:

- build hierarchy relationships,
- calculate subtree widths,
- calculate positions,
- mutate the staged model,
- change hierarchy through `onConnect`,
- expose DB or staged mutation APIs.

The category and token type custom nodes remain responsible for UI only.

## React Flow integration

[tokens-view.tsx](../../apps/workbench/features/tokens/views/tokens-view.tsx) will assemble the result in three memoized stages:

```ts
const forest = useMemo(
  () => buildTokenTypeForest(filteredModel),
  [filteredModel],
);

const layout = useMemo(
  () => layoutTokenTypeForest(forest, nodeSizes),
  [forest, nodeSizes],
);

const flowBase = useMemo(
  () => mapTokenTypeLayoutToFlow(layout),
  [layout],
);
```

Current rendering behavior should remain:

- nodes are not draggable,
- nodes are not connectable,
- pane drag and node selection behavior stay unchanged,
- zoom and fit-view controls stay unchanged,
- token row selection and token add behavior stay unchanged.

React Flow hierarchy editing and connection handlers are intentionally outside this implementation.

## Dynamic node measurement

Add a separate node-size state in `TokensView` or a small hook. A custom token type node may report only `id`, `width`, and `height` after measurement.

The size map must not be populated from the test environment's synthetic dimensions in production code. Browser measurement is the source of actual dimensions.

Size updates should:

- be emitted only when dimensions actually change,
- recalculate layout through the memoized pipeline,
- avoid a layout loop by not writing equivalent dimensions back to state,
- retain fallback dimensions until real dimensions are available.

React Flow's `fitView` can run after layout or measurement changes. It should not be used as a substitute for layout calculation.

## Verification

Add pure unit tests for each stage:

- one category and one root,
- multiple roots,
- sibling and subtree placement,
- depth greater than one,
- dynamic node heights at different depths,
- token count changes,
- token type addition,
- token type deletion,
- root deletion,
- leaf deletion,
- missing parent,
- cycle,
- cross-category parent,
- category isolation,
- stable order for equivalent node names or IDs.

Do not encode exact DOM measurements in layout unit tests. Pass explicit `RenderedNodeSize` values and verify positions, widths, heights, edges, and stability.

The implementation does not require adding a layout dependency. React Flow provides rendering and interaction primitives, while the project-specific tree and layout calculations remain small, pure, deterministic functions.