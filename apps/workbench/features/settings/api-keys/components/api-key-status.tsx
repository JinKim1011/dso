import type { ApiKeyStatus as ApiKeyStatusValue } from "@/features/settings/api-keys/types/api-key-view-model";
import { Text } from "@repo/ui";

const statusClass: Record<ApiKeyStatusValue, string> = {
  active: "text-content-success",
  expired: "text-content-tertiary",
  revoked: "text-content-error",
};

export function ApiKeyStatus({
  status,
  children,
}: {
  status: ApiKeyStatusValue;
  children: string;
}) {
  return (
    <Text as="span" variant="meta-xxs" className={statusClass[status]}>
      {children}
    </Text>
  );
}
