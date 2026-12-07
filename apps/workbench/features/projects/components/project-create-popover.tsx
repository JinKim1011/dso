"use client";

import { ProjectCreateForm } from "@/features/projects/components/project-create-form";
import { useCreateProject } from "@/features/projects/hooks/use-create-project";
import { type Placement } from "@floating-ui/react";
import { Popover, Toaster } from "@repo/ui";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useState } from "react";

type ProjectCreatePopoverProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
  trigger: ReactNode;
  placement?: Placement;
  referenceElement?: HTMLElement | null;
};

export function ProjectCreatePopover({
  open,
  onOpenChange,
  onCreated,
  trigger,
  placement = "bottom-start",
  referenceElement = null,
}: ProjectCreatePopoverProps) {
  const [name, setName] = useState("");
  const { create, submitting, error, clearError } = useCreateProject();
  const router = useRouter();

  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
    if (!nextOpen) {
      setName("");
      clearError();
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const outcome = await create(name.trim());
    if (!outcome) return;
    if (!outcome.ok) {
      Toaster.toast.error(outcome.message);
      return;
    }

    Toaster.toast.success(`Project "${outcome.value.project.name}" created`);
    setName("");
    clearError();
    onOpenChange(false);
    onCreated();
    router.push(`/projects/${outcome.value.project.id}/tokens/color`);
  };

  return (
    <Popover
      open={open}
      onOpenChange={handleOpenChange}
      dismissible={!submitting}
      trigger={trigger}
      placement={placement}
      referenceElement={referenceElement}
      contentClassName="px-miniPlus pt-miniPlus pb-small w-2xs bg-surface-secondary!"
    >
      <ProjectCreateForm
        name={name}
        submitting={submitting}
        error={error}
        onNameChange={(nextName) => {
          setName(nextName);
          clearError();
        }}
        onSubmit={handleSubmit}
      />
    </Popover>
  );
}
