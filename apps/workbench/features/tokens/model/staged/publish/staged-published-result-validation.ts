import type { TokenGraphViewModel } from "@/features/tokens/model/token/token-graph";
import type { SaveStagedChangesRequest } from "@repo/contracts/operation";
import type { Token, TokenReference } from "@repo/contracts/type";

export type PublishedStagedResultPayload = Record<string, unknown> & {
  ok: true;
  tokens: Token[];
  deletedTokenIds: string[];
  references: TokenReference[];
};

export type SavedRows = {
  tokens: Token[];
  deletedTokenIds: string[];
  references: TokenReference[];
};

export function validatePublishedStagedResult(
  result: PublishedStagedResultPayload,
  request: SaveStagedChangesRequest,
  base: TokenGraphViewModel,
): void {
  const createChanges = request.changes.filter((change) => change.operation === "create");
  const updateChanges = request.changes.filter((change) => change.operation === "update");
  const deleteChanges = request.changes.filter((change) => change.operation === "delete");

  const createIds = new Set(createChanges.map((change) => change.tokenId.toLowerCase()));
  const updateIds = new Set(updateChanges.map((change) => change.tokenId.toLowerCase()));
  const deleteIds = new Set(deleteChanges.map((change) => change.tokenId.toLowerCase()));
  const deletedIds = new Set(
    result.deletedTokenIds.map((tokenId) => tokenId.toLowerCase()),
  );

  if (
    deletedIds.size !== deleteIds.size ||
    [...deletedIds].some((tokenId) => !deleteIds.has(tokenId))
  ) {
    throw new Error("Deleted token response does not match delete operations.");
  }

  const baseTypes = new Map(
    base.tokenTypes.flatMap((type) =>
      type.values.map((row) => [row.id.toLowerCase(), type.id]),
    ),
  );
  const submittedTypeIds = new Map(
    createChanges.map((change) => [
      change.tokenId.toLowerCase(),
      change.tokenTypeId.toLowerCase(),
    ]),
  );
  const submittedIds = new Set(
    [...createIds, ...updateIds].map((tokenId) => tokenId.toLowerCase()),
  );

  const ids = new Set<string>();

  for (const token of result.tokens) {
    const id = token.id.toLowerCase();

    const expectedTypeId = createIds.has(id)
      ? submittedTypeIds.get(id)
      : baseTypes.get(id);

    if (
      !submittedIds.has(id) ||
      ids.has(id) ||
      deleteIds.has(id) ||
      token.projectId.toLowerCase() !== request.projectId.toLowerCase() ||
      token.tokenTypeId.toLowerCase() !== expectedTypeId?.toLowerCase()
    ) {
      throw new Error("Unexpected token in save response.");
    }

    ids.add(id);
  }
  if (ids.size !== submittedIds.size) {
    throw new Error("Incomplete save response.");
  }

  const survivingIds = new Set([
    ...base.tokenTypes
      .flatMap((type) => type.values)
      .map((row) => row.id.toLowerCase())
      .filter((id) => !deleteIds.has(id)),
    ...createIds,
  ]);

  const slots = new Set<string>();

  for (const reference of result.references) {
    const key = `${reference.referencingTokenId.toLowerCase()}:${reference.slot}`;

    if (
      !survivingIds.has(reference.referencingTokenId.toLowerCase()) ||
      !survivingIds.has(reference.referencedTokenId.toLowerCase()) ||
      reference.projectId.toLowerCase() !== request.projectId.toLowerCase() ||
      slots.has(key)
    ) {
      throw new Error("Unexpected reference in save response.");
    }

    slots.add(key);
  }
}
