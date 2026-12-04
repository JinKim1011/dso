import { isRecord } from "@repo/contracts/validation/operations/common";

export function formatStagedPublishErrorPayload(payload: unknown): string | null {
  if (
    !isRecord(payload) ||
    !isRecord(payload.error) ||
    typeof payload.error.message !== "string"
  ) {
    return null;
  }

  let message = `${payload.error.message} Your draft was preserved.`;

  if (!Array.isArray(payload.error.issues)) {
    return message;
  }

  const details = payload.error.issues
    .filter(isRecord)
    .map((issue) =>
      [
        typeof issue.tokenId === "string" ? issue.tokenId : undefined,
        typeof issue.field === "string" ? issue.field : undefined,
        typeof issue.message === "string" ? issue.message : undefined,
      ]
        .filter(Boolean)
        .join(": "),
    )
    .filter(Boolean);

  if (details.length) {
    message += ` ${details.join("; ")}`;
  }
  return message;
}

export async function readStagedPublishErrorMessage(
  response: Response,
): Promise<string | null> {
  try {
    return formatStagedPublishErrorPayload(await response.clone().json());
  } catch (error) {
    console.warn("Could not read push error response.", error);
    return null;
  }
}
