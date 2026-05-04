// ========================================
// DB.JS - Database SQLite + JSON Seed Data
// ========================================

let db = null;
let SQL = null;

// ========================================
// INITIALIZATION
// ========================================

async function initDb() {
  try {
    if (window.db) {
      db = window.db;
      return db;
    }

    SQL = await loadSqlJs();
    window.SQL = SQL;

    const savedDb = await loadDbFromIndexedDb();

    if (savedDb) {
      db = new SQL.Database(savedDb);
      window.db = db;
    } else {
      db = new SQL.Database();
      window.db = db;
      createTables();
      await seedFromJson();
      saveDbToIndexedDb();
    }

    return db;
  } catch (error) {
    console.error('Database init error:', error);
    throw error;
  }
}

async function loadSqlJs() {
  const initSqlJs = window.initSqlJs;
  if (!initSqlJs) {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/sql-wasm.js';
    document.head.appendChild(script);
    await new Promise((resolve) => script.onload = resolve);
  }

  return await window.initSqlJs({
    locateFile: (file) => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/${file}`
  });
}

// ========================================
// TABLE CREATION
// ========================================

function createTables() {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      user_id TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      plan_id INTEGER REFERENCES plans(id),
      credits INTEGER DEFAULT 0,
      email TEXT DEFAULT '',
      avatar_color TEXT DEFAULT '#00d4aa',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      created_by TEXT NOT NULL,
      status TEXT DEFAULT 'active'
    )
  `);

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

  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT UNIQUE NOT NULL,
      user_id TEXT NOT NULL,
      file_name TEXT,
      file_link TEXT,
      description TEXT,
      color_id INTEGER REFERENCES colors(id),
      quantity INTEGER DEFAULT 1,
      priority INTEGER DEFAULT 0,
      status TEXT DEFAULT 'pending',
      notes TEXT,
      admin_notes TEXT,
      estimated_completion TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS colors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      hex_code TEXT NOT NULL,
      available BOOLEAN DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(name, hex_code)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS order_tracking (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER REFERENCES orders(id),
      order_code TEXT,
      status TEXT NOT NULL,
      message TEXT,
      changed_by TEXT NOT NULL,
      changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Legacy table for backward compat
  db.run(`
    CREATE TABLE IF NOT EXISTS requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      file_path TEXT,
      description TEXT,
      color_id INTEGER,
      priority INTEGER DEFAULT 0,
      status TEXT DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      estimated_completion TIMESTAMP,
      notes TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS request_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id INTEGER,
      status TEXT NOT NULL,
      changed_by TEXT NOT NULL,
      changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      notes TEXT
    )
  `);
}

// ========================================
// JSON SEED DATA
// ========================================

async function seedFromJson() {
  try {
    const [plans, colors, users] = await Promise.all([
      fetchJson('data/plans.json'),
      fetchJson('data/colors.json'),
      fetchJson('data/users.json')
    ]);

    if (plans && plans.length) {
      const stmt = db.prepare('INSERT OR IGNORE INTO plans (id, name, credits, monthly_requests, priority_level, support_level) VALUES (?, ?, ?, ?, ?, ?)');
      plans.forEach(p => { stmt.run([p.id, p.name, p.credits, p.monthly_requests, p.priority_level, p.support_level]); });
      stmt.free();
    }

    if (colors && colors.length) {
      const stmt = db.prepare('INSERT OR IGNORE INTO colors (id, name, hex_code, available) VALUES (?, ?, ?, ?)');
      colors.forEach(c => { stmt.run([c.id, c.name, c.hex_code, c.available ? 1 : 0]); });
      stmt.free();
    }

    if (users && users.length) {
      const stmt = db.prepare('INSERT OR IGNORE INTO users (id, name, user_id, password_hash, plan_id, credits, email, avatar_color, created_by, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      users.forEach(u => { stmt.run([u.id, u.name, u.user_id, u.password_hash, u.plan_id, u.credits, u.email || '', u.avatar_color || '#00d4aa', u.created_by, u.status]); });
      stmt.free();
    }
  } catch (error) {
    console.warn('JSON seed fallback to hardcoded:', error);
    seedDataFallback();
  }
}

async function fetchJson(path) {
  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } catch {
    return null;
  }
}

function seedDataFallback() {
  const plansCount = db.exec('SELECT COUNT(*) FROM plans')[0].values[0][0];
  if (plansCount === 0) {
    const plans = [
      ['Starter', 10, 5, 1, 'email'],
      ['Basic', 25, 10, 2, 'email'],
      ['Pro', 50, 20, 3, 'chat'],
      ['Advanced', 100, 50, 4, 'chat'],
      ['Enterprise', 250, -1, 5, 'priority']
    ];
    const stmt = db.prepare('INSERT INTO plans (name, credits, monthly_requests, priority_level, support_level) VALUES (?, ?, ?, ?, ?)');
    plans.forEach(p => stmt.run(p));
    stmt.free();
  }

  const colorsCount = db.exec('SELECT COUNT(*) FROM colors')[0].values[0][0];
  if (colorsCount === 0) {
    const colors = [
      ['Bianco', '#FFFFFF', 1], ['Nero', '#1A1A1A', 1], ['Rosso', '#E53E3E', 1],
      ['Blu', '#3182CE', 1], ['Verde', '#38A169', 1], ['Giallo', '#ECC94B', 1],
      ['Arancione', '#ED8936', 1], ['Viola', '#805AD5', 1], ['Rosa', '#ED64A6', 1],
      ['Grigio', '#A0AEC0', 1]
    ];
    const stmt = db.prepare('INSERT INTO colors (name, hex_code, available) VALUES (?, ?, ?)');
    colors.forEach(c => stmt.run(c));
    stmt.free();
  }

  const adminCount = db.exec('SELECT COUNT(*) FROM users WHERE user_id = "ADMIN"')[0].values[0][0];
  if (adminCount === 0) {
    db.run(
      'INSERT INTO users (name, user_id, password_hash, plan_id, credits, created_by, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      ['Pedro Admin', 'ADMIN', btoa('admin123'), 5, 250, 'SYSTEM', 'active']
    );
  }
}

// ========================================
// ORDER CODE GENERATION
// ========================================

function generateOrderCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'PS3D-';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// ========================================
// CRUD: USERS
// ========================================

function createUser(name, userId, password, planId, createdBy) {
  try {
    const passwordHash = btoa(password);
    const plan = getPlanById(planId);
    const credits = plan ? plan.credits : 0;
    db.run(
      'INSERT INTO users (name, user_id, password_hash, plan_id, credits, created_by) VALUES (?, ?, ?, ?, ?, ?)',
      [name, userId, passwordHash, planId, credits, createdBy]
    );
    saveDbToIndexedDb();
    return true;
  } catch (error) {
    console.error('Create user error:', error);
    return false;
  }
}

function getUserByUserId(userId) {
  try {
    const result = db.exec('SELECT * FROM users WHERE user_id = ?', [userId]);
    if (result.length > 0 && result[0].values.length > 0) {
      return rowToObject(result[0]);
    }
    return null;
  } catch (error) {
    console.error('Get user error:', error);
    return null;
  }
}

function getAllUsers() {
  try {
    const result = db.exec('SELECT u.*, p.name as plan_name FROM users u LEFT JOIN plans p ON u.plan_id = p.id ORDER BY u.created_at DESC');
    return result.length > 0 ? rowsToObjects(result[0]) : [];
  } catch (error) {
    console.error('Get all users error:', error);
    return [];
  }
}

function updateUser(userId, updates) {
  try {
    const setClause = Object.keys(updates).map(key => `${key} = ?`).join(', ');
    const values = [...Object.values(updates), userId];
    db.run(`UPDATE users SET ${setClause} WHERE user_id = ?`, values);
    saveDbToIndexedDb();
    return true;
  } catch (error) {
    console.error('Update user error:', error);
    return false;
  }
}

function disableUser(userId) {
  return updateUser(userId, { status: 'disabled' });
}

function enableUser(userId) {
  return updateUser(userId, { status: 'active' });
}

function resetUserPassword(userId, newPassword) {
  return updateUser(userId, { password_hash: btoa(newPassword) });
}

function deleteUser(userId) {
  try {
    if (userId === 'ADMIN') return false;
    db.run('DELETE FROM users WHERE user_id = ?', [userId]);
    saveDbToIndexedDb();
    return true;
  } catch (error) {
    console.error('Delete user error:', error);
    return false;
  }
}

// ========================================
// CRUD: ORDERS
// ========================================

function createOrder(userId, fileName, fileLink, description, colorId, quantity) {
  try {
    const user = getUserByUserId(userId);
    const priority = user ? user.credits : 0;
    const orderCode = generateOrderCode();

    db.run(
      `INSERT INTO orders (order_code, user_id, file_name, file_link, description, color_id, quantity, priority, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [orderCode, userId, fileName, fileLink, description, colorId, quantity || 1, priority]
    );

    db.run(
      `INSERT INTO order_tracking (order_id, order_code, status, message, changed_by)
       VALUES (last_insert_rowid(), ?, 'pending', 'Ordine creato', ?)`,
      [orderCode, userId]
    );

    // Legacy compat
    db.run(
      'INSERT INTO requests (user_id, file_path, description, color_id, priority, status) VALUES (?, ?, ?, ?, ?, ?)',
      [user ? user.id : 0, fileName, description, colorId, priority, 'pending']
    );

    saveDbToIndexedDb();
    return orderCode;
  } catch (error) {
    console.error('Create order error:', error);
    return null;
  }
}

function getOrderByCode(orderCode) {
  try {
    const result = db.exec(`
      SELECT o.*, c.name as color_name, c.hex_code as color_hex,
             u.name as user_name, p.name as plan_name
      FROM orders o
      LEFT JOIN colors c ON o.color_id = c.id
      LEFT JOIN users u ON o.user_id = u.user_id
      LEFT JOIN plans p ON u.plan_id = p.id
      WHERE o.order_code = ?
    `, [orderCode]);
    return result.length > 0 && result[0].values.length > 0 ? rowToObject(result[0]) : null;
  } catch (error) {
    console.error('Get order error:', error);
    return null;
  }
}

function getOrdersByUserId(userId) {
  try {
    const result = db.exec(`
      SELECT o.*, c.name as color_name, c.hex_code as color_hex
      FROM orders o
      LEFT JOIN colors c ON o.color_id = c.id
      WHERE o.user_id = ?
      ORDER BY o.created_at DESC
    `, [userId]);
    return result.length > 0 ? rowsToObjects(result[0]) : [];
  } catch (error) {
    console.error('Get user orders error:', error);
    return [];
  }
}

function getAllOrders() {
  try {
    const result = db.exec(`
      SELECT o.*, u.name as user_name, u.user_id as user_user_id,
             p.name as plan_name, c.name as color_name, c.hex_code as color_hex
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.user_id
      LEFT JOIN plans p ON u.plan_id = p.id
      LEFT JOIN colors c ON o.color_id = c.id
      ORDER BY o.created_at DESC
    `);
    return result.length > 0 ? rowsToObjects(result[0]) : [];
  } catch (error) {
    console.error('Get all orders error:', error);
    return [];
  }
}

function updateOrderStatus(orderId, newStatus, message, changedBy) {
  try {
    const order = db.exec('SELECT order_code FROM orders WHERE id = ?', [orderId]);
    const orderCode = order.length > 0 ? order[0].values[0][0] : '';

    db.run(
      'UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [newStatus, orderId]
    );

    db.run(
      'INSERT INTO order_tracking (order_id, order_code, status, message, changed_by) VALUES (?, ?, ?, ?, ?)',
      [orderId, orderCode, newStatus, message || '', changedBy]
    );

    saveDbToIndexedDb();
    return true;
  } catch (error) {
    console.error('Update order status error:', error);
    return false;
  }
}

function updateOrderNotes(orderId, adminNotes) {
  try {
    db.run('UPDATE orders SET admin_notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [adminNotes, orderId]);
    saveDbToIndexedDb();
    return true;
  } catch (error) {
    console.error('Update order notes error:', error);
    return false;
  }
}

// ========================================
// ORDER TRACKING
// ========================================

function getOrderTracking(orderCode) {
  try {
    const result = db.exec(`
      SELECT * FROM order_tracking
      WHERE order_code = ?
      ORDER BY changed_at ASC
    `, [orderCode]);
    return result.length > 0 ? rowsToObjects(result[0]) : [];
  } catch (error) {
    console.error('Get order tracking error:', error);
    return [];
  }
}

function getTrackingByOrderId(orderId) {
  try {
    const result = db.exec(`
      SELECT * FROM order_tracking
      WHERE order_id = ?
      ORDER BY changed_at ASC
    `, [orderId]);
    return result.length > 0 ? rowsToObjects(result[0]) : [];
  } catch (error) {
    console.error('Get tracking error:', error);
    return [];
  }
}

// ========================================
// LEGACY REQUESTS (backward compat)
// ========================================

function createRequest(userId, filePath, description, colorId) {
  return createOrder(userId, filePath, '', description, colorId, 1);
}

function getAllRequests() {
  try {
    const result = db.exec(`
      SELECT r.*, u.name as user_name, u.user_id as user_user_id,
             p.name as plan_name, c.name as color_name, c.hex_code as color_hex
      FROM requests r
      LEFT JOIN users u ON r.user_id = u.id
      LEFT JOIN plans p ON u.plan_id = p.id
      LEFT JOIN colors c ON r.color_id = c.id
      ORDER BY r.created_at DESC
    `);
    return result.length > 0 ? rowsToObjects(result[0]) : [];
  } catch (error) {
    console.error('Get all requests error:', error);
    return [];
  }
}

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
    return result.length > 0 ? rowsToObjects(result[0]) : [];
  } catch (error) {
    console.error('Get user requests error:', error);
    return [];
  }
}

function updateRequestStatus(requestId, newStatus, notes, changedBy) {
  try {
    db.run('UPDATE requests SET status = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [newStatus, notes, requestId]);
    db.run('INSERT INTO request_history (request_id, status, changed_by, notes) VALUES (?, ?, ?, ?)', [requestId, newStatus, changedBy, notes]);
    saveDbToIndexedDb();
    return true;
  } catch (error) {
    console.error('Update request status error:', error);
    return false;
  }
}

// ========================================
// CRUD: COLORS
// ========================================

function getAllColors() {
  try {
    const result = db.exec('SELECT * FROM colors ORDER BY name');
    return result.length > 0 ? rowsToObjects(result[0]) : [];
  } catch (error) {
    console.error('Get colors error:', error);
    return [];
  }
}

function getAvailableColors() {
  try {
    const result = db.exec('SELECT * FROM colors WHERE available = 1 ORDER BY name');
    return result.length > 0 ? rowsToObjects(result[0]) : [];
  } catch (error) {
    console.error('Get available colors error:', error);
    return [];
  }
}

function addColor(name, hexCode) {
  try {
    db.run('INSERT INTO colors (name, hex_code) VALUES (?, ?)', [name, hexCode]);
    saveDbToIndexedDb();
    return true;
  } catch (error) {
    console.error('Add color error:', error);
    return false;
  }
}

function toggleColorAvailability(colorId) {
  try {
    db.run('UPDATE colors SET available = CASE WHEN available = 1 THEN 0 ELSE 1 END WHERE id = ?', [colorId]);
    saveDbToIndexedDb();
    return true;
  } catch (error) {
    console.error('Toggle color error:', error);
    return false;
  }
}

function deleteColor(colorId) {
  try {
    const result = db.exec('SELECT COUNT(*) FROM orders WHERE color_id = ? AND status IN ("pending", "in_progress", "confirmed")', [colorId]);
    if (result[0].values[0][0] > 0) return false;
    db.run('DELETE FROM colors WHERE id = ?', [colorId]);
    saveDbToIndexedDb();
    return true;
  } catch (error) {
    console.error('Delete color error:', error);
    return false;
  }
}

// ========================================
// CRUD: PLANS
// ========================================

function getAllPlans() {
  try {
    const result = db.exec('SELECT * FROM plans ORDER BY priority_level');
    return result.length > 0 ? rowsToObjects(result[0]) : [];
  } catch (error) {
    console.error('Get plans error:', error);
    return [];
  }
}

function getPlanById(planId) {
  try {
    const result = db.exec('SELECT * FROM plans WHERE id = ?', [planId]);
    return result.length > 0 && result[0].values.length > 0 ? rowToObject(result[0]) : null;
  } catch (error) {
    return null;
  }
}

// ========================================
// METRICS
// ========================================

function getDashboardMetrics() {
  try {
    const pending = db.exec('SELECT COUNT(*) FROM orders WHERE status = "pending"')[0].values[0][0];
    const confirmed = db.exec('SELECT COUNT(*) FROM orders WHERE status = "confirmed"')[0].values[0][0];
    const inProgress = db.exec('SELECT COUNT(*) FROM orders WHERE status = "in_progress"')[0].values[0][0];
    const ready = db.exec('SELECT COUNT(*) FROM orders WHERE status = "ready"')[0].values[0][0];
    const completed = db.exec('SELECT COUNT(*) FROM orders WHERE status = "completed"')[0].values[0][0];
    const users = db.exec('SELECT COUNT(*) FROM users WHERE status = "active"')[0].values[0][0];
    const totalOrders = db.exec('SELECT COUNT(*) FROM orders')[0].values[0][0];

    return { pending, confirmed, inProgress, ready, completed, users, totalOrders };
  } catch (error) {
    console.error('Metrics error:', error);
    return { pending: 0, confirmed: 0, inProgress: 0, ready: 0, completed: 0, users: 0, totalOrders: 0 };
  }
}

// ========================================
// EXPORT / IMPORT
// ========================================

function exportDatabase() {
  try {
    return db.export();
  } catch (error) {
    console.error('Export error:', error);
    return null;
  }
}

function importDatabase(data) {
  try {
    db = new SQL.Database(data);
    window.db = db;
    saveDbToIndexedDb();
    return true;
  } catch (error) {
    console.error('Import error:', error);
    return false;
  }
}

function exportToJson() {
  try {
    const data = {
      users: getAllUsers(),
      orders: getAllOrders(),
      plans: getAllPlans(),
      colors: getAllColors(),
      exported_at: new Date().toISOString()
    };
    return JSON.stringify(data, null, 2);
  } catch (error) {
    console.error('JSON export error:', error);
    return null;
  }
}

// ========================================
// HELPERS
// ========================================

function rowToObject(resultSet) {
  const obj = {};
  resultSet.columns.forEach((col, i) => { obj[col] = resultSet.values[0][i]; });
  return obj;
}

function rowsToObjects(resultSet) {
  return resultSet.values.map(row => {
    const obj = {};
    resultSet.columns.forEach((col, i) => { obj[col] = row[i]; });
    return obj;
  });
}
