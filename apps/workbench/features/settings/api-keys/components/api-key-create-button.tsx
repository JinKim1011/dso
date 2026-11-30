"use client";

import { ApiKeyCreatePopover } from "@/features/settings/api-keys/components/api-key-create-popover";
import { Cross2Icon, PlusIcon } from "@radix-ui/react-icons";
import { Button } from "@repo/ui";
import { useState } from "react";

type ApiKeyCreateButtonProps = {
  projectId: string;
  onCreated: () => Promise<void>;
};

export function ApiKeyCreateButton({ projectId, onCreated }: ApiKeyCreateButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <ApiKeyCreatePopover
      open={open}
      onOpenChange={setOpen}
      projectId={projectId}
      onCreated={onCreated}
      trigger={
        <Button
          size="md"
          variant="outlined"
          label="CREATE API KEY"
          rightIcon={open ? Cross2Icon : PlusIcon}
        />
      }
    />
  );
}
