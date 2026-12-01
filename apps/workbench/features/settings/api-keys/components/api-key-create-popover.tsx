"use client";

import { ApiKeyCreateForm } from "@/features/settings/api-keys/components/api-key-create-form";
import { ApiKeyCreatedContent } from "@/features/settings/api-keys/components/api-key-created-content";
import { useCreateApiKey } from "@/features/settings/api-keys/hooks/use-create-api-key";
import { Popover, Toaster } from "@repo/ui";
import type { ReactNode } from "react";
import { useState } from "react";

type ApiKeyCreatePopoverProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  onCreated: () => Promise<void>;
  trigger: ReactNode;
};

type CreatePopoverState =
  { step: "form"; name: string } | { step: "success"; credential: string };

async function copyToClipboard(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);

    return true;
  } catch {
    return false;
  }
}

export function ApiKeyCreatePopover({
  open,
  onOpenChange,
  projectId,
  onCreated,
  trigger,
}: ApiKeyCreatePopoverProps) {
  const [state, setState] = useState<CreatePopoverState>({
    step: "form",
    name: "",
  });

  const { create, submitting, error, clearError } = useCreateApiKey(projectId);

  const credential = state.step === "success" ? state.credential : null;

  const handleOpenChange = (nextOpen: boolean) => {
    if (credential && !nextOpen) return;

    onOpenChange(nextOpen);

    if (!nextOpen) {
      setState({ step: "form", name: "" });

      clearError();
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (state.step !== "form") return;

    const result = await create(state.name.trim());
    if (!result) return;

    setState({
      step: "success",
      credential: result.credential,
    });

    onOpenChange(true);

    await copyToClipboard(result.credential);

    await onCreated();
  };

  const handleCopy = async () => {
    if (state.step !== "success") return false;

    const copied = await copyToClipboard(state.credential);

    if (copied) {
      Toaster.toast.success("The key copied to your clipboard");
    } else {
      Toaster.toast.error("Unable to copy the key to your clipboard");
    }

    return copied;
  };

  const handleClose = () => {
    setState({ step: "form", name: "" });

    clearError();

    onOpenChange(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={handleOpenChange}
      modal={credential !== null}
      dismissible={credential === null && !submitting}
      trigger={trigger}
      placement="bottom-start"
      contentClassName="px-miniPlus pt-miniPlus pb-small w-2xs"
    >
      {state.step === "success" ? (
        <ApiKeyCreatedContent
          credential={state.credential}
          onCopy={handleCopy}
          onClose={handleClose}
        />
      ) : (
        <ApiKeyCreateForm
          name={state.name}
          submitting={submitting}
          error={error}
          onNameChange={(name) => {
            setState({ step: "form", name });
            clearError();
          }}
          onSubmit={handleSubmit}
        />
      )}
    </Popover>
  );
}
