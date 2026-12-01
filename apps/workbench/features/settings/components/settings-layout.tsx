import { SettingsNavigation } from "@/features/settings/components/settings-navigation";
import type { ReactNode } from "react";

type SettingsLayoutProps = {
  children: ReactNode;
};

export function SettingsLayout({ children }: SettingsLayoutProps) {
  return (
    <div className="mx-auto flex h-full w-full overflow-hidden">
      <aside className="flex w-full max-w-72 flex-col">
        <SettingsNavigation />
      </aside>
      <div className="min-w-0 flex-1 overflow-y-auto">{children}</div>
    </div>
  );
}
