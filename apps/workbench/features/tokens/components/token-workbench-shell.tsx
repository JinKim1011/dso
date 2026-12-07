"use client";

import { WorkbenchShell } from "@/_shared/shell/workbench-shell";
import { useProjectShellContext } from "@/features/projects/state/project-shell-context";
import type { TokenGraphViewModel } from "@/features/tokens/model/token/token-graph";
import { StagedContextProvider } from "@/features/tokens/state/staged-context";
import type { ReactNode } from "react";

export function TokenWorkbenchShell({
  projectId,
  baseManifest,
  children,
}: {
  projectId: string;
  baseManifest: TokenGraphViewModel;
  children: ReactNode;
}) {
  const shell = useProjectShellContext();

  return (
    <StagedContextProvider
      key={projectId}
      projectId={projectId}
      baseManifest={baseManifest}
    >
      <WorkbenchShell
        email={shell.email}
        projectRole={shell.projectRole}
        currentProject={shell.currentProject}
        projects={shell.projects}
      >
        {children}
      </WorkbenchShell>
    </StagedContextProvider>
  );
}
