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
import type { Token, TokenReference } from "@repo/contracts/type";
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

describe("staged save reconciliation", () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("reconciles a created row and a deleted row into base and draft state", async () => {
    const primitiveType = base.tokenTypes.find((type) => type.kind === "primitive")!;
    let createdId = "";
    const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      const body = JSON.parse(String(init?.body));
      const createChange = body.changes.find(
        (change: { operation: string }) => change.operation === "create",
      );
      createdId = createChange.tokenId;
      const created: Token = {
        id: createdId,
        projectId,
        tokenTypeId: primitiveType.id,
        name: createChange.name,
        cssVar: null,
        value: createChange.value,
      };
      return savedResponse([created], [], [surface.id]);
    });
    const hook = renderHook(() => useStagedContext(), { wrapper });
    await waitFor(() => expect(hook.result.current.canApply).toBe(true));

    act(() => {
      const createdId = hook.result.current.addToken(primitiveType.id);
      hook.result.current.updateRow(createdId, {
        name: "created-token",
        value: { kind: "single", value: "#123456" },
      });
      hook.result.current.deleteToken(surface.id);
    });

    await act(async () => {
      await hook.result.current.applyDraft();
    });

    expect(fetch).toHaveBeenCalledOnce();
    const reconciledCreatedId = fetch.mock.calls.length
      ? JSON.parse(String(fetch.mock.calls[0]?.[1]?.body)).changes.find(
          (change: { operation: string }) => change.operation === "create",
        ).tokenId
      : "";
    expect(findRowById(hook.result.current.baseModel, reconciledCreatedId)?.name).toBe(
      "created-token",
    );
    expect(findRowById(hook.result.current.baseModel, surface.id)).toBeUndefined();
    expect(findRowById(hook.result.current.draftModel, reconciledCreatedId)?.name).toBe(
      "created-token",
    );
    expect(findRowById(hook.result.current.draftModel, surface.id)).toBeUndefined();
    expect(hook.result.current.changedRowCount).toBe(0);
  });

  it("preserves later edits to a created row after reconciliation", async () => {
    const primitiveType = base.tokenTypes.find((type) => type.kind === "primitive")!;
    const created: Token = {
      id: crypto.randomUUID(),
      projectId,
      tokenTypeId: primitiveType.id,
      name: "sent-name",
      cssVar: null,
      value: { kind: "single", value: "#111111" },
    };
    const pending = deferred<Response>();
    vi.spyOn(globalThis, "fetch").mockReturnValue(pending.promise);
    const hook = renderHook(() => useStagedContext(), { wrapper });
    await waitFor(() => expect(hook.result.current.canApply).toBe(true));

    let createdId = "";
    act(() => {
      createdId = hook.result.current.addToken(primitiveType.id);
      hook.result.current.updateRow(createdId, {
        name: "sent-name",
        value: created.value,
      });
    });
    let request!: Promise<Response>;
    act(() => {
      request = hook.result.current.applyDraft();
    });
    act(() => {
      hook.result.current.updateRow(createdId, { name: "later-name" });
    });

    pending.resolve(savedResponse([{ ...created, id: createdId }]));
    await act(async () => {
      await request;
    });

    expect(findRowById(hook.result.current.baseModel, createdId)?.name).toBe("sent-name");
    expect(findRowById(hook.result.current.draftModel, createdId)?.name).toBe(
      "later-name",
    );
    expect(hook.result.current.changedRows[0]?.change).toEqual(
      expect.objectContaining({
        operation: "update",
        tokenId: createdId,
        name: { before: "sent-name", after: "later-name" },
      }),
    );
  });

  it("merges later slot edits without restoring previously saved slots", async () => {
    const pending = deferred<Response>();
    vi.spyOn(globalThis, "fetch").mockReturnValue(pending.promise);
    const hook = renderHook(() => useStagedContext(), { wrapper });
    await waitFor(() => expect(hook.result.current.canApply).toBe(true));
    const original = findRowById(base, surface.id)!;
    act(() =>
      hook.result.current.updateRow(surface.id, {
        references: { ...original.references, light: undefined },
      }),
    );
    let request!: Promise<Response>;
    act(() => {
      request = hook.result.current.applyDraft();
    });
    act(() =>
      hook.result.current.updateRow(surface.id, {
        references: { ...original.references, light: undefined, dark: undefined },
      }),
    );
    await act(async () => {
      pending.resolve(
        savedResponse(
          [surface],
          referencesFor(surface.id).filter((ref) => ref.slot !== "light"),
        ),
      );
      await request;
    });
    const row = hook.result.current.changedRows[0]!;
    expect(row.change.references).toEqual([
      { slot: "dark", beforeTokenId: original.references!.dark, afterTokenId: null },
    ]);
  });

  it("keeps a later revert as a new staged change after the save completes", async () => {
    const pending = deferred<Response>();
    vi.spyOn(globalThis, "fetch").mockReturnValue(pending.promise);
    const hook = renderHook(() => useStagedContext(), { wrapper });
    await waitFor(() => expect(hook.result.current.canApply).toBe(true));
    act(() => hook.result.current.updateRow(surface.id, { name: "sent" }));
    let request!: Promise<Response>;
    act(() => {
      request = hook.result.current.applyDraft();
    });
    act(() => hook.result.current.updateRow(surface.id, { name: surface.name }));
    await act(async () => {
      pending.resolve(
        savedResponse([{ ...surface, name: "sent" }], referencesFor(surface.id)),
      );
      await request;
    });
    expect(hook.result.current.changedRows[0]?.change.name).toEqual({
      before: "sent",
      after: surface.name,
    });
  });
});
