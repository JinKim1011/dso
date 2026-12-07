import { SettingsLayout } from "@/features/settings/components/settings-layout";
import type { ReactNode } from "react";

export default async function ProjectSettingsLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  return <SettingsLayout projectId={projectId}>{children}</SettingsLayout>;
}
