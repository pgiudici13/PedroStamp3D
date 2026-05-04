// ========================================
// AUTH.JS - Authentication & Sessions v2.0
// ========================================

function saveSession(userId, role) {
  const session = {
    userId: userId,
    role: role,
    timestamp: Date.now()
  };
  try {
    localStorage.setItem('ps3d_session', JSON.stringify(session));
    document.cookie = `ps3d_session=${encodeURIComponent(JSON.stringify(session))}; path=/; max-age=86400; SameSite=Strict`;
  } catch {
    document.cookie = `ps3d_session=${encodeURIComponent(JSON.stringify(session))}; path=/; max-age=86400; SameSite=Strict`;
  }
}

function getSession() {
  try {
    const stored = localStorage.getItem('ps3d_session');
    if (stored) return JSON.parse(stored);
  } catch {}

  try {
    const cookies = document.cookie.split(';');
    for (const cookie of cookies) {
      const [name, value] = cookie.trim().split('=');
      if (name === 'ps3d_session' && value) {
        return JSON.parse(decodeURIComponent(value));
      }
    }
  } catch {}

  return null;
}

function isSessionValid() {
  const session = getSession();
  if (!session || !session.userId) return false;

  const maxAge = 24 * 60 * 60 * 1000;
  if (Date.now() - session.timestamp > maxAge) {
    clearSession();
    return false;
  }

  return true;
}

function clearSession() {
  try { localStorage.removeItem('ps3d_session'); } catch {}
  document.cookie = 'ps3d_session=; path=/; max-age=0; SameSite=Strict';
}

function login(userId, password) {
  try {
    const user = getUserByUserId(userId);
    if (!user) {
      return { success: false, message: 'Utente non trovato' };
    }

    if (user.status !== 'active') {
      return { success: false, message: 'Account disattivato' };
    }

    const passwordHash = btoa(password);
    if (user.password_hash !== passwordHash) {
      return { success: false, message: 'Password non corretta' };
    }

    const role = userId === 'ADMIN' ? 'admin' : 'user';
    saveSession(userId, role);

    return { success: true, role: role };
  } catch (error) {
    console.error('Login error:', error);
    return { success: false, message: 'Errore di autenticazione' };
  }
}

function logout() {
  clearSession();
  window.location.href = 'index.html';
}

function requireAuth(requiredRole) {
  const session = getSession();
  if (!session || !isSessionValid()) {
    window.location.href = 'login.html';
    return false;
  }

  if (requiredRole && session.role !== requiredRole) {
    window.location.href = session.role === 'admin' ? 'admin.html' : 'dashboard.html';
    return false;
  }

  return true;
}

function getCurrentUser() {
  const session = getSession();
  if (!session) return null;
  return getUserByUserId(session.userId);
}
