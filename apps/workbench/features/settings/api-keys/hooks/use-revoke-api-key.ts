"use client";

import { useCallback, useState } from "react";

type RevokeApiKeyInput = {
  apiKeyId: string;
  projectId: string;
};

export function useRevokeApiKey() {
  const [revoking, setRevoking] = useState(false);

  const revoke = useCallback(
    async ({ apiKeyId, projectId }: RevokeApiKeyInput): Promise<boolean> => {
      if (revoking) return false;

      setRevoking(true);

      try {
        const response = await fetch(`/api/api-keys/${apiKeyId}/revoke`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-DSO-CSRF": "1",
          },
          body: JSON.stringify({ projectId }),
        });

        return response.ok;
      } catch {
        return false;
      } finally {
        setRevoking(false);
      }
    },
    [revoking],
  );

  return { revoke, revoking };
}
