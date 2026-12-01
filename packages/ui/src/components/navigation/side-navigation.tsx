"use client";

import type { ElementType } from "react";
import {
  NavigationItem,
  type NavigationItemData,
  type NavigationItemIcon,
  type NavigationItemLinkProps,
} from "./navigation-item";

export type SideNavigationIcon = NavigationItemIcon;
export type SideNavigationItem = NavigationItemData;

export type SideNavigationGroup = {
  id: string;
  items: SideNavigationItem[];
};

type SideNavigationProps = {
  label: string;
  groups: SideNavigationGroup[];
  activeHref: string;
  linkComponent?: ElementType<NavigationItemLinkProps>;
};

export function SideNavigation({
  label,
  groups,
  activeHref,
  linkComponent: LinkComponent = "a",
}: SideNavigationProps) {
  return (
    <nav aria-label={label} className="w-full">
      <div className="pr-mini py-miniPlus flex flex-col">
        {groups.map((group) => (
          <section key={group.id} aria-labelledby={`${group.id}-navigation-title`}>
            <ul className="gap-micro flex flex-col">
              {group.items.map((item) => (
                <NavigationItem
                  key={item.id}
                  item={item}
                  active={activeHref === item.href}
                  linkComponent={LinkComponent}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </nav>
  );
}
