import { SettingsLayout } from "@/features/settings/components/settings-layout";
import type { ReactNode } from "react";

export default function SettingsRouteLayout({ children }: { children: ReactNode }) {
  return <SettingsLayout>{children}</SettingsLayout>;
}
