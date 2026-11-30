import { ApiKeyMaskedKey } from "@/features/settings/api-keys/components/api-key-masked-key";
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

export function ApiKeysTable({ apiKeys }: { apiKeys: ApiKeyViewModel[] }) {
  return (
    <div className="overflow-hidden">
      <Table
        aria-label="API keys"
        className="mb-large w-full max-w-3xl"
        columnGap="microPlus"
      >
        <TableHeader>
          <TableRow>
            <TableHeaderCell className="w-[30%]">Name</TableHeaderCell>
            <TableHeaderCell className="w-[50%] text-center">Key</TableHeaderCell>
            <TableHeaderCell className="w-[40%]">Status</TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {apiKeys.map((apiKey) => (
            <TableRow key={apiKey.id}>
              <TableCell>
                <Text
                  as="span"
                  variant="label-xs"
                  className="text-content-secondary max-w-full min-w-0 truncate"
                  title={apiKey.name}
                >
                  {apiKey.name}
                </Text>
              </TableCell>

              <TableCell align="center">
                <ApiKeyMaskedKey value={apiKey.maskedKey} />
              </TableCell>

              <TableCell>
                <ApiKeyStatus status={apiKey.status}>{apiKey.statusText}</ApiKeyStatus>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
