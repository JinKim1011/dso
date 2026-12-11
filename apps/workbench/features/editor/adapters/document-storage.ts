import type { Document } from "@repo/contracts/source-document";

export type DocumentStorage = {
  load: () => Promise<Document | null>;
  save: (document: Document) => Promise<void>;
  clear: () => Promise<void>;
};
