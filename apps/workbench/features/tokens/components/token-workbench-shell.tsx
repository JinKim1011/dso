"use client";

import { ScreenLock } from "@/_shared/shell/screen-lock";
import { WorkbenchShell } from "@/_shared/shell/workbench-shell";
import { useProjectContext } from "@/features/projects/context/project-context";
import type { TokenGraphViewModel } from "@/features/tokens/model/token/token-graph";
import { StagedContextProvider } from "@/features/tokens/state/staged-state";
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
  const shell = useProjectContext();

  return (
    <StagedContextProvider
      key={projectId}
      projectId={projectId}
      baseManifest={baseManifest}
    >
      <ScreenLock>
        <WorkbenchShell
          email={shell.email}
          projectRole={shell.projectRole}
          currentProject={shell.currentProject}
          projects={shell.projects}
        >
          {children}
        </WorkbenchShell>
      </ScreenLock>
    </StagedContextProvider>
  );
}
