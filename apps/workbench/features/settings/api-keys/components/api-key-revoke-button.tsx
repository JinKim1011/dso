"use client";

import { ApiKeyRevokePopover } from "@/features/settings/api-keys/components/api-key-revoke-popover";
import { TrashIcon } from "@radix-ui/react-icons";
import { Button, Tooltip } from "@repo/ui";
import { useState } from "react";

type ApiKeyRevokeButtonProps = {
  projectId: string;
  apiKeyId: string;
  apiKeyName: string;
  onRevoked: () => Promise<void>;
};

export function ApiKeyRevokeButton({
  projectId,
  apiKeyId,
  apiKeyName,
  onRevoked,
}: ApiKeyRevokeButtonProps) {
  const [open, setOpen] = useState(false);
  const label = `Revoke key: ${apiKeyName}`;

  return (
    <ApiKeyRevokePopover
      open={open}
      onOpenChange={setOpen}
      projectId={projectId}
      apiKeyId={apiKeyId}
      onRevoked={onRevoked}
      trigger={
        <Tooltip content="Revoke key">
          <Button
            size="sm"
            variant="void"
            iconOnly
            label={label}
            aria-label={label}
            leftIcon={TrashIcon}
            overrideTextColorClass="text-content-secondary hover:text-content-error active:text-content-error"
          />
        </Tooltip>
      }
    />
  );
}
