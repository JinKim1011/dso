import {
  createApiKeyRequest,
  revokeApiKeyRequest,
} from "@repo/contracts/fixtures/operation-contracts";
import {
  parseListApiKeysRequest,
  parseRevokeApiKeyBody,
  parseCreateApiKeyRequest,
  parseRevokeApiKeyRequest,
} from "@repo/contracts/validation/operations/api-keys";
import { describe, expect, it } from "vitest";

describe("RevokeApiKeyRequest and CreateApiKeyRequest operation parsers", () => {
  it("parses API-key requests", () => {
    expect(parseCreateApiKeyRequest(createApiKeyRequest)).toMatchObject({
      success: true,
    });
    expect(parseRevokeApiKeyRequest(revokeApiKeyRequest)).toMatchObject({
      success: true,
    });
  });

  it("rejects unknown API-key creation fields", () => {
    expect(
      parseCreateApiKeyRequest({
        ...createApiKeyRequest,
        expiresAt: "not-a-date",
        scope: "write",
      }),
    ).toMatchObject({
      success: false,
      issues: [
        { field: "expiresAt", code: "unknown-field" },
        { field: "scope", code: "unknown-field" },
      ],
    });
  });

  it("trims and returns a valid API-key name", () => {
    expect(
      parseCreateApiKeyRequest({
        ...createApiKeyRequest,
        name: "  Release Reader  ",
      }),
    ).toMatchObject({
      success: true,
      value: { name: "Release Reader" },
    });
  });

  it.each(["", "배포 키", "Release.Reader"])(
    "rejects unsupported API-key name %s",
    (name) => {
      expect(
        parseCreateApiKeyRequest({
          ...createApiKeyRequest,
          name,
        }),
      ).toMatchObject({
        success: false,
        issues: [expect.objectContaining({ field: "name" })],
      });
    },
  );

  it("parses an API-key list request and rejects unknown query fields", () => {
    expect(parseListApiKeysRequest({ projectId: createApiKeyRequest.projectId })).toEqual(
      {
        success: true,
        value: { projectId: createApiKeyRequest.projectId },
      },
    );

    expect(
      parseListApiKeysRequest({
        projectId: createApiKeyRequest.projectId,
        keyHash: "must-not-be-queried",
      }),
    ).toMatchObject({
      success: false,
      issues: [{ field: "keyHash", code: "unknown-field" }],
    });
  });

  it("parses only the project ID from a revoke route body", () => {
    expect(
      parseRevokeApiKeyBody({
        projectId: revokeApiKeyRequest.projectId,
        apiKeyId: revokeApiKeyRequest.apiKeyId,
      }),
    ).toMatchObject({
      success: false,
      issues: [{ field: "apiKeyId", code: "unknown-field" }],
    });

    expect(parseRevokeApiKeyBody({ projectId: revokeApiKeyRequest.projectId })).toEqual({
      success: true,
      value: { projectId: revokeApiKeyRequest.projectId },
    });
  });
});
