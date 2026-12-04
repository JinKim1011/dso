"use client";

import { RiGitMergeLine } from "@remixicon/react";
import { Button, Toaster, Tooltip } from "@repo/ui";
import { Handle, Position } from "@xyflow/react";
import { useState } from "react";

type TokenTypeSourceHandleProps = {
  tokenTypeId: string;
  onAddChildTokenType?: (parentTypeId: string) => void;
};

export function TokenTypeSourceHandle({
  tokenTypeId,
  onAddChildTokenType,
}: TokenTypeSourceHandleProps) {
  const [hovered, setHovered] = useState(false);

  const handleAddChildTokenType = () => {
    if (onAddChildTokenType) {
      onAddChildTokenType(tokenTypeId);
      return;
    }

    Toaster.toast.success("ADD CHILD TOKEN TYPE");
  };

  return (
    <Handle
      type="source"
      position={Position.Bottom}
      style={{
        width: 6,
        height: 6,
        bottom: 0,
        border: "none",
        background: "transparent",
      }}
    >
      <span
        className="absolute top-1/2 left-1/2 size-10 -translate-x-1/2 -translate-y-1/2"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {hovered ? (
          <span className="absolute inset-0 flex items-center justify-center">
            <Tooltip content="ADD CHILD GROUP" placement="bottom">
              <Button
                type="button"
                size="sm"
                variant="fill"
                iconOnly
                aria-label="add child token type"
                leftIcon={RiGitMergeLine}
                onClick={handleAddChildTokenType}
                overrideBgClass="bg-surface-accentStrong hover:bg-surface-accentStrong active:bg-surface-accentStrong"
                overrideTextColorClass="text-content-primary hover:text-content-primary active:text-content-primary"
              />
            </Tooltip>
          </span>
        ) : (
          <span
            aria-hidden
            className="absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2"
            style={{ background: "var(--bg-accentStrong)" }}
          />
        )}
      </span>
    </Handle>
  );
}
