import { getDatabasePool } from "@/server/database";
import { getCurrentSession } from "@/server/current-session";
import { isTrustedMutationRequest } from "@/server/csrf";
import { readJsonBody } from "@/server/request-body";
import { createProject } from "@repo/application/services/projects";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

vi.mock("@/server/database", () => ({ getDatabasePool: vi.fn() }));
vi.mock("@/server/current-session", () => ({ getCurrentSession: vi.fn() }));
vi.mock("@/server/csrf", () => ({ isTrustedMutationRequest: vi.fn() }));
vi.mock("@/server/request-body", () => ({ readJsonBody: vi.fn() }));
vi.mock("@repo/application/services/projects", () => ({ createProject: vi.fn() }));

const origin = "http://localhost:3000";

function request(body: string): Request {
  return new Request(`${origin}/api/projects`, {
    method: "POST",
    headers: {
      origin,
      "content-type": "application/json",
      "x-dso-csrf": "1",
      cookie: "dso_session=test-session",
    },
    body,
  });
}

describe("POST /api/projects", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("NODE_ENV", "development");
    vi.mocked(isTrustedMutationRequest).mockReturnValue(true);
    vi.mocked(getCurrentSession).mockResolvedValue({
      userId: "00000000-0000-4000-8000-000000000001",
      sessionId: "00000000-0000-4000-8000-000000000002",
    });
    vi.mocked(readJsonBody).mockResolvedValue({ name: "Design System" });
    vi.mocked(getDatabasePool).mockReturnValue({} as never);
    vi.mocked(createProject).mockResolvedValue({
      project: {
        id: "00000000-0000-4000-8000-000000000003",
        name: "Design System",
        slug: "design-system",
        createdAt: "2026-12-04T14:00:00.000Z",
      },
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("creates a project for an authenticated user", async () => {
    const response = await POST(request(JSON.stringify({ name: "Design System" })));

    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toMatchObject({
      project: {
        name: "Design System",
        slug: "design-system",
      },
    });
  });

  it("requires authentication", async () => {
    vi.mocked(getCurrentSession).mockResolvedValue(null);

    const response = await POST(request(JSON.stringify({ name: "Design System" })));

    expect(response.status).toBe(401);
  });

  it("rejects unknown fields", async () => {
    vi.mocked(readJsonBody).mockResolvedValue({
      name: "Design System",
      slug: "manual",
    });

    const response = await POST(
      request(
        JSON.stringify({
          name: "Design System",
          slug: "manual",
        }),
      ),
    );

    expect(response.status).toBe(400);
  });
});
