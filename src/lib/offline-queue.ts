"use client";

/**
 * Pure IndexedDB offline queue for transactions & investments when the device
 * has no internet connection. Automatically synced to /api/sync once back online.
 */
export type OfflineQueueItem =
  | {
      localId: string;
      kind: "TRANSACTION";
      createdAt: number;
      payload: {
        type: "INCOME" | "EXPENSE";
        amount: string;
        categoryId: string | null;
        accountId: string | null;
        occurredAt: string;
        note: string;
      };
    }
  | {
      localId: string;
      kind: "INVESTMENT";
      createdAt: number;
      payload: {
        categoryId: string | null;
        accountId: string | null;
        name: string;
        institution: string | null;
        amount: string;
        investedAt: string;
        note: string;
      };
    };

const DB_NAME = "hisabkhata_offline_db";
const STORE_NAME = "pending_entries";
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "localId" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function enqueueOfflineEntry(
  item: Omit<OfflineQueueItem, "localId" | "createdAt">
): Promise<OfflineQueueItem> {
  const db = await openDb();
  const entry = {
    ...item,
    localId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
  } as OfflineQueueItem;

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(entry);
    tx.oncomplete = () => {
      db.close();
      window.dispatchEvent(new CustomEvent("hisabkhata-queue-changed"));
      resolve(entry);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function listOfflineEntries(): Promise<OfflineQueueItem[]> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        db.close();
        resolve((req.result as OfflineQueueItem[]) ?? []);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return [];
  }
}

export async function removeOfflineEntry(localId: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(localId);
    tx.oncomplete = () => {
      db.close();
      window.dispatchEvent(new CustomEvent("hisabkhata-queue-changed"));
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}
