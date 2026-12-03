"use client";

import { TokenTypeSourceHandle } from "@/features/tokens/components/react-flow/token-type-source-handle";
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
        isConnectable={false}
        style={{
          width: 12,
          height: 4,
          border: "none",
          borderRadius: 0,
          background: "var(--bg-accentStrong)",
          clipPath: "polygon(0 0, 50% 100%, 100% 0, 100% 40%, 50% 70%, 0 40%)",
          pointerEvents: "none",
        }}
      />
      <TokenTypeSourceHandle tokenTypeId={id} />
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
