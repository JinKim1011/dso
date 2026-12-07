import { Footer } from "@/_shared/shell/footer/footer";
import { Header } from "@/_shared/shell/header/header";
import { ScreenLock } from "@/_shared/shell/screen-lock";
import type { ReactNode } from "react";
import type { ProjectMemberRole } from "@repo/contracts/validation/enum";
import { Suspense } from "react";

type WorkbenchShellProps = {
  children: ReactNode;
  email: string;
  projectRole: ProjectMemberRole;
  currentProject: { id: string; name: string };
  projects: { id: string; name: string }[];
};

function HeaderFallback() {
  return <div className="h-10 w-full" aria-hidden="true" />;
}

export function WorkbenchShell({
  children,
  email,
  projectRole,
  currentProject,
  projects,
}: WorkbenchShellProps) {
  return (
    <ScreenLock>
      <div className="flex h-screen flex-col">
        <Suspense fallback={<HeaderFallback />}>
          <Header currentProject={currentProject} projects={projects} />
        </Suspense>

        <main className="mx-mini flex-1 overflow-hidden">{children}</main>

        <Footer
          email={email}
          projectRole={projectRole}
          projectId={currentProject.id}
        />
      </div>
    </ScreenLock>
  );
}
