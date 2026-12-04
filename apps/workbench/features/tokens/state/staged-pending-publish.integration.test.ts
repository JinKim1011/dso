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
import { validSeed } from "@repo/seed-data/valid-seed";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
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

describe("staged pending publish", () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("rebuilds dependent previews and restores the remaining draft after reload", async () => {
    const primitive = validSeed.tokens.find((token) => token.name === "neutral-0")!;
    const value = { kind: "single", value: "#123456" } as const;
    const pending = deferred<Response>();
    vi.spyOn(globalThis, "fetch").mockReturnValue(pending.promise);
    const hook = renderHook(() => useStagedContext(), { wrapper });
    await waitFor(() => expect(hook.result.current.canApply).toBe(true));
    act(() => hook.result.current.updateRow(primitive.id, { value }));
    let request!: Promise<Response>;
    act(() => {
      request = hook.result.current.applyDraft();
    });
    act(() => hook.result.current.updateRow(other.id, { name: "remaining" }));
    await act(async () => {
      pending.resolve(
        savedResponse([{ ...primitive, value }], referencesFor(primitive.id)),
      );
      await request;
    });
    expect(findRowById(hook.result.current.baseModel, surface.id)?.preview).toMatchObject(
      {
        kind: "modes",
        light: "#123456",
      },
    );
    await waitFor(() => {
      expect(
        localStorage.getItem("dso-workbench-pending-publish:" + projectId.toLowerCase()),
      ).toBeNull();
      const raw = localStorage.getItem(
        "dso-workbench-staged-draft:" + projectId.toLowerCase(),
      );
      expect(raw).not.toBeNull();
      const persisted = JSON.parse(raw!);
      const persistedPrimitive = persisted.baseModel.tokenTypes
        .flatMap((type: { values: Array<{ id: string }> }) => type.values)
        .find((row: { id: string }) => row.id === primitive.id);
      expect(persistedPrimitive).toBeDefined();
      expect(persistedPrimitive.value).toEqual(value);
    });
    hook.unmount();
    const savedBase = buildTokenGraphViewModel(
      validSeed.tokenTypes,
      validSeed.tokens.map((token) =>
        token.id === primitive.id ? { ...token, value } : token,
      ),
      validSeed.tokenReferences,
    );
    const reloaded = renderHook(() => useStagedContext(), {
      wrapper: ({ children }: { children: ReactNode }) =>
        createElement(StagedContextProvider, {
          projectId,
          baseManifest: savedBase,
          children,
        }),
    });
    await waitFor(() => expect(reloaded.result.current.canApply).toBe(true));
    expect(reloaded.result.current.changedRowCount).toBe(1);
    expect(findRowById(reloaded.result.current.draftModel, other.id)?.name).toBe(
      "remaining",
    );
  });

  it("retains edits to the same field and other rows while a request is in flight", async () => {
    const pending = deferred<Response>();
    const fetch = vi.spyOn(globalThis, "fetch").mockReturnValue(pending.promise);
    const hook = renderHook(() => useStagedContext(), { wrapper });
    await waitFor(() => expect(hook.result.current.canApply).toBe(true));
    act(() => hook.result.current.updateRow(surface.id, { name: "sent" }));
    let request!: Promise<Response>;
    act(() => {
      request = hook.result.current.applyDraft();
    });

    expect(hook.result.current.isApplying).toBe(true);
    await act(async () => {
      expect((await hook.result.current.applyDraft()).status).toBe(409);
    });
    act(() => {
      hook.result.current.updateRow(surface.id, { name: "later" });
      hook.result.current.updateRow(other.id, { name: "another" });
    });
    await act(async () => {
      pending.resolve(
        savedResponse([{ ...surface, name: "sent" }], referencesFor(surface.id)),
      );
      await request;
    });
    expect(fetch).toHaveBeenCalledOnce();
    expect(findRowById(hook.result.current.baseModel, surface.id)?.name).toBe("sent");
    expect(findRowById(hook.result.current.draftModel, surface.id)?.name).toBe("later");
    expect(
      hook.result.current.changedRows.find((row) => row.rowId === surface.id)?.change
        .name,
    ).toEqual({ before: "sent", after: "later" });
    expect(hook.result.current.changedRowCount).toBe(2);
    expect(hook.result.current.isApplying).toBe(false);
  });

  it("retries an unknown outcome with the same request ID while freezing the draft", async () => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(savedResponse([{ ...surface, name: "draft" }]));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const hook = renderHook(() => useStagedContext(), { wrapper });
    await waitFor(() => expect(hook.result.current.canApply).toBe(true));
    act(() => hook.result.current.updateRow(surface.id, { name: "draft" }));
    await act(async () => {
      expect((await hook.result.current.applyDraft()).status).toBe(503);
    });
    expect(hook.result.current.outcomeUnknown).toBe(true);
    expect(hook.result.current.canApply).toBe(true);
    expect(findRowById(hook.result.current.baseModel, surface.id)?.name).toBe(
      surface.name,
    );
    expect(findRowById(hook.result.current.draftModel, surface.id)?.name).toBe("draft");
    const firstRequest = JSON.parse(String(fetch.mock.calls[0]?.[1]?.body));
    act(() => hook.result.current.updateRow(surface.id, { name: "later edit" }));
    expect(hook.result.current.saveError).toContain("Push outcome is unknown");
    expect(findRowById(hook.result.current.draftModel, surface.id)?.name).toBe("draft");

    await act(async () => {
      expect((await hook.result.current.applyDraft()).status).toBe(200);
    });
    const secondRequest = JSON.parse(String(fetch.mock.calls[1]?.[1]?.body));
    expect(secondRequest.requestId).toBe(firstRequest.requestId);
    expect(secondRequest.changes).toEqual(firstRequest.changes);
    expect(hook.result.current.outcomeUnknown).toBe(false);
    expect(hook.result.current.canApply).toBe(true);
    await waitFor(() => expect(localStorage.length).toBe(0));
  });

  it("restores and retries an unknown publish independently of stale draft state", async () => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(savedResponse([{ ...surface, name: "draft" }]));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const first = renderHook(() => useStagedContext(), { wrapper });
    await waitFor(() => expect(first.result.current.canApply).toBe(true));
    act(() => first.result.current.updateRow(surface.id, { name: "draft" }));
    await act(async () => {
      expect((await first.result.current.applyDraft()).status).toBe(503);
    });
    const firstRequest = JSON.parse(String(fetch.mock.calls[0]?.[1]?.body));
    first.unmount();

    const updatedBase = {
      ...base,
      tokenTypes: base.tokenTypes.map((type) => ({
        ...type,
        values: type.values.map((row) =>
          row.id === surface.id ? { ...row, name: "server edit" } : row,
        ),
      })),
    };
    const updatedWrapper = ({ children }: { children: ReactNode }) =>
      createElement(StagedContextProvider, {
        projectId,
        baseManifest: updatedBase,
        children,
      });

    const restored = renderHook(() => useStagedContext(), {
      wrapper: updatedWrapper,
    });
    await waitFor(() => expect(restored.result.current.outcomeUnknown).toBe(true));
    expect(restored.result.current.isStaleDraft).toBe(true);
    expect(restored.result.current.canApply).toBe(true);

    await act(async () => {
      expect((await restored.result.current.applyDraft()).status).toBe(200);
    });
    const replay = JSON.parse(String(fetch.mock.calls[1]?.[1]?.body));
    expect(replay.requestId).toBe(firstRequest.requestId);
    expect(replay.changes).toEqual(firstRequest.changes);
    expect(restored.result.current.outcomeUnknown).toBe(false);
    await waitFor(() => {
      expect(
        localStorage.getItem("dso-workbench-pending-publish:" + projectId.toLowerCase()),
      ).toBeNull();
    });
  });

  it("preserves edits made after submission when a pending publish is restored", async () => {
    const pending = deferred<Response>();
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce(savedResponse([{ ...surface, name: "submitted" }]));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const first = renderHook(() => useStagedContext(), { wrapper });
    await waitFor(() => expect(first.result.current.canApply).toBe(true));
    act(() => first.result.current.updateRow(surface.id, { name: "submitted" }));
    let request!: Promise<Response>;
    act(() => {
      request = first.result.current.applyDraft();
    });
    act(() => first.result.current.updateRow(surface.id, { name: "later edit" }));
    await waitFor(() => {
      const draft = JSON.parse(
        localStorage.getItem("dso-workbench-staged-draft:" + projectId.toLowerCase())!,
      );
      expect(
        draft.draftModel.tokenTypes
          .flatMap((type: { values: Array<{ id: string; name: string }> }) => type.values)
          .find((row: { id: string }) => row.id === surface.id)?.name,
      ).toBe("later edit");
    });
    first.unmount();
    pending.reject(new Error("network"));
    expect((await request).status).toBe(503);

    const restored = renderHook(() => useStagedContext(), { wrapper });
    await waitFor(() => expect(restored.result.current.outcomeUnknown).toBe(true));
    expect(findRowById(restored.result.current.draftModel, surface.id)?.name).toBe(
      "later edit",
    );

    await act(async () => {
      expect((await restored.result.current.applyDraft()).status).toBe(200);
    });
    const replay = JSON.parse(String(fetch.mock.calls[1]?.[1]?.body));
    expect(
      replay.changes.find((change: { tokenId: string }) => change.tokenId === surface.id),
    ).toMatchObject({ name: { before: surface.name, after: "submitted" } });
    expect(findRowById(restored.result.current.draftModel, surface.id)?.name).toBe(
      "later edit",
    );
  });

  it("rejects contract-incompatible pending publish data", () => {
    const requestId = crypto.randomUUID();
    localStorage.setItem(
      "dso-workbench-pending-publish:" + projectId.toLowerCase(),
      JSON.stringify({
        version: 1,
        projectId,
        requestId,
        requestBody: JSON.stringify({
          requestId,
          projectId,
          changes: [{ tokenId: surface.id, references: [] }],
        }),
        requestBaseBody: JSON.stringify({
          projectId,
          changes: [{ tokenId: surface.id, references: [] }],
        }),
        submittedBaseModel: base,
        submittedDraftModel: base,
      }),
    );

    expect(() => loadPersistedPendingPublish(projectId)).toThrow(
      "Failed to load pending publish from local storage.",
    );
  });

  it("ends restored unknown state when replay receives a definite failure", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(
        Response.json(
          {
            ok: false,
            error: { code: "staged-changes-conflict", message: "Conflict." },
          },
          { status: 409 },
        ),
      );
    vi.spyOn(console, "error").mockImplementation(() => {});

    const first = renderHook(() => useStagedContext(), { wrapper });
    await waitFor(() => expect(first.result.current.canApply).toBe(true));
    act(() => first.result.current.updateRow(surface.id, { name: "draft" }));
    await act(async () => {
      await first.result.current.applyDraft();
    });
    first.unmount();

    const restored = renderHook(() => useStagedContext(), { wrapper });
    await waitFor(() => expect(restored.result.current.outcomeUnknown).toBe(true));
    await act(async () => {
      expect((await restored.result.current.applyDraft()).status).toBe(409);
    });
    expect(restored.result.current.outcomeUnknown).toBe(false);
    expect(
      localStorage.getItem("dso-workbench-pending-publish:" + projectId.toLowerCase()),
    ).toBeNull();
  });

  it("does not send a publish when its retry record cannot be persisted", async () => {
    const fetch = vi.spyOn(globalThis, "fetch");
    const setItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
      this: Storage,
      key,
      value,
    ) {
      if (key.startsWith("dso-workbench-pending-publish:")) {
        throw new DOMException("Storage unavailable", "QuotaExceededError");
      }
      setItem.call(this, key, value);
    });
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const hook = renderHook(() => useStagedContext(), { wrapper });
    await waitFor(() => expect(hook.result.current.canApply).toBe(true));
    act(() => hook.result.current.updateRow(surface.id, { name: "draft" }));

    await act(async () => {
      expect((await hook.result.current.applyDraft()).status).toBe(503);
    });
    expect(fetch).not.toHaveBeenCalled();
    expect(hook.result.current.saveError).toContain("Nothing was sent");
  });
});
