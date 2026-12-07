import { RiKey2Line, RiLayoutTop2Line } from "@remixicon/react";
import type { SideNavigationGroup } from "@repo/ui";

export function buildSettingsNavigationGroups(
  projectId: string,
): SideNavigationGroup[] {
  const basePath = `/projects/${projectId}/settings`;

  return [
    {
      id: "project",
      items: [
        {
          id: "general",
          label: "GENERAL",
          href: `${basePath}/general`,
          icon: RiLayoutTop2Line,
        },
        {
          id: "api-keys",
          label: "API KEYS",
          href: `${basePath}/api-keys`,
          icon: RiKey2Line,
        },
      ],
    },
  ];
}
