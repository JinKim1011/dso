import { ApiKeyMaskedKey } from "@/features/settings/api-keys/components/api-key-masked-key";
import { ApiKeyRevokeButton } from "@/features/settings/api-keys/components/api-key-revoke-button";
import { ApiKeyStatus } from "@/features/settings/api-keys/components/api-key-status";
import type { ApiKeyViewModel } from "@/features/settings/api-keys/types/api-key-view-model";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
} from "@repo/ui";

type ApiKeysTableProps = {
  projectId: string;
  apiKeys: ApiKeyViewModel[];
  onRevoked: () => Promise<void>;
};

export function ApiKeysTable({ projectId, apiKeys, onRevoked }: ApiKeysTableProps) {
  return (
    <div className="overflow-hidden">
      <Table
        aria-label="API keys"
        className="mb-regular w-full max-w-2xl"
        columnGap="microPlus"
      >
        <TableHeader>
          <TableRow>
            <TableHeaderCell className="w-[25%]">Name</TableHeaderCell>
            <TableHeaderCell className="w-[40%] text-center">Key</TableHeaderCell>
            <TableHeaderCell className="w-[35%]">Status</TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {apiKeys.map((apiKey) => (
            <TableRow key={apiKey.id}>
              <TableCell>
                <Text
                  as="span"
                  variant="label-xs"
                  className="text-content-secondary max-w-full min-w-0 truncate font-sans"
                  title={apiKey.name}
                >
                  {apiKey.name}
                </Text>
              </TableCell>

              <TableCell align="center">
                <ApiKeyMaskedKey value={apiKey.maskedKey} />
              </TableCell>

              <TableCell>
                <div className="gap-mini flex w-full items-center justify-between">
                  <ApiKeyStatus status={apiKey.status}>{apiKey.statusText}</ApiKeyStatus>
                  {apiKey.status === "active" ? (
                    <ApiKeyRevokeButton
                      projectId={projectId}
                      apiKeyId={apiKey.id}
                      apiKeyName={apiKey.name}
                      onRevoked={onRevoked}
                    />
                  ) : null}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
