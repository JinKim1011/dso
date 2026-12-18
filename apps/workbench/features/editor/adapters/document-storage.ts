import type { Document } from "@/domain/document/types";

export type DocumentStorage = {
  load: () => Promise<Document | null>;
  save: (document: Document) => Promise<void>;
  clear: () => Promise<void>;
};
