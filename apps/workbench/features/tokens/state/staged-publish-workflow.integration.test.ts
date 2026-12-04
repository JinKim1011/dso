import { buildTokenGraphViewModel } from "@/features/tokens/adapters/database/build-token-graph-view-model";
import {
  StagedContextProvider,
  useStagedContext,
} from "@/features/tokens/state/staged-context";
import {
  loadPersistedPendingPublish,
  persistDraftModel,
} from "@/features/tokens/adapters/storage/staged-draft-storage";
import { findRowById } from "@/features/tokens/model/staged/draft/staged-graph-model";
import type { PublishStagedChangesRequest } from "@repo/contracts/operation";
import { validSeed } from "@repo/seed-data/valid-seed";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  base,
  deferred,
  other,
  projectId,
  referencesFor,
  savedResponse,
  surface,
  wrapper,
} from "../../../test/fixtures/staged-tokens";

describe("staged publish workflow", () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("applies all rows and clears persisted draft after success", async () => {
    const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      savedResponse(
        [
          { ...surface, name: "one" },
          { ...other, name: "two" },
        ],
        [...referencesFor(surface.id), ...referencesFor(other.id)],
      ),
    );
    const hook = renderHook(() => useStagedContext(), { wrapper });
    await waitFor(() => expect(hook.result.current.canApply).toBe(true));
    act(() => {
      hook.result.current.updateRow(surface.id, { name: "one" });
      hook.result.current.updateRow(other.id, { name: "two" });
    });
    await act(async () => {
      await hook.result.current.applyDraft();
    });
    const payload: PublishStagedChangesRequest = JSON.parse(
      String(fetch.mock.calls[0]?.[1]?.body),
    );
    expect(fetch.mock.calls[0]?.[0]).toBe("/api/releases/publish");
    const headers = new Headers(fetch.mock.calls[0]?.[1]?.headers);
    expect(headers.get("x-dso-csrf")).toBe("1");
    expect(headers.has("idempotency-key")).toBe(false);
    expect(payload.requestId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u,
    );
    expect(payload.changes).toHaveLength(2);
    expect(hook.result.current.changedRowCount).toBe(0);
    await waitFor(() => expect(localStorage.length).toBe(0));
  });

  it("rejects oversized batches without splitting or sending them", async () => {
    const fetch = vi.spyOn(globalThis, "fetch");
    const hook = renderHook(() => useStagedContext(), { wrapper });
    await waitFor(() => expect(hook.result.current.canApply).toBe(true));
    act(() => hook.result.current.updateRow(surface.id, { name: "x".repeat(1_000_001) }));
    await act(async () => {
      expect((await hook.result.current.applyDraft()).status).toBe(413);
    });
    expect(fetch).not.toHaveBeenCalled();
    expect(hook.result.current.changedRowCount).toBe(1);
    expect(hook.result.current.saveError).toContain("push limit");
  });

  it("does not accept an incomplete successful response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(savedResponse([]));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const hook = renderHook(() => useStagedContext(), { wrapper });
    await waitFor(() => expect(hook.result.current.canApply).toBe(true));
    act(() => hook.result.current.updateRow(surface.id, { name: "draft" }));
    await act(async () => {
      await hook.result.current.applyDraft();
    });
    expect(hook.result.current.outcomeUnknown).toBe(true);
    expect(hook.result.current.changedRowCount).toBe(1);
  });

  it("does not clear the draft if a successful response has no published release", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({
        ok: true,
        tokens: [{ ...surface, name: "draft" }],
        references: referencesFor(surface.id),
      }),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    const hook = renderHook(() => useStagedContext(), { wrapper });
    await waitFor(() => expect(hook.result.current.canApply).toBe(true));
    act(() => hook.result.current.updateRow(surface.id, { name: "draft" }));
    await act(async () => {
      await hook.result.current.applyDraft();
    });
    expect(hook.result.current.outcomeUnknown).toBe(true);
    expect(hook.result.current.changedRowCount).toBe(1);
  });

  it("reports conflict details and keeps base and draft intact", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json(
        {
          ok: false,
          error: {
            code: "staged-changes-conflict",
            message: "The staged changes conflict with current project data.",
            issues: [
              { tokenId: surface.id, field: "name", message: "Token name has changed." },
            ],
          },
        },
        { status: 409 },
      ),
    );
    const hook = renderHook(() => useStagedContext(), { wrapper });
    await waitFor(() => expect(hook.result.current.canApply).toBe(true));
    act(() => hook.result.current.updateRow(surface.id, { name: "draft" }));
    await act(async () => {
      await hook.result.current.applyDraft();
    });
    expect(hook.result.current.saveError).toContain("Token name has changed.");
    expect(hook.result.current.saveError).toContain(surface.id);
    expect(hook.result.current.outcomeUnknown).toBe(false);
    expect(findRowById(hook.result.current.baseModel, surface.id)?.name).toBe(
      surface.name,
    );
    expect(findRowById(hook.result.current.draftModel, surface.id)?.name).toBe("draft");
    act(() => hook.result.current.discardRow(surface.id));
    expect(hook.result.current.saveError).toBeNull();
    expect(hook.result.current.changedRowCount).toBe(0);
  });
});
