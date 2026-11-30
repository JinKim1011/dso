import { mapApiError } from "@/server/api-error";
import { isTrustedMutationRequest } from "@/server/csrf";
import { getCurrentSession } from "@/server/current-session";
import { getDatabasePool } from "@/server/database";
import { isApiKeyManagementEnabled } from "@/server/env";
import { checkRateLimit, rateLimitResponse } from "@/server/rate-limit";
import { readJsonBody } from "@/server/request-body";
import { createApiKey, listApiKeys } from "@repo/application/services/api-keys";
import type { CreateApiKeyResponse } from "@repo/contracts/operation";
import {
  parseCreateApiKeyRequest,
  parseListApiKeysRequest,
} from "@repo/contracts/validation/operations/api-keys";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function failure(status: number, code: string, message: string): Response {
  return Response.json(
    { ok: false, error: { code, message } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET(request: Request): Promise<Response> {
  if (!isApiKeyManagementEnabled(process.env)) {
    return failure(404, "not-found", "Not found.");
  }

  try {
    const context = await getCurrentSession(request);
    if (!context) {
      return failure(401, "authentication-required", "Authentication is required.");
    }

    const url = new URL(request.url);
    const projectIds = url.searchParams.getAll("projectId");
    const parsed = parseListApiKeysRequest(Object.fromEntries(url.searchParams));

    if (!parsed.success || projectIds.length > 1) {
      return Response.json(
        {
          ok: false,
          error: {
            code: "invalid-request",
            message: "The request is not valid.",
            issues: parsed.success
              ? [
                  {
                    field: "projectId",
                    code: "duplicate-field",
                    message: "projectId must be provided once.",
                  },
                ]
              : parsed.issues,
          },
        },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    return Response.json(await listApiKeys(getDatabasePool(), context, parsed.value), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return mapApiError(error);
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!isApiKeyManagementEnabled(process.env)) {
    return failure(404, "not-found", "Not found.");
  }

  try {
    if (!isTrustedMutationRequest(request, process.env)) {
      return failure(403, "request-rejected", "The request was rejected.");
    }

    const mediaType = request.headers.get("content-type")?.split(";", 1)[0]?.trim();
    if (mediaType?.toLowerCase() !== "application/json") {
      return failure(
        415,
        "unsupported-media-type",
        "Content-Type must be application/json.",
      );
    }

    const context = await getCurrentSession(request);
    if (!context) {
      return failure(401, "authentication-required", "Authentication is required.");
    }

    const parsed = parseCreateApiKeyRequest(await readJsonBody(request));
    if (!parsed.success) {
      return Response.json(
        {
          ok: false,
          error: {
            code: "invalid-request",
            message: "The request is not valid.",
            issues: parsed.issues,
          },
        },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    if (process.env.NODE_ENV === "production") {
      const decision = await checkRateLimit("api-key-create", [
        context.userId,
        parsed.value.projectId.toLowerCase(),
      ]);

      if (!decision.allowed) return rateLimitResponse(decision);
    }

    const result: CreateApiKeyResponse = await createApiKey(
      getDatabasePool(),
      context,
      parsed.value,
    );

    return Response.json(result, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return mapApiError(error);
  }
}
