const DATABASE = 'level-up-journal-media';
const VOICE_STORE = 'voice_notes';
const PHOTO_STORE = 'journal_photos';

export function mediaKey(owner: string, dateKey: string, phase: string): string {
  return `${owner}:${dateKey}:${phase}`;
}

function withMediaStore<T>(
  storeName: typeof VOICE_STORE | typeof PHOTO_STORE,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment.'));
      return;
    }
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(VOICE_STORE)) db.createObjectStore(VOICE_STORE);
      if (!db.objectStoreNames.contains(PHOTO_STORE)) db.createObjectStore(PHOTO_STORE);
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      let transaction: IDBTransaction;
      let operation: IDBRequest<T>;
      try {
        transaction = database.transaction(storeName, mode);
        operation = action(transaction.objectStore(storeName));
      } catch (error) {
        database.close();
        reject(error);
        return;
      }
      transaction.oncomplete = () => {
        database.close();
        resolve(operation.result);
      };
      transaction.onabort = () => {
        database.close();
        reject(transaction.error || operation.error);
      };
    };
  });
}

export function loadVoiceNote(key: string): Promise<Blob | undefined> {
  return withMediaStore(VOICE_STORE, 'readonly', (store) => store.get(key));
}

export function saveVoiceNote(key: string, audio: Blob): Promise<IDBValidKey> {
  return withMediaStore(VOICE_STORE, 'readwrite', (store) => store.put(audio, key));
}

export function deleteVoiceNote(key: string): Promise<undefined> {
  return withMediaStore(VOICE_STORE, 'readwrite', (store) => store.delete(key));
}

export function loadJournalPhoto(key: string): Promise<Blob | undefined> {
  return withMediaStore(PHOTO_STORE, 'readonly', (store) => store.get(key));
}

export function saveJournalPhoto(key: string, photo: Blob): Promise<IDBValidKey> {
  return withMediaStore(PHOTO_STORE, 'readwrite', (store) => store.put(photo, key));
}

export function deleteJournalPhoto(key: string): Promise<undefined> {
  return withMediaStore(PHOTO_STORE, 'readwrite', (store) => store.delete(key));
}
