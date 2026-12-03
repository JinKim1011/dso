"use client";

import { TokenTypeNode } from "@/features/tokens/components/token-type/token-type-node";
import type { TokenGraphViewModel } from "@/features/tokens/model/token/token-graph";
import type { TokenKind } from "@repo/contracts/validation/enum";
import { Handle, Node, Position, type NodeProps } from "@xyflow/react";

type TokenTypeFlowData = {
  label: string;
  kind: TokenKind;
  values: TokenGraphViewModel["tokenTypes"][number]["values"];
  selectedRowId: string | null;
  onSelectRow: (rowId: string) => void;
  onAddToken: (tokenTypeId: string) => void;
  addDisabled: boolean;
};

type TokenTypeFlowNodeProps = Node<TokenTypeFlowData>;

export function TokenTypeFlowNode({ id, data }: NodeProps<TokenTypeFlowNodeProps>) {
  return (
    <div className="overflow-visible">
      <Handle
        type="target"
        position={Position.Top}
        style={{
          width: 6,
          height: 6,
          borderRadius: 0,
          border: "none",
          background: "var(--bg-accentStrong)",
        }}
      />
      <TokenTypeNode
        group={{ id, type: data.label, kind: data.kind, values: data.values }}
        selectedRowId={data.selectedRowId}
        onSelectRow={data.onSelectRow}
        onAddToken={data.onAddToken}
        disabled={data.addDisabled}
      />
    </div>
  );
}
