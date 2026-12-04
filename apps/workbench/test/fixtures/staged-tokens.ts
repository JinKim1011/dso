import { buildTokenGraphViewModel } from "@/features/tokens/adapters/database/build-token-graph-view-model";
import { StagedContextProvider } from "@/features/tokens/state/staged-context";
import type { Token, TokenReference } from "@repo/contracts/type";
import { validSeed } from "@repo/seed-data/valid-seed";
import { createElement, type ReactNode } from "react";

export const projectId = validSeed.projects[0]!.id;
export const base = buildTokenGraphViewModel(
  validSeed.tokenTypes,
  validSeed.tokens,
  validSeed.tokenReferences,
);
export const surface = validSeed.tokens.find(
  (token) =>
    token.name === "default" &&
    token.tokenTypeId ===
      validSeed.tokenTypes.find(
        (type) => type.category === "color" && type.name === "surface",
      )?.id,
)!;
export const other = validSeed.tokens.find(
  (token) =>
    token.name === "muted" &&
    token.tokenTypeId ===
      validSeed.tokenTypes.find(
        (type) => type.category === "color" && type.name === "surface",
      )?.id,
)!;

export function wrapper({ children }: { children: ReactNode }) {
  return createElement(StagedContextProvider, {
    projectId,
    baseManifest: base,
    children,
  });
}

export function savedResponse(
  tokens: Token[],
  references: TokenReference[] = [],
  deletedTokenIds: string[] = [],
) {
  return Response.json({
    ok: true,
    release: validSeed.releases[0],
    tokens,
    deletedTokenIds,
    references,
  });
}

export function referencesFor(tokenId: string) {
  return validSeed.tokenReferences.filter(
    (reference) => reference.referencingTokenId === tokenId,
  );
}

export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}
