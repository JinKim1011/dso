import { ApiKeysView } from "@/features/settings/api-keys/views/api-keys-view";
import { getWorkbenchProjectId } from "@/server/workbench-config";

export default function ApiKeysPage() {
  return <ApiKeysView projectId={getWorkbenchProjectId()} />;
}
