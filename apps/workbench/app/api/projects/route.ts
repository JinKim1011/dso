import { mapApiError } from "@/server/api-error";
import { isTrustedMutationRequest } from "@/server/csrf";
import { getCurrentSession } from "@/server/current-session";
import { getDatabasePool } from "@/server/database";
import { readJsonBody } from "@/server/request-body";
import { checkRateLimit, rateLimitResponse } from "@/server/rate-limit";
import { createProject } from "@repo/application/services/projects";
import type { CreateProjectResponse } from "@repo/contracts/operation";
import { parseCreateProjectRequest } from "@repo/contracts/validation/operations/projects";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  try {
    if (!isTrustedMutationRequest(request, process.env)) {
      return Response.json(
        {
          ok: false,
          error: {
            code: "request-rejected",
            message: "The request was rejected.",
          },
        },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }

    const mediaType = request.headers.get("content-type")?.split(";", 1)[0]?.trim();
    if (mediaType?.toLowerCase() !== "application/json") {
      return Response.json(
        {
          ok: false,
          error: {
            code: "unsupported-media-type",
            message: "Content-Type must be application/json.",
          },
        },
        { status: 415, headers: { "Cache-Control": "no-store" } },
      );
    }

    const context = await getCurrentSession(request);
    if (!context) {
      return Response.json(
        {
          ok: false,
          error: {
            code: "authentication-required",
            message: "Authentication is required.",
          },
        },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    const parsed = parseCreateProjectRequest(await readJsonBody(request));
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
      const decision = await checkRateLimit("project-create", [context.userId]);
      if (!decision.allowed) {
        return rateLimitResponse(decision);
      }
    }

    const result: CreateProjectResponse = await createProject(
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
