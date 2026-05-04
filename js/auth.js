// ========================================
// AUTH.JS - Gestione Autenticazione e Sessione
// ========================================

// Chiave per localStorage sessione
const SESSION_KEY = 'pedrostamp3d_session';
// Nome cookie sessione (fallback)
const SESSION_COOKIE = 'pedrostamp3d_session';

// ========================================
// GESTIONE SESSIONE
// ========================================

// Funzione per salvare la sessione
function saveSession(userId, role) {
  const session = {
    userId,
    role,
    timestamp: Date.now()
  };
  const payload = JSON.stringify(session);
  // Salvo in localStorage
  localStorage.setItem(SESSION_KEY, payload);
  // Fallback cookie (persistente fino a logout)
  setCookie(SESSION_COOKIE, payload);
}

// Funzione per ottenere la sessione
function getSession() {
  let sessionStr = localStorage.getItem(SESSION_KEY);
  // Se non c'è in localStorage, provo a ripristinare dal cookie
  if (!sessionStr) {
    sessionStr = getCookie(SESSION_COOKIE);
    if (sessionStr) {
      localStorage.setItem(SESSION_KEY, sessionStr);
    }
  }
  if (!sessionStr) return null;
  
  try {
    return JSON.parse(sessionStr);
  } catch (error) {
    console.error('Errore parsing sessione:', error);
    // Se la sessione è corrotta, la rimuovo
    clearSession();
    return null;
  }
}

// Funzione per verificare se la sessione è valida
function isSessionValid() {
  const session = getSession();
  if (!session) return false;

  // Sessione valida finché l'utente non fa logout
  // Mantengo il controllo minimo sui campi necessari
  return Boolean(session.userId && session.role);
}

// Funzione per cancellare la sessione (logout)
function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  deleteCookie(SESSION_COOKIE);
}

// ========================================
// COOKIE HELPERS (fallback session)
// ========================================

function setCookie(name, value) {
  // Cookie “perpetuo” (circa 10 anni) finché non fai logout
  const maxAgeSeconds = 10 * 365 * 24 * 60 * 60;
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAgeSeconds}; Path=/; SameSite=Lax`;
}

function getCookie(name) {
  const cookies = document.cookie ? document.cookie.split('; ') : [];
  for (const entry of cookies) {
    const idx = entry.indexOf('=');
    const key = idx >= 0 ? entry.slice(0, idx) : entry;
    if (key === name) {
      const val = idx >= 0 ? entry.slice(idx + 1) : '';
      try {
        return decodeURIComponent(val);
      } catch {
        return val;
      }
    }
  }
  return null;
}

function deleteCookie(name) {
  document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
}

// ========================================
// LOGIN
// ========================================

// Funzione per il login
async function login(userId, password) {
  try {
    // Inizializzo il database se non è già inizializzato
    if (!window.db) {
      await initDb();
    }
    
    // Cerco l'utente per user_id
    const user = getUserByUserId(userId);
    
    // Se l'utente non esiste
    if (!user) {
      return { success: false, message: 'User ID o password non validi' };
    }
    
    // Se l'utente è disabilitato
    if (user.status === 'disabled') {
      return { success: false, message: 'Account disabilitato' };
    }
    
    // Verifico la password (hash semplice)
    const passwordHash = btoa(password);
    if (user.password_hash !== passwordHash) {
      return { success: false, message: 'User ID o password non validi' };
    }
    
    // Determino il ruolo (admin se user_id è 'ADMIN')
    const role = user.user_id === 'ADMIN' ? 'admin' : 'user';
    
    // Salvo la sessione
    saveSession(user.user_id, role);
    
    return { success: true, role, user };
  } catch (error) {
    console.error('Errore login:', error);
    return { success: false, message: 'Errore durante il login' };
  }
}

// ========================================
// LOGOUT
// ========================================

// Funzione per il logout
function logout() {
  // Cancello la sessione
  clearSession();
  
  // Reindirizzo alla home
  window.location.href = 'index.html';
}

// ========================================
// ROUTE GUARD
// ========================================

// Funzione per proteggere le pagine che richiedono autenticazione
// Ora restituisce solo true/false senza reindirizzare
function requireAuth(requiredRole = null) {
  // Verifico se la sessione è valida
  if (!isSessionValid()) {
    // Se non è valida, restituisco false (non reindirizzo più)
    return false;
  }
  
  // Se è richiesto un ruolo specifico
  if (requiredRole) {
    const session = getSession();
    if (session.role !== requiredRole) {
      // Se il ruolo non corrisponde, restituisco false
      return false;
    }
  }
  
  return true;
}

// ========================================
// UTILITY
// ========================================

// Funzione per ottenere l'utente corrente
function getCurrentUser() {
  const session = getSession();
  if (!session) return null;
  
  try {
    const user = getUserByUserId(session.userId);
    return user;
  } catch (error) {
    console.error('Errore ottenimento utente corrente:', error);
    return null;
  }
}

// Funzione per verificare se l'utente è admin
function isAdmin() {
  const session = getSession();
  return session && session.role === 'admin';
}

// Funzione per verificare se l'utente è user
function isUser() {
  const session = getSession();
  return session && session.role === 'user';
}
