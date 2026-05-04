// ========================================
// STORAGE.JS - IndexedDB Persistence v2.0
// ========================================

const DB_NAME = 'PedroStamp3D';
const DB_STORE = 'sqlitedb';
const DB_KEY = 'main';

let saveTimeout = null;

function openIndexedDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const idb = event.target.result;
      if (!idb.objectStoreNames.contains(DB_STORE)) {
        idb.createObjectStore(DB_STORE);
      }
    };
  });
}

// Debounced save
function saveDbToIndexedDb() {
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(async () => {
    try {
      if (!db) return;
      const data = db.export();
      const idb = await openIndexedDb();
      const tx = idb.transaction(DB_STORE, 'readwrite');
      const store = tx.objectStore(DB_STORE);
      store.put(data, DB_KEY);
    } catch (error) {
      console.error('Save to IndexedDB error:', error);
    }
  }, 500);
}

async function loadDbFromIndexedDb() {
  try {
    const idb = await openIndexedDb();
    return new Promise((resolve, reject) => {
      const tx = idb.transaction(DB_STORE, 'readonly');
      const store = tx.objectStore(DB_STORE);
      const request = store.get(DB_KEY);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  } catch {
    return null;
  }
}

// Export database as downloadable .db file
function exportDatabaseToFile() {
  try {
    if (!db) return;
    const data = db.export();
    const blob = new Blob([data], { type: 'application/x-sqlite3' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pedrostamp3d_backup_${new Date().toISOString().slice(0, 10)}.db`;
    a.click();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Export error:', error);
  }
}

// Import database from .db file
function importDatabaseFromFile(file) {
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const data = new Uint8Array(e.target.result);
      const success = importDatabase(data);
      if (success) {
        saveDbToIndexedDb();
      }
    } catch (error) {
      console.error('Import error:', error);
    }
  };
  reader.readAsArrayBuffer(file);
}
