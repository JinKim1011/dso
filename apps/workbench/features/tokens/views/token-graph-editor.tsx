"use client";

import { CategoryFlowNode } from "@/features/tokens/components/category/category-flow-node";
import { TokenPanel } from "@/features/tokens/components/token-panel";
import { TokenTypeFlowNode } from "@/features/tokens/components/token-type/token-type-flow-node";
import {
  mapTokenTypeLayoutToFlow,
  type TokenTypeNodeData,
} from "@/features/tokens/graph/map-to-flow";
import {
  buildTokenDisplayModel,
  createTokenDisplayResolver,
} from "@/features/tokens/model/display/token-display";
import type {
  TokenRowUpdate,
  TokenRowViewModel,
} from "@/features/tokens/model/token/token-row";
import type { TokenGraphViewModel } from "@/features/tokens/model/token/token-graph";
import { buildModeOptions } from "@/features/tokens/model/token/token-mode-options";
import { buildSingleReferenceOptions } from "@/features/tokens/model/token/token-reference-options";
import { buildTypographyOptions } from "@/features/tokens/model/token/token-typography-options";
import { buildTokenTypeForest } from "@/features/tokens/model/token/token-type-hierarchy";
import {
  layoutTokenTypeForest,
  type RenderedNodeSize,
} from "@/features/tokens/model/token/token-type-layout";
import { useRowNavigation } from "@/features/tokens/navigation/use-row-navigation";
import { useRowSelection } from "@/features/tokens/navigation/use-row-selection";
import {
  ReactFlow,
  type Node as FlowNode,
  type NodeTypes,
  type ReactFlowInstance,
} from "@xyflow/react";
import type { TokenCategory } from "@/domain/document/enums";
import { useCallback, useMemo, useState } from "react";

type TokenGraphEditorProps = {
  graph: TokenGraphViewModel;
  category: TokenCategory | null;
  disabled?: boolean;
  onAddToken: (tokenTypeId: string) => string;
  onSaveToken: (rowId: string, update: TokenRowUpdate) => void;
  onDeleteToken: (rowId: string) => void;
};

export function TokenGraphEditor({
  graph,
  category,
  disabled = false,
  onAddToken,
  onSaveToken,
  onDeleteToken,
}: TokenGraphEditorProps) {
  const resolveDisplay = useMemo(() => createTokenDisplayResolver(graph), [graph]);
  const displayModel = useMemo(
    () => buildTokenDisplayModel(graph, resolveDisplay),
    [graph, resolveDisplay],
  );
  const filteredModel = useMemo(() => {
    if (!category) return displayModel;

    return {
      ...displayModel,
      categories: displayModel.categories.filter((item) => item.category === category),
      tokenTypes: displayModel.tokenTypes.filter((item) => item.category === category),
    };
  }, [category, displayModel]);

  const [nodeSizes, setNodeSizes] = useState<ReadonlyMap<string, RenderedNodeSize>>(
    new Map(),
  );
  const [flowInstance, setFlowInstance] = useState<ReactFlowInstance | null>(null);

  const reportNodeSize = useCallback((id: string, width: number, height: number) => {
    setNodeSizes((current) => {
      const previous = current.get(id);
      if (!previous || previous.width !== width || previous.height !== height) {
        const next = new Map(current);
        next.set(id, { width, height });
        return next;
      }
      return current;
    });
  }, []);

  const forestResult = useMemo(
    () => buildTokenTypeForest(filteredModel),
    [filteredModel],
  );

  if (!forestResult.ok) {
    throw new Error(
      `Invalid token type hierarchy: ${forestResult.errors.map((error) => error.code).join(", ")}`,
    );
  }

  const layout = useMemo(
    () => layoutTokenTypeForest(forestResult.forests, nodeSizes),
    [forestResult, nodeSizes],
  );
  const flowBase = useMemo(() => mapTokenTypeLayoutToFlow(layout), [layout]);

  const rows = useMemo<TokenRowViewModel[]>(
    () =>
      filteredModel.tokenTypes.flatMap((tokenType) =>
        tokenType.values.map((value) => ({
          id: value.id,
          name: value.name,
          cssVar: value.cssVar,
          description: value.description,
          meta: value.meta,
          preview: value.preview,
          category: tokenType.category,
          kind: tokenType.kind,
          tokenTypeId: tokenType.id,
          value,
        })),
      ),
    [filteredModel],
  );

  const rowById = useMemo(() => new Map(rows.map((row) => [row.id, row])), [rows]);
  const { selectedRowId, toggleRowSelection, clearSelection } = useRowSelection({
    resetTrigger: category,
  });
  const { hasPreviousRow, hasNextRow, selectPreviousRow, selectNextRow } =
    useRowNavigation({
      rows,
      selectedRowId,
      onSelectRow: toggleRowSelection,
    });

  const selectedRow =
    selectedRowId === null ? null : (rowById.get(selectedRowId) ?? null);

  const nodeTypes = useMemo<NodeTypes>(
    () => ({ category: CategoryFlowNode, tokenType: TokenTypeFlowNode }),
    [],
  );
  const nodes = useMemo<FlowNode[]>(
    () =>
      flowBase.nodes.map((node) => {
        if (node.type !== "tokenType") return node;

        return {
          ...node,
          data: {
            ...(node.data as TokenTypeNodeData),
            selectedRowId,
            onSelectRow: toggleRowSelection,
            onAddToken: (tokenTypeId: string) => {
              const tokenId = onAddToken(tokenTypeId);
              toggleRowSelection(tokenId);
            },
            addDisabled: disabled,
            onSizeChange: reportNodeSize,
          },
        };
      }),
    [
      flowBase.nodes,
      selectedRowId,
      toggleRowSelection,
      onAddToken,
      disabled,
      reportNodeSize,
    ],
  );

  const typographyOptions = useMemo(() => buildTypographyOptions(graph), [graph]);
  const modeOptions = useMemo(
    () => [...buildModeOptions(graph, "color"), ...buildModeOptions(graph, "shadow")],
    [graph],
  );
  const singleReferenceOptions = useMemo(
    () => [
      ...buildSingleReferenceOptions(graph, "spacing"),
      ...buildSingleReferenceOptions(graph, "radius"),
      ...buildSingleReferenceOptions(graph, "motion"),
    ],
    [graph],
  );

  return (
    <div className="bg-dot-pattern rounded-mini border-stroke-secondary relative flex h-full w-full overflow-hidden border">
      <ReactFlow
        className="h-full w-full"
        nodes={nodes}
        edges={flowBase.edges}
        nodeTypes={nodeTypes}
        minZoom={0.5}
        maxZoom={1}
        zoomOnScroll={false}
        zoomOnPinch
        zoomOnDoubleClick={false}
        panOnDrag={false}
        panOnScroll
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable
        onInit={setFlowInstance}
        onPaneClick={clearSelection}
        fitView
      />
      <TokenPanel
        selectedRow={selectedRow}
        hasNextRow={hasNextRow}
        hasPreviousRow={hasPreviousRow}
        flowInstance={flowInstance}
        draftModel={graph}
        typographyOptions={typographyOptions}
        modeOptions={modeOptions}
        singleReferenceOptions={singleReferenceOptions}
        resolveDisplay={resolveDisplay}
        selectPreviousRow={selectPreviousRow}
        selectNextRow={selectNextRow}
        handleSaveRow={onSaveToken}
        clearSelection={clearSelection}
        onDelete={onDeleteToken}
      />
    </div>
  );
}
