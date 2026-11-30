import { SettingsContentShell } from "@/features/settings/components/settings-content-shell";

export function GeneralSettingsView() {
  return (
    <SettingsContentShell
      title="Project"
      description="These settings are specific to this project workspace."
    ></SettingsContentShell>
  );
}
