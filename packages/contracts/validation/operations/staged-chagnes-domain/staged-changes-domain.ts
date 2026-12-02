import type { SaveStagedChangesRequest } from "@repo/contracts/operation";
import type { Token, TokenReference, TokenType } from "@repo/contracts/type";
import { isNoOp } from "@repo/contracts/validation/operations/staged-chagnes-domain/staged-changes-equality";
import { validateStagedChangesFinalState } from "@repo/contracts/validation/operations/staged-chagnes-domain/staged-changes-final-validation";
import {
  createStagedChangesIndexes,
  type StagedChangesIndexes,
} from "@repo/contracts/validation/operations/staged-chagnes-domain/staged-changes-index";
import { validateStagedChangesPreflight } from "@repo/contracts/validation/operations/staged-chagnes-domain/staged-changes-preflight";
import type { StagedChangesDomainIssue } from "@repo/contracts/validation/operations/staged-chagnes-domain/staged-changes-preflight";
import { applyStagedChanges } from "@repo/contracts/validation/operations/staged-chagnes-domain/staged-changes-state";

export type { StagedChangesDomainIssue } from "@repo/contracts/validation/operations/staged-chagnes-domain/staged-changes-preflight";

export type StagedChangesDomainResult =
  | { success: true; tokens: Token[]; references: TokenReference[] }
  | { success: false; issues: StagedChangesDomainIssue[] };

export function validateSaveStagedChanges(
  request: SaveStagedChangesRequest,
  tokens: readonly Token[],
  tokenTypes: readonly TokenType[],
  references: readonly TokenReference[],
): StagedChangesDomainResult {
  const indexes: StagedChangesIndexes = createStagedChangesIndexes(
    tokens,
    tokenTypes,
    references,
  );

  const issues = validateStagedChangesPreflight(request, indexes, references);
  if (issues.length > 0) {
    return { success: false, issues };
  }

  const proposed = applyStagedChanges(
    request.changes,
    indexes.tokenById,
    indexes.currentReferences,
    request.projectId.toLowerCase(),
  );
  const finalIssues = validateStagedChangesFinalState(
    request,
    proposed,
    indexes,
    tokenTypes,
  );
  if (finalIssues.length > 0) {
    return { success: false, issues: finalIssues };
  }

  const finalTokens = Array.from(proposed.tokens.values());
  if (isNoOp(finalTokens, proposed.references, tokens, references, indexes.tokenById)) {
    return {
      success: false,
      issues: [
        {
          code: "no-changes",
          tokenId: request.changes[0]?.tokenId ?? "",
          field: "changes",
          message: "The staged operations do not change the final state.",
        },
      ],
    };
  }

  return {
    success: true,
    tokens: finalTokens,
    references: proposed.references,
  };
}
