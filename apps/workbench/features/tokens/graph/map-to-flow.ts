import type { TokenGraphViewModel } from "@/features/tokens/model/token/token-graph";
import type { TokenTypeLayout } from "@/features/tokens/model/token/token-type-layout";
import type { BuiltInEdge, Node } from "@xyflow/react";

type CategoryNodeData = {
  label: string;
};

type FlowGraph = {
  nodes: FlowNode[];
  edges: BuiltInEdge[];
};

export type TokenTypeNodeData = {
  label: string;
  kind: TokenGraphViewModel["tokenTypes"][number]["kind"];
  values: TokenGraphViewModel["tokenTypes"][number]["values"];
};

export type FlowNode =
  Node<CategoryNodeData, "category"> | Node<TokenTypeNodeData, "tokenType">;

export function mapTokenTypeLayoutToFlow(layout: TokenTypeLayout): FlowGraph {
  const nodes: FlowNode[] = [];
  const edges: BuiltInEdge[] = [];

  for (const category of layout.categories) {
    nodes.push({
      id: category.id,
      type: "category",
      origin: [0.5, 0],
      position: { x: category.x, y: category.y },
      data: { label: category.category },
    });
  }

  for (const forest of layout.forests) {
    for (const root of forest.roots) {
      edges.push({
        id: `edge:category:${forest.category}->${root.id}`,
        source: `category:${forest.category}`,
        target: root.id,
        type: "smoothstep",
        pathOptions: {
          borderRadius: 20,
          offset: 0,
          stepPosition: 0.33,
        },
      });
    }
  }

  for (const node of layout.nodes) {
    nodes.push({
      id: node.id,
      type: "tokenType",
      position: { x: node.x, y: node.y },
      data: {
        label: node.type.type,
        kind: node.type.kind,
        values: node.type.values,
      },
    });

    if (node.parentTypeId !== null) {
      edges.push({
        id: `edge:${node.parentTypeId}->${node.id}`,
        source: node.parentTypeId,
        target: node.id,
        type: "smoothstep",
        pathOptions: {
          borderRadius: 20,
          offset: 0,
          stepPosition: 0.33,
        },
      });
    }
  }

  return { nodes, edges };
}
