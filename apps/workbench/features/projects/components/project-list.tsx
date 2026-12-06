"use client";

import { ProjectListItem } from "@/features/projects/components/project-list-item";
import { useProjectAccessDeniedToast } from "@/features/projects/hooks/use-project-access-denied-toast";
import type { Project } from "@repo/contracts/type";
import { Text } from "@repo/ui";
import { useRouter } from "next/navigation";

export function ProjectList({
  projects,
  configuredProjectId,
}: {
  projects: Project[];
  configuredProjectId: string | null;
}) {
  const router = useRouter();
  useProjectAccessDeniedToast();

  const currentId = configuredProjectId?.toLowerCase();

  return (
    <>
      {projects.length === 0 ? (
        <Text variant="input-helper-sm">No projects yet.</Text>
      ) : (
        <ul aria-label="Your projects" className="px-miniPlus gap-microPlus flex flex-col">
          {projects.map((project) => (
            <ProjectListItem
              key={project.id}
              id={project.id}
              text={project.name}
              subText="00"
              disabled={project.id.toLowerCase() !== currentId}
              onSelect={
                project.id.toLowerCase() === currentId
                  ? () => router.push("/tokens/color")
                  : undefined
              }
            />
          ))}
        </ul>
      )}
    </>
  );
}
