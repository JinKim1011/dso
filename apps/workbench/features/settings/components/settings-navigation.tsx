"use client";

import { buildSettingsNavigationGroups } from "@/features/settings/options/settings-navigation-items";
import { SideNavigation } from "@repo/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";

type SettingsNavigationProps = {
  projectId: string;
};

export function SettingsNavigation({ projectId }: SettingsNavigationProps) {
  const pathname = usePathname();
  const groups = buildSettingsNavigationGroups(projectId);

  return (
    <SideNavigation
      label="Project settings"
      groups={groups}
      activeHref={pathname}
      linkComponent={Link}
    />
  );
}
