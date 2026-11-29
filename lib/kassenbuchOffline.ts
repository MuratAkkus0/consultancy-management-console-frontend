import type { KassenbuchEntry } from "@/types/kassenbuch";

const DB_NAME = "kassenbuch-offline";
const STORE_NAME = "pending-entries";
const LEGACY_KEY = "kassenbuch_entries";

export interface PendingKassenbuchEntry {
  key: string;
  ownerId: string;
  clientId: string;
  entry: KassenbuchEntry;
  file: Blob | null;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME, { keyPath: "key" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function operate<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore, resolve: (value: T) => void, reject: (error: unknown) => void) => void): Promise<T> {
  const database = await openDatabase();
  return new Promise<T>((resolve, reject) => {
    const tx = database.transaction(STORE_NAME, mode);
    const store = tx.objectStore(STORE_NAME);
    let value: T;
    action(store, (result) => { value = result; }, reject);
    tx.oncomplete = () => { database.close(); resolve(value); };
    tx.onerror = () => { database.close(); reject(tx.error); };
    tx.onabort = () => { database.close(); reject(tx.error); };
  });
}

export function listPendingEntries(ownerId: string): Promise<PendingKassenbuchEntry[]> {
  return operate("readonly", (store, resolve, reject) => {
    const request = store.getAll();
    request.onsuccess = () => resolve((request.result as PendingKassenbuchEntry[]).filter((item) => item.ownerId === ownerId));
    request.onerror = () => reject(request.error);
  });
}

export function savePendingEntry(entry: PendingKassenbuchEntry): Promise<void> {
  return operate("readwrite", (store, resolve, reject) => {
    const request = store.put(entry);
    request.onsuccess = () => resolve(undefined);
    request.onerror = () => reject(request.error);
  });
}

export function removePendingEntry(key: string): Promise<void> {
  return operate("readwrite", (store, resolve, reject) => {
    const request = store.delete(key);
    request.onsuccess = () => resolve(undefined);
    request.onerror = () => reject(request.error);
  });
}

export async function migrateLegacyEntries(ownerId: string): Promise<void> {
  const raw = localStorage.getItem(LEGACY_KEY);
  if (!raw) return;
  const legacy = JSON.parse(raw) as KassenbuchEntry[];
  if (!Array.isArray(legacy)) throw new Error("Legacy Kassenbuch data is invalid");
  for (const [index, entry] of legacy.entries()) {
    if (!entry || typeof entry.id !== "string" || !entry.date) continue;
    const clientId = `legacy-${entry.id}-${index}`;
    const key = `${ownerId}:${clientId}`;
    const file = entry.fileData ? await (await fetch(entry.fileData)).blob() : null;
    await savePendingEntry({
      key,
      ownerId,
      clientId,
      entry: { ...entry, id: `local:${clientId}`, fileData: null },
      file,
    });
  }
  localStorage.removeItem(LEGACY_KEY);
}

export function isPendingEntry(entry: KassenbuchEntry): boolean {
  return entry.id.startsWith("local:");
}
