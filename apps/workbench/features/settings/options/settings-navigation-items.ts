import { RiKey2Line, RiLayoutTop2Line } from "@remixicon/react";
import type { SideNavigationGroup } from "@repo/ui";

export const settingsNavigationGroups: SideNavigationGroup[] = [
  {
    id: "project",
    items: [
      {
        id: "general",
        label: "General",
        href: "/settings/general",
        icon: RiLayoutTop2Line,
      },
      {
        id: "api-keys",
        label: "API keys",
        href: "/settings/api-keys",
        icon: RiKey2Line,
      },
    ],
  },
];
