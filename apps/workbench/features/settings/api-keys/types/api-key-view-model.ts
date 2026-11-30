import type { ApiKeyListItem } from "@repo/contracts/operation";

export type ApiKeyStatus = "active" | "expired" | "revoked";

export type ApiKeyViewModel = {
  id: string;
  name: string;
  maskedKey: string;
  status: ApiKeyStatus;
  statusText: string;
};

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}

export function buildApiKeyViewModel(
  apiKey: ApiKeyListItem,
  now = new Date(),
): ApiKeyViewModel {
  const base = {
    id: apiKey.id,
    name: apiKey.name,
    maskedKey: `dso_${apiKey.keyIdentifier}_****************`,
  };

  if (apiKey.revokedAt) {
    return {
      ...base,
      status: "revoked",
      statusText: `REVOKED, ${formatDate(apiKey.revokedAt)}`,
    };
  }

  const expiresAt = new Date(apiKey.expiresAt);
  if (expiresAt.getTime() <= now.getTime()) {
    return {
      ...base,
      status: "expired",
      statusText: `EXPIRED, ${formatDate(apiKey.expiresAt)}`,
    };
  }

  const days = Math.max(1, Math.ceil((expiresAt.getTime() - now.getTime()) / 86_400_000));

  return {
    ...base,
    status: "active",
    statusText: `ACTIVE, ${days} ${days === 1 ? "day" : "days"} left`,
  };
}
