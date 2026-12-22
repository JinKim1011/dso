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
import { TokenRowViewModel } from "@/features/tokens/model/token/token-row";
import { useRowNavigation } from "@/features/tokens/navigation/use-row-navigation";
import { useRowSelection } from "@/features/tokens/navigation/use-row-selection";
import { buildModeOptions } from "@/features/tokens/model/token/token-mode-options";
import { buildSingleReferenceOptions } from "@/features/tokens/model/token/token-reference-options";
import { buildTypographyOptions } from "@/features/tokens/model/token/token-typography-options";
import { buildTokenTypeForest } from "@/features/tokens/model/token/token-type-hierarchy";
import {
  layoutTokenTypeForest,
  type RenderedNodeSize,
} from "@/features/tokens/model/token/token-type-layout";
import { useStagedContext } from "@/features/tokens/state/staged-state";
import {
  ReactFlow,
  type Node as FlowNode,
  type NodeTypes,
  type ReactFlowInstance,
} from "@xyflow/react";
import { useCallback, useMemo, useState } from "react";

type InteractiveTokenTypeData = TokenTypeNodeData & {
  selectedRowId: string | null;
  onSelectRow: (rowId: string) => void;
  onAddToken: (tokenTypeId: string) => void;
  addDisabled: boolean;
  onSizeChange: (id: string, width: number, height: number) => void;
};

type TokensViewProps = {
  category?: "typography" | "spacing" | "color" | "motion" | "radius" | "shadow";
};

export function TokensView({ category }: TokensViewProps) {
  const { draftModel, updateRow, addToken, deleteToken, isApplying, outcomeUnknown } =
    useStagedContext();

  const resolveDisplay = useMemo(
    () => createTokenDisplayResolver(draftModel),
    [draftModel],
  );
  const displayModel = useMemo(
    () => buildTokenDisplayModel(draftModel, resolveDisplay),
    [draftModel, resolveDisplay],
  );

  const filteredModel = useMemo(() => {
    if (!category) return displayModel;

    return {
      ...displayModel,
      categories: displayModel.categories.filter((c) => c.category === category),
      tokenTypes: displayModel.tokenTypes.filter((t) => t.category === category),
    };
  }, [displayModel, category]);

  const [nodeSizes, setNodeSizes] = useState<
    ReadonlyMap<string, RenderedNodeSize>
  >(new Map());

  const reportNodeSize = useCallback(
    (id: string, width: number, height: number) => {
      setNodeSizes((current) => {
        const previous = current.get(id);
        if (previous?.width === width && previous.height === height) {
          return current;
        }

        const next = new Map(current);
        next.set(id, { width, height });
        return next;
      });
    },
    [],
  );

  const forestResult = useMemo(
    () => buildTokenTypeForest(filteredModel),
    [filteredModel],
  );

  const layout = useMemo(() => {
    if (!forestResult.ok) {
      throw new Error(
        `Invalid token type hierarchy: ${forestResult.errors
          .map((error) => error.code)
          .join(", ")}`,
      );
    }

    return layoutTokenTypeForest(forestResult.forests, nodeSizes);
  }, [forestResult, nodeSizes]);

  const flowBase = useMemo(
    () => mapTokenTypeLayoutToFlow(layout),
    [layout],
  );

  const rows = useMemo<TokenRowViewModel[]>(() => {
    return displayModel.tokenTypes
      .filter((type) => !category || type.category === category)
      .flatMap((tokenType) =>
        tokenType.values.map((valueItem) => ({
          id: valueItem.id,
          name: valueItem.name,
          cssVar: valueItem.cssVar,
          meta: valueItem.meta,
          preview: valueItem.preview,
          category: tokenType.category,
          kind: tokenType.kind,
          tokenTypeId: tokenType.id,
          value: valueItem,
        })),
      );
  }, [displayModel, category]);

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

  const [flowInstance, setFlowInstance] = useState<ReactFlowInstance | null>(null);

  const selectedRow = useMemo(
    () => (selectedRowId === null ? null : (rowById.get(selectedRowId) ?? null)),
    [rowById, selectedRowId],
  );

  const nodeTypes = useMemo<NodeTypes>(
    () => ({
      category: CategoryFlowNode,
      tokenType: TokenTypeFlowNode,
    }),
    [],
  );
  const nodes = useMemo<FlowNode[]>(() => {
    return flowBase.nodes.map((node) => {
      if (node.type !== "tokenType") return node;

      return {
        ...node,
        data: {
          ...(node.data as TokenTypeNodeData),
          selectedRowId,
          onSelectRow: toggleRowSelection,
          onAddToken: (tokenTypeId) => {
            const tokenId = addToken(tokenTypeId);

            toggleRowSelection(tokenId);
          },
          addDisabled: isApplying || outcomeUnknown,
          onSizeChange: reportNodeSize,
        } satisfies InteractiveTokenTypeData,
      };
    });
  }, [
    flowBase.nodes,
    selectedRowId,
    toggleRowSelection,
    addToken,
    isApplying,
    outcomeUnknown,
    reportNodeSize,
  ]);

  const typographyOptions = useMemo(
    () => buildTypographyOptions(draftModel),
    [draftModel],
  );
  const colorOptions = useMemo(() => buildModeOptions(draftModel, "color"), [draftModel]);
  const shadowOptions = useMemo(
    () => buildModeOptions(draftModel, "shadow"),
    [draftModel],
  );
  const spacingOptions = useMemo(
    () => buildSingleReferenceOptions(draftModel, "spacing"),
    [draftModel],
  );
  const radiusOptions = useMemo(
    () => buildSingleReferenceOptions(draftModel, "radius"),
    [draftModel],
  );
  const motionOptions = useMemo(
    () => buildSingleReferenceOptions(draftModel, "motion"),
    [draftModel],
  );

  const modeOptions =
    selectedRow?.category === "color"
      ? colorOptions
      : selectedRow?.category === "shadow"
        ? shadowOptions
        : [];

  const singleReferenceOptions =
    selectedRow?.category === "spacing"
      ? spacingOptions
      : selectedRow?.category === "radius"
        ? radiusOptions
        : selectedRow?.category === "motion"
          ? motionOptions
          : [];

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
        zoomOnPinch={true}
        zoomOnDoubleClick={false}
        panOnDrag={false}
        panOnScroll={true}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={true}
        onInit={setFlowInstance}
        onPaneClick={clearSelection}
        fitView
      />
      <TokenPanel
        selectedRow={selectedRow}
        hasNextRow={hasNextRow}
        hasPreviousRow={hasPreviousRow}
        flowInstance={flowInstance}
        draftModel={draftModel}
        typographyOptions={typographyOptions}
        modeOptions={modeOptions}
        singleReferenceOptions={singleReferenceOptions}
        resolveDisplay={resolveDisplay}
        selectPreviousRow={selectPreviousRow}
        selectNextRow={selectNextRow}
        handleSaveRow={(rowId, update) => {
          updateRow(rowId, update);
          clearSelection();
        }}
        clearSelection={clearSelection}
        onDelete={(rowId) => {
          deleteToken(rowId);
          clearSelection();
        }}
      />
    </div>
  );
}
