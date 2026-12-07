"use client";

import { WorkbenchShell } from "@/_shared/shell/workbench-shell";
import { useProjectShellContext } from "@/features/projects/state/project-shell-context";
import { SettingsLayout } from "@/features/settings/components/settings-layout";
import type { ReactNode } from "react";

export function SettingsWorkbenchShell({ children }: { children: ReactNode }) {
  const shell = useProjectShellContext();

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
