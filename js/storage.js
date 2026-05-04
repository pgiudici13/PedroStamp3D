// ========================================
// STORAGE.JS - Gestione IndexedDB + Export/Import
// ========================================

// Nome del database IndexedDB
const INDEXED_DB_NAME = 'PedroStamp3D';
// Nome dello store
const INDEXED_DB_STORE = 'database';
// Versione del database
const INDEXED_DB_VERSION = 1;

// Debounce timer per salvataggio
let saveDbTimeout = null;

// ========================================
// INDEXEDDB - SALVATAGGIO DB
// ========================================

// Funzione per aprire IndexedDB
function openIndexedDb() {
  return new Promise((resolve, reject) => {
    // Apro il database
    const request = indexedDB.open(INDEXED_DB_NAME, INDEXED_DB_VERSION);
    
    // Gestisco l'evento onupgradeneeded (creazione store)
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      // Se lo store non esiste, lo creo
      if (!db.objectStoreNames.contains(INDEXED_DB_STORE)) {
        db.createObjectStore(INDEXED_DB_STORE);
      }
    };
    
    // Gestisco l'evento onsuccess
    request.onsuccess = (event) => {
      resolve(event.target.result);
    };
    
    // Gestisco l'evento onerror
    request.onerror = (event) => {
      reject(event.target.error);
    };
  });
}

// Funzione per salvare il database su IndexedDB (con debounce)
function saveDbToIndexedDb() {
  // Cancello il timeout precedente se esiste
  if (saveDbTimeout) {
    clearTimeout(saveDbTimeout);
  }
  
  // Imposto un nuovo timeout (debounce 500ms)
  saveDbTimeout = setTimeout(async () => {
    try {
      // Se il database non è inizializzato, salto
      if (!window.db) return;
      
      // Esporto il database
      const data = window.db.export();
      
      // Apro IndexedDB
      const idb = await openIndexedDb();
      
      // Avvio una transazione in readwrite
      const transaction = idb.transaction([INDEXED_DB_STORE], 'readwrite');
      const store = transaction.objectStore(INDEXED_DB_STORE);
      
      // Salvo i dati (sovrascrivo se esiste)
      store.put(data, 'database');
      
      console.log('Database salvato su IndexedDB');
    } catch (error) {
      console.error('Errore salvataggio IndexedDB:', error);
    }
  }, 500);
}

// Funzione per caricare il database da IndexedDB
async function loadDbFromIndexedDb() {
  try {
    // Apro IndexedDB
    const idb = await openIndexedDb();
    
    // Avvio una transazione in readonly
    const transaction = idb.transaction([INDEXED_DB_STORE], 'readonly');
    const store = transaction.objectStore(INDEXED_DB_STORE);
    
    // Ottengo i dati
    const request = store.get('database');
    
    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        resolve(request.result);
      };
      
      request.onerror = () => {
        reject(request.error);
      };
    });
  } catch (error) {
    console.error('Errore caricamento IndexedDB:', error);
    return null;
  }
}

// ========================================
// EXPORT DATABASE (Download File)
// ========================================

// Funzione per esportare il database come file
function exportDatabaseToFile() {
  try {
    // Se il database non è inizializzato, errore
    if (!window.db) {
      console.error('Database non inizializzato');
      return false;
    }
    
    // Esporto il database
    const data = window.db.export();
    
    // Creo un Blob dai dati
    const blob = new Blob([data], { type: 'application/x-sqlite3' });
    
    // Creo un URL per il Blob
    const url = URL.createObjectURL(blob);
    
    // Creo un elemento <a> per il download
    const a = document.createElement('a');
    a.href = url;
    // Nome del file con timestamp
    a.download = `pedrostamp3d-backup-${new Date().toISOString().slice(0, 10)}.db`;
    
    // Simulo il click
    document.body.appendChild(a);
    a.click();
    
    // Rimuovo l'elemento
    document.body.removeChild(a);
    
    // Rilascio l'URL
    URL.revokeObjectURL(url);
    
    console.log('Database esportato con successo');
    return true;
  } catch (error) {
    console.error('Errore export database:', error);
    return false;
  }
}

// ========================================
// IMPORT DATABASE (Upload File)
// ========================================

// Funzione per importare un database da file
function importDatabaseFromFile(file) {
  return new Promise((resolve, reject) => {
    // Creo un FileReader
    const reader = new FileReader();
    
    // Gestisco l'evento onload
    reader.onload = async (event) => {
      try {
        // Ottengo i dati dal file
        const data = event.target.result;
        
        // Importo il database
        const success = window.importDatabase(data);
        
        if (success) {
          resolve(true);
        } else {
          reject(new Error('Import database fallito'));
        }
      } catch (error) {
        reject(error);
      }
    };
    
    // Gestisco l'evento onerror
    reader.onerror = () => {
      reject(reader.error);
    };
    
    // Leggo il file come ArrayBuffer
    reader.readAsArrayBuffer(file);
  });
}

// ========================================
// UTILITY
// ========================================

// Funzione per pulire IndexedDB (reset completo)
async function clearIndexedDb() {
  try {
    // Apro IndexedDB
    const idb = await openIndexedDb();
    
    // Avvio una transazione in readwrite
    const transaction = idb.transaction([INDEXED_DB_STORE], 'readwrite');
    const store = transaction.objectStore(INDEXED_DB_STORE);
    
    // Svuoto lo store
    store.clear();
    
    console.log('IndexedDB pulita');
    return true;
  } catch (error) {
    console.error('Errore pulizia IndexedDB:', error);
    return false;
  }
}
