"use client";

import { ProjectCreatePopover } from "@/features/projects/components/project-create-popover";
import { ChevronRightIcon, Cross2Icon } from "@radix-ui/react-icons";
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
      placement="right-start"
      trigger={
        <Button
          size="md"
          fullWidth={true}
          variant="void"
          label="CREATE PROJECT"
          rightIcon={open ? Cross2Icon : ChevronRightIcon}
          overrideTextColorClass="text-content-accent hover:text-content-accentStrong active:text-content-accentStrong"
        />
      }
    />
  );
}
