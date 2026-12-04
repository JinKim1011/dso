import type { StagedImpactGroup } from "@/features/tokens/model/staged/change/staged-change";
import type { TokenGraphViewModel } from "@/features/tokens/model/token/token-graph";
import { buildChangedRows } from "@/features/tokens/model/staged/draft/staged-graph-model";
import type {
  PublishStagedChangesRequest,
  SaveStagedChangesRequest,
} from "@repo/contracts/operation";
import { CONTRACT_LIMITS } from "@repo/contracts/validation/limit";

export type PendingPublishSnapshot = {
  request: PublishStagedChangesRequest;
  requestBody: string;
  requestBaseBody: string;
  submittedBaseModel: TokenGraphViewModel;
  submittedDraftModel: TokenGraphViewModel;
  impactGroups: StagedImpactGroup[];
};

export type PreparedPublishRequest =
  | {
      ok: true;
      request: PublishStagedChangesRequest;
      requestBody: string;
      requestBaseBody: string;
      submittedBaseModel: TokenGraphViewModel;
      submittedDraftModel: TokenGraphViewModel;
    }
  | {
      ok: false;
      status: 400 | 413;
      message: string;
    };

export function prepareStagedPublish({
  projectId,
  baseModel,
  draftModel,
  impactGroups,
  currentPending,
}: {
  projectId: string;
  baseModel: TokenGraphViewModel;
  draftModel: TokenGraphViewModel;
  impactGroups: StagedImpactGroup[];
  currentPending: PendingPublishSnapshot | null;
}): PreparedPublishRequest {
  const rows = currentPending
    ? []
    : buildChangedRows(baseModel, draftModel, impactGroups);

  if (!currentPending && rows.length === 0) {
    return {
      ok: false,
      status: 400,
      message: "No staged changes.",
    };
  }

  const requestBase: SaveStagedChangesRequest = {
    projectId,
    changes: rows.map((row) => row.change),
  };
  const request = currentPending?.request ?? {
    requestId: crypto.randomUUID(),
    ...requestBase,
  };
  const requestBody = currentPending?.requestBaseBody ?? JSON.stringify(requestBase);
  const bodyToSend = currentPending?.requestBody ?? JSON.stringify(request);
  const submittedBaseModel = currentPending?.submittedBaseModel ?? baseModel;
  const submittedDraftModel = currentPending?.submittedDraftModel ?? draftModel;

  if (
    request.changes.length > CONTRACT_LIMITS.collectionItems ||
    new TextEncoder().encode(bodyToSend).byteLength > CONTRACT_LIMITS.requestBodyBytes
  ) {
    return {
      ok: false,
      status: 413,
      message:
        "The staged batch exceeds the push limit. Reduce the number or size of staged changes before pushing.",
    };
  }

  return {
    ok: true,
    request,
    requestBody: bodyToSend,
    requestBaseBody: requestBody,
    submittedBaseModel,
    submittedDraftModel,
  };
}
