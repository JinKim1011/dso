"use client";

import { CaretSortIcon, CheckIcon } from "@radix-ui/react-icons";
import { Project } from "@repo/contracts/type";
import { DropdownMenu, type MenuItem } from "@repo/ui";
import { useRouter } from "next/navigation";

type ProjectSwitchProps = {
  currentProject: Pick<Project, "id" | "name">;
  projects: Pick<Project, "id" | "name">[];
};

export function ProjectSwitch({ currentProject, projects }: ProjectSwitchProps) {
  const router = useRouter();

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

  return (
    <DropdownMenu label={currentProject.name} rightIcon={CaretSortIcon} items={items} />
  );
}
