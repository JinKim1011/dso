"use client";

import type { ElementType, ReactNode } from "react";
import { Text } from "../Text";

export type NavigationItemIcon = ElementType<{
  className?: string;
  "aria-hidden"?: React.AriaAttributes["aria-hidden"];
}>;

export type NavigationItemData = {
  id: string;
  label: string;
  href: string;
  icon?: NavigationItemIcon;
  disabled?: boolean;
};

export type NavigationItemLinkProps = {
  href: string;
  "aria-current"?: "page";
  "aria-disabled"?: boolean;
  className?: string;
  children: ReactNode;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  tabIndex?: number;
};

type NavigationItemProps = {
  item: NavigationItemData;
  active: boolean;
  linkComponent?: ElementType<NavigationItemLinkProps>;
};

const linkStyles = [
  "rounded-micro flex w-full items-center",
  "text-content-primary/60 duration-highlightFadeIn transition-colors",
  "hover:bg-surface-secondary hover:text-content-primary",
  "aria-[current=page]:bg-surface-tertiary aria-[current=page]:text-content-primary",
  "aria-disabled:pointer-events-none aria-disabled:opacity-40",
].join(" ");

export function NavigationItem({
  item,
  active,
  linkComponent: LinkComponent = "a",
}: NavigationItemProps) {
  const Icon = item.icon;

  return (
    <li>
      <LinkComponent
        href={item.href}
        aria-current={active ? "page" : undefined}
        aria-disabled={item.disabled || undefined}
        tabIndex={item.disabled ? -1 : undefined}
        onClick={
          item.disabled
            ? (event) => {
                event.preventDefault();
              }
            : undefined
        }
        className={linkStyles}
      >
        {Icon && (
          <div className="flex size-9 items-center justify-center">
            <Icon aria-hidden className="size-4 shrink-0" />
          </div>
        )}
        <Text variant="label-sm" as="span" className="font-sans">
          {item.label}
        </Text>
      </LinkComponent>
    </li>
  );
}
