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
    if (returnTo && returnTo.startsWith("/") && returnTo !== STAGED_PATH) {
      router.push(returnTo);
      return;
    }

    if (fallbackPath !== "/") {
      router.push(fallbackPath);
      return;
    }

    router.back();
  };

  if (path === SETTINGS_PATH || path.startsWith(`${SETTINGS_PATH}/`)) {
    return <SettingsHeader onBack={() => handleBack(DEFAULT_WORKBENCH_PATH)} />;
  }

  return path === STAGED_PATH ? (
    <StagedHeader onBack={() => handleBack(DEFAULT_WORKBENCH_PATH)} />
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
