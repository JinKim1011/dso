"use client";

import type { ListApiKeysResponse } from "@repo/contracts/operation";
import { useCallback, useEffect, useState } from "react";

type ApiKeysState =
  | { status: "loading"; apiKeys: ListApiKeysResponse["apiKeys"]; error: null }
  | { status: "success"; apiKeys: ListApiKeysResponse["apiKeys"]; error: null }
  | {
      status: "error";
      apiKeys: ListApiKeysResponse["apiKeys"];
      error: string;
    };

export function useApiKeys(projectId: string) {
  const [state, setState] = useState<ApiKeysState>({
    status: "loading",
    apiKeys: [],
    error: null,
  });

  const refresh = useCallback(async () => {
    setState((current) => ({
      status: "loading",
      apiKeys: current.apiKeys,
      error: null,
    }));

    try {
      const response = await fetch(
        `/api/api-keys?projectId=${encodeURIComponent(projectId)}`,
        { cache: "no-store" },
      );

      if (!response.ok) {
        throw new Error("Unable to load API keys.");
      }

      const result = (await response.json()) as ListApiKeysResponse;

      setState({ status: "success", apiKeys: result.apiKeys, error: null });
    } catch (error) {
      setState((current) => ({
        status: "error",
        apiKeys: current.apiKeys,
        error: error instanceof Error ? error.message : "Unable to load API keys.",
      }));
    }
  }, [projectId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { ...state, refresh };
}
