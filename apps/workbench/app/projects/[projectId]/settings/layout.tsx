import { SettingsWorkbenchShell } from "@/features/settings/components/settings-workbench-shell";
import type { ReactNode } from "react";

export default async function ProjectSettingsLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ projectId: string }>;
}) {
  await params;
  return <SettingsWorkbenchShell>{children}</SettingsWorkbenchShell>;
}
