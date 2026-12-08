import { listAccessibleProjects } from "@/features/projects/server/list-accessible-projects";
import { ProjectContextProvider } from "@/features/projects/context/project-context";
import { getCurrentSession } from "@/server/current-session";
import { getDatabasePool } from "@/server/database";
import { ProjectAccessDeniedError } from "@repo/application/errors";
import { getAuthenticatedUser } from "@repo/application/services/authentication";
import { requireProjectAccess } from "@repo/application/services/authorization";
import { findProjectById } from "@repo/db/repositories/projects";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

type ProjectLayoutProps = {
  children: ReactNode;
  params: Promise<{ projectId: string }>;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function ProjectLayout({ children, params }: ProjectLayoutProps) {
  const context = await getCurrentSession();

  if (!context) {
    redirect("/login?reason=project-authentication-required");
  }

  const { projectId } = await params;

  if (!UUID_PATTERN.test(projectId)) {
    redirect("/projects");
  }

  let project;
  let role;

  try {
    const membership = await requireProjectAccess(
      getDatabasePool(),
      context.userId,
      projectId,
    );

    project = await findProjectById(getDatabasePool(), projectId);

    role = membership.role;
  } catch (error) {
    if (error instanceof ProjectAccessDeniedError) {
      redirect("/projects?reason=project-access-denied");
    }

    throw error;
  }

  if (!project) {
    redirect("/projects?reason=project-access-denied");
  }

  const [user, projects] = await Promise.all([
    getAuthenticatedUser(getDatabasePool(), context),
    listAccessibleProjects(getDatabasePool(), context),
  ]);

  return (
    <ProjectContextProvider
      value={{
        email: user.email,
        projectRole: role,
        currentProject: { id: project.id, name: project.name },
        projects: projects.map(({ id, name }) => ({ id, name })),
      }}
    >
      {children}
    </ProjectContextProvider>
  );
}
