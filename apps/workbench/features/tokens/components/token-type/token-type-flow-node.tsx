"use client";

import { TokenTypeNode } from "@/features/tokens/components/token-type/token-type-node";
import type { TokenGraphViewModel } from "@/features/tokens/model/token/token-graph";
import type { TokenKind } from "@repo/contracts/validation/enum";
import { Handle, Node, Position, type NodeProps } from "@xyflow/react";
import { useEffect, useRef } from "react";

type TokenTypeFlowData = {
  label: string;
  kind: TokenKind;
  values: TokenGraphViewModel["tokenTypes"][number]["values"];
  selectedRowId: string | null;
  onSelectRow: (rowId: string) => void;
  onAddToken: (tokenTypeId: string) => void;
  addDisabled: boolean;
  onSizeChange?: (id: string, width: number, height: number) => void;
};

type TokenTypeFlowNodeProps = Node<TokenTypeFlowData>;

export function TokenTypeFlowNode({ id, data }: NodeProps<TokenTypeFlowNodeProps>) {
  const nodeRef = useRef<HTMLDivElement>(null);
  const onSizeChange = data.onSizeChange;

  useEffect(() => {
    const element = nodeRef.current;
    if (!element) return;

    const reportSize = (width: number, height: number) => {
      onSizeChange?.(id, width, height);
    };

    const bounds = element.getBoundingClientRect();
    reportSize(bounds.width, bounds.height);

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;

      reportSize(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(element);

    return () => observer.disconnect();
  }, [id, onSizeChange]);

  return (
    <div ref={nodeRef} className="overflow-visible">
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
      <Handle
        type="source"
        position={Position.Bottom}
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
