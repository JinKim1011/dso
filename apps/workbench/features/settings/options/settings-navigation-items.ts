import { RiKey2Line, RiLayoutTop2Line } from "@remixicon/react";
import type { SideNavigationGroup } from "@repo/ui";

export const settingsNavigationGroups: SideNavigationGroup[] = [
  {
    id: "project",
    items: [
      {
        id: "general",
        label: "GENERAL",
        href: "/settings/general",
        icon: RiLayoutTop2Line,
      },
      {
        id: "api-keys",
        label: "API KEYS",
        href: "/settings/api-keys",
        icon: RiKey2Line,
      },
    ],
  },
];
