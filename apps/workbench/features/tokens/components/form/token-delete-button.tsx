"use client";

import { TokenDeletePopover } from "@/features/tokens/components/form/token-delete-popover";
import { useStagedContext } from "@/features/tokens/state/staged-context";
import { TrashIcon } from "@radix-ui/react-icons";
import { TokenKind } from "@repo/contracts/validation/enum";
import { Button, Toaster, Tooltip } from "@repo/ui";
import { useMemo, useState } from "react";

type TokenDeleteButtonProps = {
  rowId: string;
  name: string;
  kind: TokenKind;
  onDeleted?: () => void | Promise<void>;
};

export function TokenDeleteButton({
  rowId,
  name,
  kind,
  onDeleted,
}: TokenDeleteButtonProps) {
  const { draftModel, deleteToken, isApplying, outcomeUnknown } = useStagedContext();
  const [open, setOpen] = useState(false);

  const label = `Delete token: ${name}`;

  const impactCount = useMemo(
    () =>
      draftModel.tokenTypes.reduce(
        (count, tokenType) =>
          count +
          tokenType.values.reduce(
            (total, row) =>
              total +
              Object.values(row.references ?? {}).filter((targetId) => targetId === rowId)
                .length,
            0,
          ),
        0,
      ),
    [draftModel, rowId],
  );
  const shouldShowDeletePopover = kind === "primitive" && impactCount > 0;

  const handleDeleted = async () => {
    deleteToken(rowId);

    await onDeleted?.();
  };

  const handleDelete = async () => {
    try {
      await handleDeleted();

      Toaster.toast.success(`"${name}" is deleted.`);
    } catch {
      Toaster.toast.error(`Could not deletion "${name}".`);
    }
  };

  const trigger = (
    <Tooltip content="DELETE TOKEN">
      <Button
        size="sm"
        variant="void"
        iconOnly
        label={label}
        aria-label={label}
        leftIcon={TrashIcon}
        disabled={isApplying || outcomeUnknown}
        overrideTextColorClass="text-content-secondary hover:text-content-error active:text-content-error"
        onClick={!shouldShowDeletePopover ? handleDelete : undefined}
      />
    </Tooltip>
  );

  if (!shouldShowDeletePopover) {
    return trigger;
  }

  return (
    <TokenDeletePopover
      open={open}
      onOpenChange={setOpen}
      onDelete={handleDeleted}
      tokenName={name}
      impactCount={impactCount}
      trigger={trigger}
    />
  );
}
