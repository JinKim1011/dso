"use client";

import type { CreateProjectResponse } from "@repo/contracts/operation";
import { isRecord } from "@repo/contracts/validation/operations/common";
import { useCallback, useState } from "react";

function getApiErrorMessage(payload: unknown): string | null {
  if (!isRecord(payload) || !isRecord(payload.error)) return null;

  if (Array.isArray(payload.error.issues)) {
    const nameIssue = payload.error.issues.find(
      (issue) =>
        isRecord(issue) && issue.field === "name" && typeof issue.message === "string",
    );
    if (isRecord(nameIssue) && typeof nameIssue.message === "string") {
      return nameIssue.message;
    }
  }

  return typeof payload.error.message === "string" ? payload.error.message : null;
}

export function useCreateProject() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = useCallback(
    async (
      name: string,
    ): Promise<
      { ok: true; value: CreateProjectResponse } | { ok: false; message: string } | null
    > => {
      if (submitting) return null;

      setSubmitting(true);
      setError(null);

      try {
        const response = await fetch("/api/projects", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-DSO-CSRF": "1",
          },
          body: JSON.stringify({ name }),
        });

        const result = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(getApiErrorMessage(result) ?? "Unable to create the project.");
        }

        return { ok: true, value: result as CreateProjectResponse };
      } catch (caught) {
        const message =
          caught instanceof Error ? caught.message : "Unable to create the project.";
        setError(message);
        return { ok: false, message };
      } finally {
        setSubmitting(false);
      }
    },
    [submitting],
  );

  return { create, submitting, error, clearError: () => setError(null) };
}
