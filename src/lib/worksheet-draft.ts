type AnswerValue = string | Record<string, string>;

export type WorksheetDraft = {
  worksheetId: string;
  answers: Record<string, AnswerValue>;
  checked: Record<string, { correct: boolean; hint: string | null }>;
  hintsUsed: Record<string, number>;
  updatedAt: number;
};

const DB_NAME = "ai-tutor";
const DB_VERSION = 1;
const STORE = "worksheet-drafts";

function isAvailable(): boolean {
  return typeof window !== "undefined" && "indexedDB" in window;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "worksheetId" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Could not open the draft store."));
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = run(transaction.objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () =>
        reject(request.error ?? new Error("Draft operation failed."));
      transaction.onabort = () =>
        reject(transaction.error ?? new Error("Draft transaction aborted."));
    });
  } finally {
    db.close();
  }
}

export async function loadDraft(
  worksheetId: string,
): Promise<WorksheetDraft | null> {
  if (!isAvailable()) return null;
  try {
    const draft = await withStore<WorksheetDraft | undefined>(
      "readonly",
      (store) => store.get(worksheetId),
    );
    return draft ?? null;
  } catch {
    return null;
  }
}

export async function saveDraft(draft: WorksheetDraft): Promise<void> {
  if (!isAvailable()) return;
  try {
    await withStore("readwrite", (store) => store.put(draft));
  } catch {
    // Draft persistence is best-effort; never block answering on it.
  }
}

export async function clearDraft(worksheetId: string): Promise<void> {
  if (!isAvailable()) return;
  try {
    await withStore("readwrite", (store) => store.delete(worksheetId));
  } catch {
    // Ignore cleanup failures.
  }
}
