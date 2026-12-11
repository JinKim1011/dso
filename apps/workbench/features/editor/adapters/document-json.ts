import {
  SOURCE_DOCUMENT_SCHEMA_VERSION,
  type AgentContext,
  type Document,
} from "@repo/contracts/source-document";

export function serializeDocument(document: Document): string {
  return JSON.stringify(document, null, 2);
}

export function parseDocument(json: string): Document {
  let value: unknown;

  try {
    value = JSON.parse(json);
  } catch {
    throw new TypeError("Source document JSON is invalid.");
  }

  if (!isSourceDocument(value)) {
    throw new TypeError("Source document has an unsupported structure.");
  }

  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSourceDocument(value: unknown): value is Document {
  if (!isRecord(value)) return false;
  if (value.schemaVersion !== SOURCE_DOCUMENT_SCHEMA_VERSION) return false;
  if (typeof value.name !== "string") return false;
  if (!isAgentContext(value.agentContext)) return false;
  if (!Array.isArray(value.tokenTypes)) return false;
  if (!Array.isArray(value.tokens)) return false;
  if (!Array.isArray(value.references)) return false;

  return true;
}

function isAgentContext(value: unknown): value is AgentContext {
  if (!isRecord(value)) return false;

  return (
    typeof value.purpose === "string" &&
    typeof value.usage === "string" &&
    typeof value.constraints === "string"
  );
}
