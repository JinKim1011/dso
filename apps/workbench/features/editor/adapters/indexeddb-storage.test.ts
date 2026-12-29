import "fake-indexeddb/auto";
import {
  createDocumentStorage,
  DATABASE_NAME,
  DOCUMENT_STORE,
} from "@/features/editor/adapters/indexeddb-storage";
import type { DocumentStorage } from "@/features/editor/adapters/document-storage";
import { createDocument, setDocumentName } from "@/features/editor/model/document";
import { afterEach, describe, expect, it } from "vitest";

const databaseName = `${DATABASE_NAME}-test`;

async function deleteTestDatabase(): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(databaseName);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Test database deletion is blocked."));
  });
}

afterEach(async () => {
  await deleteTestDatabase();
});

describe("IndexedDB document persistence", () => {
  it("loads no document before the active document is saved", async () => {
    const storage = createDocumentStorage({ databaseName });

    await expect(storage.load()).resolves.toBeNull();
  });

  it("persists and restores the active document", async () => {
    const storage = createDocumentStorage({ databaseName });
    const document = setDocumentName(
      createDocument("Acme Design System"),
      "Renamed System",
    );

    await storage.save(document);

    await expect(storage.load()).resolves.toEqual(document);
  });

  it("clears the active document", async () => {
    const storage = createDocumentStorage({ databaseName });
    await storage.save(createDocument("Temporary"));

    await storage.clear();

    await expect(storage.load()).resolves.toBeNull();
  });

  it("creates the editor object store", async () => {
    const storage: DocumentStorage = createDocumentStorage({
      databaseName,
    });
    await storage.load();

    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    expect(database.objectStoreNames.contains(DOCUMENT_STORE)).toBe(true);
    database.close();
  });
});
