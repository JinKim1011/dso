"use client";

import type { ListApiKeysResponse } from "@repo/contracts/operation";
import { useCallback, useEffect, useRef, useState } from "react";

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

  const refreshSequence = useRef(0);

  const refresh = useCallback(async () => {
    const sequence = ++refreshSequence.current;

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

      if (sequence === refreshSequence.current) {
        setState({ status: "success", apiKeys: result.apiKeys, error: null });
      }
    } catch (error) {
      if (sequence === refreshSequence.current) {
        setState((current) => ({
          status: "error",
          apiKeys: current.apiKeys,
          error: error instanceof Error ? error.message : "Unable to load API keys.",
        }));
      }
    }
  }, [projectId]);

  useEffect(() => {
    void refresh();

    return () => {
      refreshSequence.current += 1;
    };
  }, [refresh]);

  return { ...state, refresh };
}
