"use client";

import { TokenDeletePopover } from "@/features/tokens/components/form/token-delete-popover";
import { TrashIcon } from "@radix-ui/react-icons";
import { Button, Tooltip } from "@repo/ui";
import { useState } from "react";

type TokenDeleteButtonProps = {
  rowId: string;
  name: string;
  impactCount?: number;
  onDelete: (rowId: string) => void;
};

export function TokenDeleteButton({
  rowId,
  name,
  impactCount = 0,
  onDelete,
}: TokenDeleteButtonProps) {
  const [open, setOpen] = useState(false);
  const label = `Delete token: ${name}`;

  const trigger = (
    <Tooltip content="DELETE TOKEN">
      <Button
        size="sm"
        variant="void"
        iconOnly
        label={label}
        aria-label={label}
        leftIcon={TrashIcon}
        overrideTextColorClass="text-content-secondary hover:text-content-error active:text-content-error"
        onClick={impactCount > 0 ? () => setOpen(true) : () => onDelete(rowId)}
      />
    </Tooltip>
  );

  if (impactCount === 0) return trigger;

  return (
    <TokenDeletePopover
      open={open}
      onOpenChange={setOpen}
      onDelete={() => onDelete(rowId)}
      trigger={trigger}
      tokenName={name}
      impactCount={impactCount}
    />
  );
}
