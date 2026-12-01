import { Text } from "@repo/ui";
import type { ReactNode } from "react";

type SettingsContentShellProps = {
  title: string;
  description: string;
  actions?: ReactNode;
  children?: ReactNode;
};

export function SettingsContentShell({
  title,
  description,
  actions,
  children,
}: SettingsContentShellProps) {
  return (
    <section className="p-small rounded-mini border-stroke-secondary bg-surface-secondary flex h-full w-full flex-col border">
      <header className="mb-regular flex items-start justify-between">
        <div className="gap-micro flex flex-col">
          <Text as="h1" variant="body-md">
            {title}
          </Text>
          <Text as="h2" variant="body-sm" className="text-content-quaternary">
            {description}
          </Text>
        </div>
        {actions}
      </header>
      {children}
    </section>
  );
}
