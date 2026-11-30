"use client";

import { settingsNavigationGroups } from "@/features/settings/options/settings-navigation-items";
import { SideNavigation } from "@repo/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function SettingsNavigation() {
  const pathname = usePathname();

  return (
    <SideNavigation
      label="Project settings"
      groups={settingsNavigationGroups}
      activeHref={pathname}
      linkComponent={Link}
    />
  );
}
