"use client";

import { ProjectListItem } from "@/features/projects/components/project-list-item";
import { useProjectAccessDeniedToast } from "@/features/projects/hooks/use-project-access-denied-toast";
import type { ProjectListEntry } from "@repo/contracts/operation";
import { Text } from "@repo/ui";
import { useRouter } from "next/navigation";

export function ProjectList({
  projects,
}: {
  projects: ProjectListEntry[];
}) {
  const router = useRouter();
  useProjectAccessDeniedToast();

  return (
    <>
      {projects.length === 0 ? (
        <Text variant="input-helper-sm">No projects yet.</Text>
      ) : (
        <ul aria-label="MY PROJECTS" className="gap-micro flex flex-col">
          {projects.map((project) => (
            <ProjectListItem
              key={project.id}
              id={project.id}
              text={project.name}
              memberCount={project.memberCount}
              onSelect={() =>
                router.push(`/projects/${project.id}/tokens/color`)
              }
            />
          ))}
        </ul>
      )}
    </>
  );
}
