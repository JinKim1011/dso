import { getDatabasePool } from "@/server/database";
import { RateLimitUnavailableError, checkRateLimit } from "@/server/rate-limit";
import {
  ApiKeyNameConflictError,
  ProjectAccessDeniedError,
} from "@repo/application/errors";
import { authenticateSession } from "@repo/application/services/authentication";
import { createApiKey, listApiKeys } from "@repo/application/services/api-keys";
import { CONTRACT_LIMITS } from "@repo/contracts/validation/limit";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "./route";

vi.mock("@/server/database", () => ({ getDatabasePool: vi.fn() }));
vi.mock("@/server/rate-limit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/rate-limit")>();
  return { ...actual, checkRateLimit: vi.fn() };
});
vi.mock("@repo/application/services/authentication", () => ({
  authenticateSession: vi.fn(),
}));
vi.mock("@repo/application/services/api-keys", () => ({
  createApiKey: vi.fn(),
  listApiKeys: vi.fn(),
}));

const origin = "http://localhost:3000";
const projectId = "00000000-0000-4000-8000-000000000001";
const sessionId = "00000000-0000-4000-8000-000000000002";
const futureExpiration = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
const context = {
  sessionId,
  userId: "00000000-0000-4000-8000-000000000003",
};
const payload = {
  projectId,
  name: "Release Reader",
  expiresAt: futureExpiration,
  scope: "release:read" as const,
};
const created = {
  apiKey: {
    id: "00000000-0000-4000-8000-000000000004",
    projectId,
    name: payload.name,
    keyIdentifier: "0011223344556677",
    scope: "release:read" as const,
    expiresAt: payload.expiresAt,
  },
  credential: "dso_0011223344556677_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
};

function request(
  body = JSON.stringify(payload),
  headers: Record<string, string> = {},
): Request {
  return new Request(`${origin}/api/api-keys`, {
    method: "POST",
    headers: {
      origin,
      "content-type": "application/json",
      "x-dso-csrf": "1",
      cookie: `dso_session=${sessionId}`,
      ...headers,
    },
    body,
  });
}

function listRequest(query = `projectId=${projectId}`, cookie = sessionId): Request {
  return new Request(`${origin}/api/api-keys?${query}`, {
    headers: { cookie: `dso_session=${cookie}` },
  });
}

describe("GET /api/api-keys", () => {
  const listResult = {
    ok: true as const,
    apiKeys: [
      {
        id: "00000000-0000-4000-8000-000000000004",
        projectId,
        name: "Release Reader",
        keyIdentifier: "0011223344556677",
        scope: "release:read" as const,
        createdAt: "2026-11-01T00:00:00.000Z",
        expiresAt: "2026-12-01T00:00:00.000Z",
        revokedAt: null,
      },
    ],
  };

  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DATABASE_URL", "postgres://localhost/example");
    vi.stubEnv("DSO_WORKBENCH_ORIGIN", origin);
    vi.stubEnv("SESSION_COOKIE_NAME", "dso_session");
    vi.mocked(authenticateSession).mockResolvedValue(context);
    vi.mocked(listApiKeys).mockResolvedValue(listResult);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("returns project API-key metadata without exposing hashes or credentials", async () => {
    const result = await GET(listRequest());
    const body = await result.json();

    expect(result.status).toBe(200);
    expect(result.headers.get("cache-control")).toBe("no-store");
    expect(body).toEqual(listResult);
    expect(listApiKeys).toHaveBeenCalledWith(getDatabasePool(), context, { projectId });
    expect(JSON.stringify(body)).not.toMatch(/keyHash|credential|secret/i);
  });

  it("requires a session and a valid, single projectId", async () => {
    expect((await GET(listRequest(`projectId=${projectId}`, ""))).status).toBe(401);

    for (const query of [
      "",
      "projectId=invalid",
      `projectId=${projectId}&projectId=${projectId}`,
      `projectId=${projectId}&unexpected=true`,
    ]) {
      expect((await GET(listRequest(query))).status).toBe(400);
    }

    expect(listApiKeys).not.toHaveBeenCalled();
  });

  it("keeps the endpoint unavailable with API-key management disabled", async () => {
    vi.stubEnv("NODE_ENV", "production");

    expect((await GET(listRequest())).status).toBe(404);
    expect(authenticateSession).not.toHaveBeenCalled();
  });

  it("maps list access denials", async () => {
    vi.mocked(listApiKeys).mockRejectedValue(new ProjectAccessDeniedError());

    const result = await GET(listRequest());

    expect(result.status).toBe(403);
    expect(await result.json()).toMatchObject({
      error: { code: "project-access-denied" },
    });
  });
});

describe("POST /api/api-keys", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DATABASE_URL", "postgres://localhost/example");
    vi.stubEnv("DSO_WORKBENCH_ORIGIN", origin);
    vi.stubEnv("SESSION_COOKIE_NAME", "dso_session");
    vi.mocked(authenticateSession).mockResolvedValue(context);
    vi.mocked(createApiKey).mockResolvedValue(created);
    vi.mocked(checkRateLimit).mockResolvedValue({
      allowed: true,
      limit: 5,
      remaining: 4,
      resetAt: Date.now() + 3_600_000,
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("creates an API key for an authenticated admin and returns the credential once", async () => {
    const result = await POST(request());

    expect(result.status).toBe(201);
    expect(result.headers.get("cache-control")).toBe("no-store");
    expect(await result.json()).toEqual(created);
    expect(createApiKey).toHaveBeenCalledWith(getDatabasePool(), context, payload);
    expect(created).not.toHaveProperty("secret");
  });

  it.each(["production", "test", ""])(
    "is unavailable outside development: %s",
    async (environment) => {
      vi.stubEnv("NODE_ENV", environment);

      expect((await POST(request())).status).toBe(404);
      expect(getDatabasePool).not.toHaveBeenCalled();
    },
  );

  it("is available in production when API-key management is explicitly enabled", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DSO_API_KEY_MANAGEMENT_ENABLED", "true");

    expect((await POST(request())).status).toBe(201);
    expect(createApiKey).toHaveBeenCalled();
    expect(checkRateLimit).toHaveBeenCalledWith("api-key-create", [
      context.userId,
      projectId,
    ]);
  });

  it("returns 429 or 503 before API-key creation", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DSO_API_KEY_MANAGEMENT_ENABLED", "true");
    vi.mocked(checkRateLimit).mockResolvedValueOnce({
      allowed: false,
      limit: 5,
      remaining: 0,
      resetAt: Date.now() + 10_000,
    });
    expect((await POST(request())).status).toBe(429);

    vi.mocked(checkRateLimit).mockRejectedValueOnce(new RateLimitUnavailableError());
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await POST(request())).status).toBe(503);
    expect(createApiKey).not.toHaveBeenCalled();
  });

  it.each(["missing-origin", "foreign-origin", "missing-header", "cross-site"])(
    "rejects CSRF violations before authentication: %s",
    async (kind) => {
      const incoming = request();
      if (kind === "missing-origin") incoming.headers.delete("origin");
      if (kind === "foreign-origin") incoming.headers.set("origin", "http://evil.test");
      if (kind === "missing-header") incoming.headers.delete("x-dso-csrf");
      if (kind === "cross-site") incoming.headers.set("sec-fetch-site", "cross-site");

      expect((await POST(incoming)).status).toBe(403);
      expect(authenticateSession).not.toHaveBeenCalled();
      expect(createApiKey).not.toHaveBeenCalled();
    },
  );

  it("requires JSON and a session", async () => {
    expect((await POST(request("{}", { "content-type": "text/plain" }))).status).toBe(
      415,
    );
    expect((await POST(request("{}", { cookie: "" }))).status).toBe(401);
    expect(createApiKey).not.toHaveBeenCalled();
  });

  it("rejects malformed, unknown-field, invalid-scope, and expired requests", async () => {
    const invalidBodies = [
      "{",
      JSON.stringify({ ...payload, extra: true }),
      JSON.stringify({ ...payload, scope: "write" }),
      JSON.stringify({ ...payload, expiresAt: "2020-01-01T00:00:00.000Z" }),
      JSON.stringify({
        ...payload,
        expiresAt: new Date(Date.now() + 366 * 24 * 60 * 60 * 1000).toISOString(),
      }),
    ];

    for (const body of invalidBodies) {
      expect((await POST(request(body))).status).toBe(400);
    }
    expect(createApiKey).not.toHaveBeenCalled();
  });

  it("rejects oversized request bodies", async () => {
    const body = JSON.stringify(payload);
    const oversized = body + " ".repeat(CONTRACT_LIMITS.requestBodyBytes);

    expect((await POST(request(oversized))).status).toBe(413);
    expect(createApiKey).not.toHaveBeenCalled();
  });

  it.each(["editor", "publisher"])("maps a %s access denial to 403", async () => {
    vi.mocked(createApiKey).mockRejectedValue(new ProjectAccessDeniedError());

    const result = await POST(request());

    expect(result.status).toBe(403);
    expect(await result.json()).toMatchObject({
      error: { code: "project-access-denied" },
    });
  });

  it("maps duplicate API-key names to 409", async () => {
    vi.mocked(createApiKey).mockRejectedValue(new ApiKeyNameConflictError());

    const result = await POST(request());

    expect(result.status).toBe(409);
    expect(await result.json()).toMatchObject({
      error: { code: "api-key-name-conflict" },
    });
  });

  it("maps unexpected creation failures safely", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(createApiKey).mockRejectedValue(
      new Error(`database detail ${created.credential}`),
    );

    const result = await POST(request());
    const body = await result.json();

    expect(result.status).toBe(500);
    expect(JSON.stringify(body)).not.toContain(created.credential);
  });
});
