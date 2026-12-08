import type {
  Component,
  DocumentTemplate,
  Project,
  Release,
  Token,
  TokenReference,
  TokenReferenceSlot,
  TokenType,
  TokenValue,
} from "@repo/contracts/type";
import type { ApiKeyScope } from "@repo/contracts/validation/enum";

export type LoginRequest = {
  email: string;
  password: string;
};

export type AuthenticatedUser = {
  id: string;
  email: string;
};

export type LoginResponse = {
  user: AuthenticatedUser;
  expiresAt: string;
};

export type CreateProjectRequest = {
  name: string;
};

export type CreateProjectResponse = {
  project: Project;
};

export type ProjectListEntry = Project & {
  memberCount: number;
};

export type SessionLookupResponse = {
  user: AuthenticatedUser;
};

export type UpdateTokenRequest = {
  projectId: string;
  tokenId: string;
  name: string;
  cssVar: string | null;
  value: TokenValue;
};

export type AddTokenReferenceRequest = {
  projectId: string;
  referencingTokenId: string;
  referencedTokenId: string;
  slot: TokenReferenceSlot;
};

export type ChangeTokenTypeParentRequest = {
  projectId: string;
  tokenTypeId: string;
  parentTypeId: string | null;
};

// The caller’s user identity should come from the authenticated session
// , not from an untrusted request field.
export type PublishReleaseRequest = {
  projectId: string;
  releaseId: string;
};

export type CreateApiKeyRequest = {
  projectId: string;
  name: string;
};

export type CreateApiKeyResponse = {
  apiKey: {
    id: string;
    projectId: string;
    name: string;
    keyIdentifier: string;
    scope: ApiKeyScope;
    expiresAt: string;
  };
  credential: string;
};

export type ListApiKeysRequest = {
  projectId: string;
};

export type ApiKeyListItem = {
  id: string;
  projectId: string;
  name: string;
  keyIdentifier: string;
  scope: ApiKeyScope;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
};

export type ListApiKeysResponse = {
  ok: true;
  apiKeys: ApiKeyListItem[];
};

export type RevokeApiKeyRequest = {
  projectId: string;
  apiKeyId: string;
};

export type DownloadReleaseRequest = {
  releaseId: string;
};

export type PublishedReleaseResponse = {
  schemaVersion: 1;
  release: Release;
} & PublishedReleaseSnapshot;

export type ReleaseSignature = {
  algorithm: "Ed25519";
  keyId: string;
  value: string;
};

export type SignedPublishedReleaseResponse = PublishedReleaseResponse & {
  signature: ReleaseSignature;
};

export type PublishedReleaseSnapshot = {
  tokenTypes: TokenType[];
  tokens: Token[];
  references: TokenReference[];
  components: Component[];
  templates: DocumentTemplate[];
};

export type ReferenceChange = {
  slot: TokenReferenceSlot;
  beforeTokenId: string | null;
  afterTokenId: string | null;
};

export type CreateStagedTokenChange = {
  operation: "create";
  tokenId: string;
  tokenTypeId: string;
  name: string;
  value: TokenValue;
  references: ReferenceChange[];
};

export type UpdateStagedTokenChange = {
  operation: "update";
  tokenId: string;
  name?: {
    before: string;
    after: string;
  };
  value?: {
    before: TokenValue;
    after: TokenValue;
  };
  references: ReferenceChange[];
};

export type DeleteStagedTokenChange = {
  operation: "delete";
  tokenId: string;
  name: string;
  value: TokenValue;
  references: ReferenceChange[];
};

export type StagedTokenChange =
  CreateStagedTokenChange | UpdateStagedTokenChange | DeleteStagedTokenChange;

export type SaveStagedChangesRequest = {
  projectId: string;
  changes: StagedTokenChange[];
};

type ApiFailureResponse = {
  ok: false;
  error: {
    code: string;
    message: string;
    correlationId?: string;
    issues?: readonly {
      code: string;
      message: string;
      field?: string;
      tokenId?: string;
      referencedTokenId?: string;
    }[];
  };
};

export type SaveStagedChangesResponse =
  | {
      ok: true;
      tokens: Token[];
      deletedTokenIds: string[];
      references: TokenReference[];
    }
  | ApiFailureResponse;

export type PublishStagedChangesResult = {
  release: Release;
  tokens: Token[];
  deletedTokenIds: string[];
  references: TokenReference[];
};

export type PublishStagedChangesRequest = SaveStagedChangesRequest & {
  requestId: string;
};

export type PublishStagedChangesResponse =
  ({ ok: true } & PublishStagedChangesResult) | ApiFailureResponse;
