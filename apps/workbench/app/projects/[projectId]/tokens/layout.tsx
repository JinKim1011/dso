import { loadWorkbenchProject } from "@/features/projects/server/load-workbench-project";
import { buildTokenGraphViewModel } from "@/features/tokens/adapters/database/build-token-graph-view-model";
import { StagedContextProvider } from "@/features/tokens/state/staged-context";
import { getCurrentSession } from "@/server/current-session";
import { getDatabasePool } from "@/server/database";
import { ProjectAccessDeniedError } from "@repo/application/errors";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

export default async function ProjectTokensLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ projectId: string }>;
}) {
  const context = await getCurrentSession();
  if (!context) {
    redirect("/login?reason=project-authentication-required");
  }

  const { projectId } = await params;

  let workbenchProject;
  try {
    workbenchProject = await loadWorkbenchProject(
      getDatabasePool(),
      context,
      projectId,
    );
  } catch (error) {
    if (error instanceof ProjectAccessDeniedError) {
      redirect("/projects?reason=project-access-denied");
    }
    throw error;
  }

  const model = buildTokenGraphViewModel(
    workbenchProject.tokenTypes,
    workbenchProject.tokens,
    workbenchProject.references,
  );

  return (
    <StagedContextProvider
      key={workbenchProject.project.id}
      projectId={workbenchProject.project.id}
      baseManifest={model}
    >
      {children}
    </StagedContextProvider>
  );
}
