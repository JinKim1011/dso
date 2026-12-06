"use client";

import { ProjectCreatePopover } from "@/features/projects/components/project-create-popover";
import { Button } from "@repo/ui";
import { useState } from "react";

type ProjectCreateButtonProps = {
  onCreated: () => void;
};

export function ProjectCreateButton({ onCreated }: ProjectCreateButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <ProjectCreatePopover
      open={open}
      onOpenChange={setOpen}
      onCreated={onCreated}
      trigger={
        <Button
          size="md"
          fullWidth={true}
          variant="void"
          label="CREATE PROJECT"
          overrideTextColorClass="text-content-accent hover:text-content-accentStrong active:text-content-accentStrong"
          // rightIcon={open ? Cross2Icon : PlusIcon}
        />
      }
    />
  );
}
