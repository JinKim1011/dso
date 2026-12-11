import {
  parseDocument,
  serializeDocument,
} from "@/features/editor/adapters/document-json";
import type { DocumentStorage } from "@/features/editor/adapters/document-storage";
import type { Document } from "@repo/contracts/source-document";

export const ACTIVE_DOCUMENT_KEY = "active";
export const DATABASE_NAME = "dso-editor";
export const DOCUMENT_STORE = "documents";

export type IndexedDbStorageOptions = {
  databaseName?: string;
};

export function createDocumentStorage(
  options: IndexedDbStorageOptions = {},
): DocumentStorage {
  const databaseName = options.databaseName ?? DATABASE_NAME;

  return {
    load: () => loadDocument(databaseName),
    save: (document) => saveDocument(databaseName, document),
    clear: () => clearDocument(databaseName),
  };
}

type StoredDocument = {
  key: string;
  json: string;
};

function openDatabase(databaseName: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is unavailable."));
      return;
    }

    const request = indexedDB.open(databaseName, 1);

    request.onupgradeneeded = () => {
      const database = request.result;

      if (!database.objectStoreNames.contains(DOCUMENT_STORE)) {
        database.createObjectStore(DOCUMENT_STORE, { keyPath: "key" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      reject(request.error ?? new Error("IndexedDB could not be opened."));
    };
    request.onblocked = () => {
      reject(new Error("IndexedDB opening is blocked."));
    };
  });
}

async function loadDocument(databaseName: string): Promise<Document | null> {
  const database = await openDatabase(databaseName);

  try {
    return await new Promise<Document | null>((resolve, reject) => {
      const transaction = database.transaction(DOCUMENT_STORE, "readonly");
      const request = transaction.objectStore(DOCUMENT_STORE).get(ACTIVE_DOCUMENT_KEY);

      request.onsuccess = () => {
        const stored = request.result as StoredDocument | undefined;

        if (!stored) {
          resolve(null);
          return;
        }

        try {
          resolve(parseDocument(stored.json));
        } catch (error) {
          reject(error);
        }
      };

      request.onerror = () => {
        reject(request.error ?? new Error("The active document could not be loaded."));
      };
    });
  } finally {
    database.close();
  }
}

async function saveDocument(databaseName: string, document: Document): Promise<void> {
  const database = await openDatabase(databaseName);

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(DOCUMENT_STORE, "readwrite");
      const store = transaction.objectStore(DOCUMENT_STORE);

      store.put({
        key: ACTIVE_DOCUMENT_KEY,
        json: serializeDocument(document),
      } satisfies StoredDocument);

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => {
        reject(transaction.error ?? new Error("The active document could not be saved."));
      };
      transaction.onabort = () => {
        reject(transaction.error ?? new Error("The active document save was aborted."));
      };
    });
  } finally {
    database.close();
  }
}

async function clearDocument(databaseName: string): Promise<void> {
  const database = await openDatabase(databaseName);

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(DOCUMENT_STORE, "readwrite");

      transaction.objectStore(DOCUMENT_STORE).delete(ACTIVE_DOCUMENT_KEY);

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => {
        reject(
          transaction.error ?? new Error("The active document could not be cleared."),
        );
      };
      transaction.onabort = () => {
        reject(transaction.error ?? new Error("The active document clear was aborted."));
      };
    });
  } finally {
    database.close();
  }
}
