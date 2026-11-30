import { ApiKeysView } from "@/features/settings/api-keys/views/api-keys-view";
import { getCurrentSession } from "@/server/current-session";
import { getDatabasePool } from "@/server/database";
import { getWorkbenchProjectId } from "@/server/workbench-config";
import { ProjectAccessDeniedError } from "@repo/application/errors";
import {
  requiredProjectRole,
  requireProjectAccess,
} from "@repo/application/services/authorization";
import { redirect } from "next/navigation";

export default async function ApiKeysPage() {
  const context = await getCurrentSession();
  const projectId = getWorkbenchProjectId();

  if (!context) {
    redirect("/login?reason=project-authentication-required");
  }

  try {
    const membership = await requireProjectAccess(
      getDatabasePool(),
      context.userId,
      projectId,
    );

    requiredProjectRole(membership, projectId, "admin");
  } catch (error) {
    if (error instanceof ProjectAccessDeniedError) {
      redirect("/projects?reason=project-access-denied");
    }

    throw error;
  }

  return <ApiKeysView projectId={projectId} />;
}
