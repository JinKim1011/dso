import { SettingsContentShell } from "@/features/settings/components/settings-content-shell";

export function ApiKeysView() {
  return (
    <SettingsContentShell
      title="API keys"
      description="These keys allow you to authenticate API requests to project."
    ></SettingsContentShell>
  );
}
