// ========================================
// DB.JS - Gestione Database SQLite (sql.js)
// ========================================

// Variabile globale per il database
let db = null;
// Variabile globale per sql.js
let SQL = null;

// ========================================
// INIZIALIZZAZIONE DATABASE
// ========================================

// Funzione per inizializzare il database
async function initDb() {
  try {
    // Se il database è già inizializzato, riuso quello globale
    if (window.db) {
      db = window.db;
      return db;
    }

    // Carico sql.js
    SQL = await loadSqlJs();
    window.SQL = SQL;
    
    // Provo a caricare il database da IndexedDB
    const savedDb = await loadDbFromIndexedDb();
    
    if (savedDb) {
      // Se esiste un DB salvato, lo uso
      db = new SQL.Database(savedDb);
      window.db = db;
      console.log('Database caricato da IndexedDB');
    } else {
      // Altrimenti creo un nuovo database
      db = new SQL.Database();
      window.db = db;
      console.log('Nuovo database creato');
      
      // Creo le tabelle
      createTables();
      
      // Popolo i dati iniziali
      seedData();

      // Salvo subito il DB iniziale su IndexedDB (per non perdere ADMIN al refresh)
      saveDbToIndexedDb();
    }
    
    return db;
  } catch (error) {
    console.error('Errore inizializzazione database:', error);
    throw error;
  }
}

// Funzione per caricare sql.js
async function loadSqlJs() {
  // Carico il modulo sql.js
  const initSqlJs = window.initSqlJs;
  if (!initSqlJs) {
    // Se non è caricato, lo carico dinamicamente
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/sql-wasm.js';
    script.onload = async () => {
      window.initSqlJs = window.initSqlJs || initSqlJs;
    };
    document.head.appendChild(script);
    await new Promise((resolve) => script.onload = resolve);
  }
  
  // Inizializzo sql.js con il file WASM
  const SQL = await initSqlJs({
    locateFile: (file) => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/${file}`
  });
  
  return SQL;
}

// ========================================
// CREAZIONE TABELLE
// ========================================

function createTables() {
  // Tabella users
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      user_id TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      plan_id INTEGER REFERENCES plans(id),
      credits INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      created_by TEXT NOT NULL,
      status TEXT DEFAULT 'active'
    )
  `);
  
  // Tabella plans
  db.run(`
    CREATE TABLE IF NOT EXISTS plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      credits INTEGER NOT NULL,
      monthly_requests INTEGER NOT NULL,
      priority_level INTEGER NOT NULL,
      support_level TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  // Tabella requests
  db.run(`
    CREATE TABLE IF NOT EXISTS requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id),
      file_path TEXT,
      description TEXT,
      color_id INTEGER REFERENCES colors(id),
      priority INTEGER DEFAULT 0,
      status TEXT DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      estimated_completion TIMESTAMP,
      notes TEXT
    )
  `);
  
  // Tabella colors
  db.run(`
    CREATE TABLE IF NOT EXISTS colors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      hex_code TEXT NOT NULL,
      available BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(name, hex_code)
    )
  `);
  
  // Tabella request_history
  db.run(`
    CREATE TABLE IF NOT EXISTS request_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id INTEGER REFERENCES requests(id),
      status TEXT NOT NULL,
      changed_by TEXT NOT NULL,
      changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      notes TEXT
    )
  `);
  
  console.log('Tabelle create');
}

// ========================================
// SEED DATI INIZIALI
// ========================================

function seedData() {
  // Controllo se esistono già piani
  const plansCount = db.exec('SELECT COUNT(*) as count FROM plans')[0].values[0][0];
  
  if (plansCount === 0) {
    // Inserisco i 5 piani
    const plans = [
      ['Starter', 10, 5, 1, 'email'],
      ['Basic', 25, 10, 2, 'email'],
      ['Pro', 50, 20, 3, 'chat'],
      ['Advanced', 100, 50, 4, 'chat'],
      ['Enterprise', 250, -1, 5, 'priority']
    ];
    
    // Preparo lo statement INSERT
    const stmt = db.prepare('INSERT INTO plans (name, credits, monthly_requests, priority_level, support_level) VALUES (?, ?, ?, ?, ?)');
    
    // Per ogni piano, lo inserisco
    plans.forEach((plan) => {
      stmt.run(plan);
    });
    
    stmt.free();
    console.log('Piani inseriti');
  }
  
  // Controllo se esistono già colori
  const colorsCount = db.exec('SELECT COUNT(*) as count FROM colors')[0].values[0][0];
  
  if (colorsCount === 0) {
    // Inserisco i colori PLA di esempio
    const colors = [
      ['Bianco', '#FFFFFF', true],
      ['Nero', '#000000', true],
      ['Rosso', '#FF0000', true],
      ['Blu', '#0000FF', true],
      ['Verde', '#00FF00', true],
      ['Giallo', '#FFFF00', true],
      ['Arancione', '#FFA500', true],
      ['Viola', '#800080', true],
      ['Rosa', '#FFC0CB', true],
      ['Grigio', '#808080', true]
    ];
    
    // Preparo lo statement INSERT
    const stmt = db.prepare('INSERT INTO colors (name, hex_code, available) VALUES (?, ?, ?)');
    
    // Per ogni colore, lo inserisco
    colors.forEach((color) => {
      stmt.run(color);
    });
    
    stmt.free();
    console.log('Colori inseriti');
  }
  
  // Controllo se esiste già l'utente admin
  const adminCount = db.exec('SELECT COUNT(*) as count FROM users WHERE user_id = "ADMIN"')[0].values[0][0];
  
  if (adminCount === 0) {
    // Hash della password admin (base64 - in produzione usare bcrypt)
    const adminPasswordHash = btoa('admin123');
    
    // Inserisco l'utente admin
    db.run(
      'INSERT INTO users (name, user_id, password_hash, plan_id, credits, created_by, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      ['Pedro Admin', 'ADMIN', adminPasswordHash, 5, 250, 'SYSTEM', 'active']
    );
    
    console.log('Utente ADMIN creato (password: admin123)');
  }
}

// ========================================
// CRUD USERS
// ========================================

// Creare un nuovo utente
function createUser(name, userId, password, planId, createdBy) {
  try {
    // Hash semplice della password (in produzione usare bcrypt o simile)
    const passwordHash = btoa(password);
    
    // Inserisco l'utente
    db.run(
      'INSERT INTO users (name, user_id, password_hash, plan_id, created_by) VALUES (?, ?, ?, ?, ?)',
      [name, userId, passwordHash, planId, createdBy]
    );
    
    // Salvo il DB su IndexedDB
    saveDbToIndexedDb();
    
    return true;
  } catch (error) {
    console.error('Errore creazione utente:', error);
    return false;
  }
}

// Leggere un utente per user_id
function getUserByUserId(userId) {
  try {
    const result = db.exec('SELECT * FROM users WHERE user_id = ?', [userId]);
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      const values = result[0].values[0];
      // Converto in oggetto
      const user = {};
      columns.forEach((col, i) => {
        user[col] = values[i];
      });
      return user;
    }
    return null;
  } catch (error) {
    console.error('Errore lettura utente:', error);
    return null;
  }
}

// Leggere tutti gli utenti
function getAllUsers() {
  try {
    const result = db.exec('SELECT * FROM users');
    if (result.length > 0) {
      const columns = result[0].columns;
      return result[0].values.map((row) => {
        const user = {};
        columns.forEach((col, i) => {
          user[col] = row[i];
        });
        return user;
      });
    }
    return [];
  } catch (error) {
    console.error('Errore lettura utenti:', error);
    return [];
  }
}

// Aggiornare un utente
function updateUser(userId, updates) {
  try {
    // Costruisco la query UPDATE dinamica
    const setClause = Object.keys(updates).map((key) => `${key} = ?`).join(', ');
    const values = Object.values(updates);
    values.push(userId);
    
    db.run(`UPDATE users SET ${setClause} WHERE user_id = ?`, values);
    
    // Salvo il DB su IndexedDB
    saveDbToIndexedDb();
    
    return true;
  } catch (error) {
    console.error('Errore aggiornamento utente:', error);
    return false;
  }
}

// Disabilitare un utente
function disableUser(userId) {
  return updateUser(userId, { status: 'disabled' });
}

// Reset password utente
function resetUserPassword(userId, newPassword) {
  const passwordHash = btoa(newPassword);
  return updateUser(userId, { password_hash: passwordHash });
}

// ========================================
// CRUD REQUESTS
// ========================================

// Creare una nuova richiesta
function createRequest(userId, filePath, description, colorId) {
  try {
    // Ottengo i crediti dell'utente per calcolare la priorità
    const user = getUserByUserId(userId);
    const priority = user ? user.credits : 0;
    
    // Inserisco la richiesta
    db.run(
      'INSERT INTO requests (user_id, file_path, description, color_id, priority) VALUES (?, ?, ?, ?, ?)',
      [userId, filePath, description, colorId, priority]
    );
    
    // Salvo il DB su IndexedDB
    saveDbToIndexedDb();
    
    return true;
  } catch (error) {
    console.error('Errore creazione richiesta:', error);
    return false;
  }
}

// Leggere tutte le richieste
function getAllRequests() {
  try {
    const result = db.exec(`
      SELECT r.*, u.name as user_name, u.user_id as user_user_id, p.name as plan_name, c.name as color_name, c.hex_code as color_hex
      FROM requests r
      LEFT JOIN users u ON r.user_id = u.id
      LEFT JOIN plans p ON u.plan_id = p.id
      LEFT JOIN colors c ON r.color_id = c.id
      ORDER BY r.created_at DESC
    `);
    
    if (result.length > 0) {
      const columns = result[0].columns;
      return result[0].values.map((row) => {
        const request = {};
        columns.forEach((col, i) => {
          request[col] = row[i];
        });
        return request;
      });
    }
    return [];
  } catch (error) {
    console.error('Errore lettura richieste:', error);
    return [];
  }
}

// Leggere le richieste di un utente
function getRequestsByUserId(userId) {
  try {
    const user = getUserByUserId(userId);
    if (!user) return [];
    
    const result = db.exec(`
      SELECT r.*, c.name as color_name, c.hex_code as color_hex
      FROM requests r
      LEFT JOIN colors c ON r.color_id = c.id
      WHERE r.user_id = ?
      ORDER BY r.created_at DESC
    `, [user.id]);
    
    if (result.length > 0) {
      const columns = result[0].columns;
      return result[0].values.map((row) => {
        const request = {};
        columns.forEach((col, i) => {
          request[col] = row[i];
        });
        return request;
      });
    }
    return [];
  } catch (error) {
    console.error('Errore lettura richieste utente:', error);
    return [];
  }
}

// Aggiornare stato richiesta
function updateRequestStatus(requestId, newStatus, notes, changedBy) {
  try {
    // Aggiorno lo stato della richiesta
    db.run(
      'UPDATE requests SET status = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [newStatus, notes, requestId]
    );
    
    // Aggiungo entry nella history
    db.run(
      'INSERT INTO request_history (request_id, status, changed_by, notes) VALUES (?, ?, ?, ?)',
      [requestId, newStatus, changedBy, notes]
    );
    
    // Salvo il DB su IndexedDB
    saveDbToIndexedDb();
    
    return true;
  } catch (error) {
    console.error('Errore aggiornamento stato richiesta:', error);
    return false;
  }
}

// ========================================
// CRUD COLORS
// ========================================

// Leggere tutti i colori
function getAllColors() {
  try {
    const result = db.exec('SELECT * FROM colors ORDER BY name');
    if (result.length > 0) {
      const columns = result[0].columns;
      return result[0].values.map((row) => {
        const color = {};
        columns.forEach((col, i) => {
          color[col] = row[i];
        });
        return color;
      });
    }
    return [];
  } catch (error) {
    console.error('Errore lettura colori:', error);
    return [];
  }
}

// Leggere solo colori disponibili
function getAvailableColors() {
  try {
    const result = db.exec('SELECT * FROM colors WHERE available = true ORDER BY name');
    if (result.length > 0) {
      const columns = result[0].columns;
      return result[0].values.map((row) => {
        const color = {};
        columns.forEach((col, i) => {
          color[col] = row[i];
        });
        return color;
      });
    }
    return [];
  } catch (error) {
    console.error('Errore lettura colori disponibili:', error);
    return [];
  }
}

// Aggiungere un colore
function addColor(name, hexCode) {
  try {
    db.run('INSERT INTO colors (name, hex_code) VALUES (?, ?)', [name, hexCode]);
    
    // Salvo il DB su IndexedDB
    saveDbToIndexedDb();
    
    return true;
  } catch (error) {
    console.error('Errore aggiunta colore:', error);
    return false;
  }
}

// Toggle disponibilità colore
function toggleColorAvailability(colorId) {
  try {
    db.run('UPDATE colors SET available = NOT available WHERE id = ?', [colorId]);
    
    // Salvo il DB su IndexedDB
    saveDbToIndexedDb();
    
    return true;
  } catch (error) {
    console.error('Errore toggle disponibilità colore:', error);
    return false;
  }
}

// Eliminare un colore
function deleteColor(colorId) {
  try {
    // Verifico se ci sono richieste attive con questo colore
    const result = db.exec('SELECT COUNT(*) as count FROM requests WHERE color_id = ? AND status IN ("pending", "in_progress")', [colorId]);
    const count = result[0].values[0][0];
    
    if (count > 0) {
      console.error('Impossibile eliminare colore: ci sono richieste attive');
      return false;
    }
    
    db.run('DELETE FROM colors WHERE id = ?', [colorId]);
    
    // Salvo il DB su IndexedDB
    saveDbToIndexedDb();
    
    return true;
  } catch (error) {
    console.error('Errore eliminazione colore:', error);
    return false;
  }
}

// ========================================
// CRUD PLANS
// ========================================

// Leggere tutti i piani
function getAllPlans() {
  try {
    const result = db.exec('SELECT * FROM plans ORDER BY priority_level');
    if (result.length > 0) {
      const columns = result[0].columns;
      return result[0].values.map((row) => {
        const plan = {};
        columns.forEach((col, i) => {
          plan[col] = row[i];
        });
        return plan;
      });
    }
    return [];
  } catch (error) {
    console.error('Errore lettura piani:', error);
    return [];
  }
}

// ========================================
// METRICHE
// ========================================

// Ottenere metriche per dashboard admin
function getDashboardMetrics() {
  try {
    const pending = db.exec('SELECT COUNT(*) as count FROM requests WHERE status = "pending"')[0].values[0][0];
    const inProgress = db.exec('SELECT COUNT(*) as count FROM requests WHERE status = "in_progress"')[0].values[0][0];
    const ready = db.exec('SELECT COUNT(*) as count FROM requests WHERE status = "ready"')[0].values[0][0];
    const users = db.exec('SELECT COUNT(*) as count FROM users WHERE status = "active"')[0].values[0][0];
    
    return {
      pending,
      inProgress,
      ready,
      users
    };
  } catch (error) {
    console.error('Errore lettura metriche:', error);
    return { pending: 0, inProgress: 0, ready: 0, users: 0 };
  }
}

// ========================================
// EXPORT DATABASE
// ========================================

// Esportare il database come array buffer
function exportDatabase() {
  try {
    // Esporto il database come array binario
    const data = db.export();
    return data;
  } catch (error) {
    console.error('Errore export database:', error);
    return null;
  }
}

// Importare un database da array buffer
function importDatabase(data) {
  try {
    // Creo un nuovo database dai dati importati
    db = new SQL.Database(data);
    window.db = db;
    
    // Salvo su IndexedDB
    saveDbToIndexedDb();
    
    console.log('Database importato con successo');
    return true;
  } catch (error) {
    console.error('Errore import database:', error);
    return false;
  }
}
