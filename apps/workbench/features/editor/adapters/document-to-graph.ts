import type {
  TokenGraphViewModel,
} from "@/features/tokens/model/token/token-graph";
import type { Document } from "@repo/contracts/source-document";
import { indexDocument } from "@/features/editor/model/document-index";
import { mapTokenTypes } from "@/features/editor/model/map-token-type";
import { buildCategories } from "@/features/editor/model/build-categories";

const SCHEMA_VERSION = 1;

export function documentToGraph(document: Document): TokenGraphViewModel {
  const index = indexDocument(document);
  const tokenTypes = mapTokenTypes(document, index);
  const categories = buildCategories(tokenTypes);

  return {
    schemaVersion: SCHEMA_VERSION,
    root: {
      id: "root",
      label: "Design Tokens",
    },
    categories,
    tokenTypes,
  };
}