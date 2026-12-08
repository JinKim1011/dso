"use client";

import { ProjectCreatePopover } from "@/features/projects/components/project-create-popover";
import { CaretSortIcon, CheckIcon, ChevronRightIcon } from "@radix-ui/react-icons";
import type { Project } from "@repo/contracts/type";
import { DropdownMenu, type MenuItem } from "@repo/ui";
import { useRouter } from "next/navigation";
import { useState } from "react";

type ProjectSwitchProps = {
  currentProject: Pick<Project, "id" | "name">;
  projects: Pick<Project, "id" | "name">[];
};

export function ProjectSwitch({ currentProject, projects }: ProjectSwitchProps) {
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const [createReferenceElement, setCreateReferenceElement] =
    useState<HTMLElement | null>(null);

  const handleCreateOpenChange = (open: boolean) => {
    setCreateOpen(open);
    if (!open) setCreateReferenceElement(null);
  };

  const items: MenuItem[] = projects.map((project) => {
    const isCurrent = project.id === currentProject.id;

    return {
      type: "action",
      id: project.id,
      label: project.name,
      disabled: false,
      rightIcon: isCurrent ? CheckIcon : undefined,
      onSelect: () => {
        if (!isCurrent) {
          router.push(`/projects/${project.id}/tokens/color`);
        }
      },
    };
  });

  items.push({
    type: "action",
    id: "new-project",
    label: "NEW PROJECT",
    rightIcon: ChevronRightIcon,
    divider: true,
    className: "text-content-accent",
    closeOnSelect: false,
    onSelect: (anchorElement) => {
      setCreateReferenceElement(anchorElement);
      setCreateOpen(true);
    },
  });

  return (
    <>
      <ProjectCreatePopover
        open={createOpen}
        onOpenChange={handleCreateOpenChange}
        onCreated={() => router.refresh()}
        placement="right"
        referenceElement={createReferenceElement}
        trigger={<span aria-hidden="true" className="block size-px" />}
      />
      <DropdownMenu
        label={currentProject.name}
        rightIcon={CaretSortIcon}
        items={items}
        keepOpen={createOpen}
      />
    </>
  );
}
