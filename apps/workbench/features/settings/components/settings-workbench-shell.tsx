"use client";

import { WorkbenchShell } from "@/_shared/shell/workbench-shell";
import { useProjectContext } from "@/features/projects/context/project-context";
import { SettingsLayout } from "@/features/settings/components/settings-layout";
import type { ReactNode } from "react";

export function SettingsWorkbenchShell({ children }: { children: ReactNode }) {
  const shell = useProjectContext();

  return (
    <WorkbenchShell
      email={shell.email}
      projectRole={shell.projectRole}
      currentProject={shell.currentProject}
      projects={shell.projects}
    >
      <SettingsLayout projectId={shell.currentProject.id}>{children}</SettingsLayout>
    </WorkbenchShell>
  );
}
