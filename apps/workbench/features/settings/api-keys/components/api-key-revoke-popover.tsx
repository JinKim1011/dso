"use client";

import { useRevokeApiKey } from "@/features/settings/api-keys/hooks/use-revoke-api-key";
import { Button, Popover, Text, Toaster } from "@repo/ui";
import type { ReactNode } from "react";

type ApiKeyRevokePopoverProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  apiKeyId: string;
  onRevoked: () => Promise<void>;
  trigger: ReactNode;
};

export function ApiKeyRevokePopover({
  open,
  onOpenChange,
  projectId,
  apiKeyId,
  onRevoked,
  trigger,
}: ApiKeyRevokePopoverProps) {
  const { revoke, revoking } = useRevokeApiKey();

  const handleOpenChange = (nextOpen: boolean) => {
    if (revoking) return;
    onOpenChange(nextOpen);
  };

  const handleRevoke = async () => {
    const revoked = await revoke({ apiKeyId, projectId });

    if (!revoked) {
      Toaster.toast.error("Revoke key failed");
      return;
    }

    try {
      await onRevoked();
      onOpenChange(false);
      Toaster.toast.success("Revoke key successfully");
    } catch {
      Toaster.toast.error("Revoke key failed");
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={handleOpenChange}
      modal
      dismissible={!revoking}
      trigger={trigger}
      placement="bottom-end"
      contentClassName="px-miniPlus pt-miniPlus pb-small w-2xs"
    >
      <section className="gap-miniPlus flex flex-col">
        <header className="flex items-center justify-between">
          <Text as="h2" variant="label-xs">
            Revoke this key?
          </Text>
          <Button
            size="sm"
            variant="void"
            label="CLOSE"
            disabled={revoking}
            onClick={() => onOpenChange(false)}
            className="-mr-micro"
          />
        </header>

        <Text variant="body-xs" className="text-content-secondary">
          Any integration using this API key will stop authenticating immediately. This
          action cannot be undone.
        </Text>

        <div className="flex justify-end">
          <Button
            size="sm"
            label={revoking ? "REVOKING..." : "REVOKE"}
            disabled={revoking}
            overrideBgClass="bg-surface-error hover:bg-surface-error active:bg-surface-error"
            overrideTextColorClass="text-content-error hover:text-content-error active:text-content-error"
            onClick={handleRevoke}
          />
        </div>
      </section>
    </Popover>
  );
}
