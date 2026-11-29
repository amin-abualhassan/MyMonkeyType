/**
 * Attempts the API couldn't take (server stopped), kept in IndexedDB until
 * they can be sent (§8 fallback). Keyed by attempt id, so a re-send after a
 * lost response is harmless (the server skips ids it already has).
 */
import type { AttemptRecord } from "./schema.ts";
import type { QuestionAttempt } from "./question-schema.ts";

const DB_NAME = "mmt-offline";
const STORE = "attempts";
/** question track attempts (DB version 2) */
const QSTORE = "questionAttempts";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 2);
    req.onupgradeneeded = () => {
      for (const name of [STORE, QSTORE]) {
        if (!req.result.objectStoreNames.contains(name)) {
          req.result.createObjectStore(name, { keyPath: "id" });
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("indexedDB open failed"));
  });
}

async function run<T>(
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T>,
  store = STORE,
): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = fn(db.transaction(store, mode).objectStore(store));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("indexedDB request failed"));
    });
  } finally {
    db.close();
  }
}

export const offlineQueue = {
  add: (a: AttemptRecord) => run("readwrite", (s) => s.put(a)).then(() => undefined),
  all: () => run<AttemptRecord[]>("readonly", (s) => s.getAll() as IDBRequest<AttemptRecord[]>),
  remove: (id: string) => run("readwrite", (s) => s.delete(id)).then(() => undefined),
};

export const offlineQuestionQueue = {
  add: (a: QuestionAttempt) => run("readwrite", (s) => s.put(a), QSTORE).then(() => undefined),
  all: () =>
    run<QuestionAttempt[]>("readonly", (s) => s.getAll() as IDBRequest<QuestionAttempt[]>, QSTORE),
  remove: (id: string) => run("readwrite", (s) => s.delete(id), QSTORE).then(() => undefined),
};
