"use client";

/**
 * Pictures chosen for an event that hasn't been saved yet, kept on this
 * device (IndexedDB, which takes files as they are) until it is saved or
 * closed, so a refresh doesn't lose them. One draft at a time.
 */
export interface DraftFiles {
  /** Which draft they're for. */
  key: string;
  cover: File | null;
  gallery: { key: string; file: File }[];
}

const NAME = "wheet-draft";
const STORE = "files";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const ask = window.indexedDB.open(NAME, 1);
    ask.onupgradeneeded = () => ask.result.createObjectStore(STORE);
    ask.onsuccess = () => resolve(ask.result);
    ask.onerror = () => reject(ask.error ?? new Error("Can't keep files here"));
  });
}

async function withStore<T>(mode: IDBTransactionMode, act: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  try {
    const db = await open();
    try {
      return await new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const ask = act(tx.objectStore(STORE));
        tx.oncomplete = () => resolve(ask.result);
        tx.onerror = tx.onabort = () => reject(tx.error ?? new Error("Not kept"));
      });
    } finally {
      db.close();
    }
  } catch {
    // Private browsing, or no room: the pictures are then chosen again.
    return undefined;
  }
}

export const keepDraftFiles = (files: DraftFiles) => withStore("readwrite", (s) => s.put(files, "draft"));
export const dropDraftFiles = () => withStore("readwrite", (s) => s.clear());
export async function draftFiles(key: string): Promise<DraftFiles | null> {
  const found = (await withStore("readonly", (s) => s.get("draft") as IDBRequest<DraftFiles | undefined>)) ?? null;
  return found?.key === key ? found : null;
}
