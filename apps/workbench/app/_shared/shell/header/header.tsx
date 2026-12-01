"use client";

import { ProjectSwitch } from "@/_shared/shell/header/project-switch";
import { SettingsHeader } from "@/features/settings/components/settings-header";
import { StagedHeader } from "@/features/tokens/components/staged/staged-header";
import { TokensHeader } from "@/features/tokens/components/token-header";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const STAGED_PATH = "/tokens/staged";
const SETTINGS_PATH = "/settings";
const DEFAULT_WORKBENCH_PATH = "/tokens/color";

type HeaderProps = {
  currentProject: { id: string; name: string };
  projects: { id: string; name: string }[];
};

export function Header({ currentProject, projects }: HeaderProps) {
  const path = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("from");

  const stagedHref = `${STAGED_PATH}?from=${encodeURIComponent(path)}`;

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
      projectSwitch={
        <ProjectSwitch currentProject={currentProject} projects={projects} />
      }
    />
  );
}
