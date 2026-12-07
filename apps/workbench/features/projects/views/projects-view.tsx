"use client";

import { ProjectCreateButton } from "@/features/projects/components/project-create-button";
import { ProjectList } from "@/features/projects/components/project-list";
import type { Project } from "@repo/contracts/type";
import { Text, Toaster } from "@repo/ui";
import { useRouter } from "next/navigation";

type ProjectsViewProps = {
  projects: Project[];
  configuredProjectId: string | null;
};

export function ProjectsView({ projects, configuredProjectId }: ProjectsViewProps) {
  const router = useRouter();

  return (
    <main className="px-mini bg-dot-pattern flex min-h-dvh w-full items-center justify-center">
      <Toaster />
      <div className="gap-regular flex w-full max-w-60 flex-col">
        <Text
          as="h1"
          variant="heading-md"
          className="text-content-primary w-full text-center font-sans"
        >
          MY WORKSPACE
        </Text>
        <ProjectList projects={projects} configuredProjectId={configuredProjectId} />
        <div className="gap-small flex items-center">
          <div className="border-stroke-primary h-[0.5px] flex-1 border-b border-dashed" />
          <Text variant="control-sm" className="text-content-primary/50">
            OR
          </Text>
          <div className="border-stroke-primary h-[0.5px] flex-1 border-b border-dashed" />
        </div>
        <div className="flex justify-center">
          <ProjectCreateButton
            onCreated={() => {
              router.refresh();
            }}
          />
        </div>
      </div>
    </main>
  );
}
