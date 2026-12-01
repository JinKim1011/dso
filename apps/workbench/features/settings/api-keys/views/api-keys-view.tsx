"use client";

import { ApiKeyCreateButton } from "@/features/settings/api-keys/components/api-key-create-button";
import { ApiKeysTable } from "@/features/settings/api-keys/components/api-keys-table";
import { useApiKeys } from "@/features/settings/api-keys/hooks/use-api-keys";
import { buildApiKeyViewModel } from "@/features/settings/api-keys/types/api-key-view-model";
import { SettingsContentShell } from "@/features/settings/components/settings-content-shell";
import { TerminalLoading, Text } from "@repo/ui";
import { useMemo } from "react";

export function ApiKeysView({ projectId }: { projectId: string }) {
  const { status, apiKeys, error, refresh } = useApiKeys(projectId);
  const rows = useMemo(
    () => apiKeys.map((apiKey) => buildApiKeyViewModel(apiKey)),
    [apiKeys],
  );

  return (
    <SettingsContentShell
      title="API keys"
      description="These keys allow you to authenticate API requests to project."
    >
      {status === "loading" && rows.length === 0 ? (
        <TerminalLoading
          prompt=""
          width="0.35em"
          height="0.8em"
          className="text-body-sm text-content-quaternary pb-regular [--duration:1s]"
        />
      ) : null}

      {status === "error" ? (
        <Text role="alert" variant="body-sm" className="text-content-error">
          {error}
        </Text>
      ) : null}

      {rows.length > 0 ? (
        <ApiKeysTable projectId={projectId} apiKeys={rows} onRevoked={refresh} />
      ) : null}

      <ApiKeyCreateButton projectId={projectId} onCreated={refresh} />
    </SettingsContentShell>
  );
}
