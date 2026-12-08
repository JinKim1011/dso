"use client";

import { ProjectSwitch } from "@/_shared/shell/header/project-switch";
import { SettingsHeader } from "@/features/settings/components/settings-header";
import { StagedHeader } from "@/features/tokens/components/staged/staged-header";
import { TokensHeader } from "@/features/tokens/components/token-header";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type HeaderProps = {
  currentProject: { id: string; name: string };
  projects: { id: string; name: string }[];
};

export function Header({ currentProject, projects }: HeaderProps) {
  const path = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("from");

  const projectMatch = path.match(/^\/projects\/([^/]+)/);
  const projectId = projectMatch?.[1];

  if (!projectId) return null;

  const projectBasePath = `/projects/${projectId}`;
  const stagedPath = `${projectBasePath}/tokens/staged`;
  const settingsPath = `${projectBasePath}/settings`;
  const defaultWorkbenchPath = `${projectBasePath}/tokens/color`;

  const stagedHref = `${stagedPath}?from=${encodeURIComponent(path)}`;

  const handleBack = (fallbackPath = "/") => {
    if (returnTo && returnTo.startsWith("/") && returnTo !== stagedPath) {
      router.push(returnTo);
      return;
    }

    if (fallbackPath !== "/") {
      router.push(fallbackPath);
      return;
    }

    router.back();
  };

  if (path === settingsPath || path.startsWith(`${settingsPath}/`)) {
    return <SettingsHeader onBack={() => handleBack(defaultWorkbenchPath)} />;
  }

  return path === stagedPath ? (
    <StagedHeader onBack={() => handleBack(defaultWorkbenchPath)} />
  ) : (
    <TokensHeader
      stagedHref={stagedHref}
      projectId={projectId}
      projectSwitch={
        <ProjectSwitch currentProject={currentProject} projects={projects} />
      }
    />
  );
}
