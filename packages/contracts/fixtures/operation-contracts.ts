// represents operation request fixtures for parser and domain validation unit tests.
import { fixtureIds } from "@repo/contracts/fixtures/ids";

import type {
  AddTokenReferenceRequest,
  ChangeTokenTypeParentRequest,
  CreateApiKeyRequest,
  CreateApiKeyResponse,
  DownloadReleaseRequest,
  LoginRequest,
  PublishReleaseRequest,
  RevokeApiKeyRequest,
  UpdateTokenRequest,
} from "@repo/contracts/operation";

export const loginRequest = {
  email: "developer@example.test",
  password: "not-a-real-password",
} satisfies LoginRequest;

export const addReferenceRequest = {
  projectId: fixtureIds.project,
  referencingTokenId: fixtureIds.modeToken,
  referencedTokenId: fixtureIds.singleToken,
  slot: "light",
} satisfies AddTokenReferenceRequest;

export const changeParentRequest = {
  projectId: fixtureIds.project,
  tokenTypeId: fixtureIds.semanticTokenType,
  parentTypeId: fixtureIds.primitiveTokenType,
} satisfies ChangeTokenTypeParentRequest;

export const publishRequest = {
  projectId: fixtureIds.project,
  releaseId: fixtureIds.release,
} satisfies PublishReleaseRequest;

const futureApiKeyExpiration = new Date(
  Date.now() + 365 * 24 * 60 * 60 * 1000,
).toISOString();

export const createApiKeyRequest = {
  projectId: fixtureIds.project,
  name: "CLI Release Reader",
  expiresAt: futureApiKeyExpiration,
  scope: "release:read",
} satisfies CreateApiKeyRequest;

export const apiKeyKeyIdentifier = "0011223344556677";
export const apiKeySecret = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
export const apiKeyCredential = `dso_${apiKeyKeyIdentifier}_${apiKeySecret}` as const;

export const createApiKeyResponse = {
  apiKey: {
    id: fixtureIds.apiKey,
    projectId: fixtureIds.project,
    name: createApiKeyRequest.name,
    keyIdentifier: apiKeyKeyIdentifier,
    scope: "release:read",
    expiresAt: createApiKeyRequest.expiresAt,
  },
  credential: apiKeyCredential,
} satisfies CreateApiKeyResponse;

export const revokeApiKeyRequest = {
  projectId: fixtureIds.project,
  apiKeyId: fixtureIds.apiKey,
} satisfies RevokeApiKeyRequest;

export const downloadReleaseRequest = {
  releaseId: fixtureIds.release,
} satisfies DownloadReleaseRequest;

export const updateTokenRequest = {
  projectId: fixtureIds.project,
  tokenId: fixtureIds.modeToken,
  name: "surface",
  cssVar: "--color-surface",
  value: { kind: "modes" },
} satisfies UpdateTokenRequest;
