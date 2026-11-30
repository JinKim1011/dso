import type { ApiKeyStatus as ApiKeyStatusValue } from "@/features/settings/api-keys/types/api-key-view-model";
import { Text } from "@repo/ui";

const statusClass: Record<ApiKeyStatusValue, string> = {
  active: "text-content-secondary",
  expired: "text-content-quaternary",
  revoked: "text-content-quaternary",
};

export function ApiKeyStatus({
  status,
  children,
}: {
  status: ApiKeyStatusValue;
  children: string;
}) {
  return (
    <Text as="span" variant="meta-xs" className={statusClass[status]}>
      {children}
    </Text>
  );
}
