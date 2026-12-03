"use client";

import { TokenKind } from "@repo/contracts/validation/enum";
import { Button, Popover, Text, Toaster } from "@repo/ui";
import type { ReactNode } from "react";
import { useState } from "react";

type TokenDeletePopoverProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete: () => void | Promise<void>;
  trigger: ReactNode;
  tokenName: string;
  tokenKind: TokenKind;
  impactCount: number;
};

export function TokenDeletePopover({
  open,
  onOpenChange,
  onDelete,
  trigger,
  tokenName,
  tokenKind,
  impactCount,
}: TokenDeletePopoverProps) {
  const [deleting, setDeleting] = useState(false);

  const handleOpenChange = (nextOpen: boolean) => {
    if (deleting) return;

    onOpenChange(nextOpen);
  };

  const handleDelete = async () => {
    setDeleting(true);

    try {
      await onDelete();

      onOpenChange(false);

      Toaster.toast.success(`"${tokenName}" is staged for deletion.`);
    } catch {
      Toaster.toast.error(`Could not stage deletion for "${tokenName}".`);
    } finally {
      setDeleting(false);
    }
  };

  const hasImpacts = tokenKind === "primitive" && impactCount > 0;

  const description = hasImpacts
    ? `Deleting this primitive token will unset its ${impactCount} connected semantic references.`
    : "You can undo this from Staged changes before you publish.";

  return (
    <Popover
      open={open}
      onOpenChange={handleOpenChange}
      modal
      dismissible={!deleting}
      trigger={trigger}
      placement="bottom-end"
      contentClassName="px-miniPlus pt-miniPlus pb-small w-2xs"
    >
      <section className="gap-miniPlus flex flex-col">
        <header className="flex items-center justify-between">
          <Text as="h2" variant="label-xs">
            Delete this token?
          </Text>
          <Button
            size="sm"
            variant="void"
            label="CLOSE"
            disabled={deleting}
            onClick={() => onOpenChange(false)}
            className="-mr-micro"
          />
        </header>

        <div className="gap-mini flex flex-col">
          <Text variant="body-xs" className="text-content-secondary">
            {description}
          </Text>
        </div>

        <div className="flex justify-end">
          <Button
            size="sm"
            label={deleting ? "DELETING..." : "DELETE"}
            disabled={deleting}
            overrideBgClass="bg-surface-error hover:bg-surface-error active:bg-surface-error"
            overrideTextColorClass="text-content-error hover:text-content-error active:text-content-error"
            onClick={handleDelete}
          />
        </div>
      </section>
    </Popover>
  );
}
