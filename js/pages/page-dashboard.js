// ========================================
// PAGE-DASHBOARD.JS - Controller Dashboard Utente
// ========================================

// Aspetto che il DOM sia caricato
document.addEventListener('DOMContentLoaded', async () => {
  // Inizializzo le icone Lucide
  lucide.createIcons();
  
  // Verifico l'autenticazione (senza reindirizzamento)
  if (!requireAuth('user')) {
    // Se non autenticato, mostro messaggio di errore
    document.body.innerHTML = `
      <div class="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div class="text-center">
          <h1 class="text-3xl font-serif text-white mb-4" style="font-family: 'Playfair Display', serif;">Accesso Non Autorizzato</h1>
          <p class="text-[#a0a0a0] mb-6">Devi effettuare il login per accedere a questa pagina.</p>
          <a href="login.html" class="px-6 py-3 bg-[#00d4aa] text-black font-semibold rounded-lg hover:bg-[#00c49a] transition-all">Vai al Login</a>
        </div>
      </div>
    `;
    return;
  }
  
  // Inizializzo il database
  try {
    await initDb();
  } catch (error) {
    console.error('Errore inizializzazione database:', error);
    showToast('Errore caricamento database', 'error');
    return;
  }
  
  // Carico i dati utente
  loadUserData();
  
  // Carico i colori disponibili
  loadColors();
  
  // Carico le richieste dell'utente
  loadUserRequests();
  
  // Inizializzo il form di richiesta
  initRequestForm();
  
  // Inizializzo il logout
  initLogout();
});

// ========================================
// CARICAMENTO DATI UTENTE
// ========================================

function loadUserData() {
  // Ottengo l'utente corrente
  const user = getCurrentUser();
  
  if (!user) {
    console.error('Utente non trovato');
    return;
  }
  
  // Mostro il nome utente
  const userNameEl = document.getElementById('user-name');
  if (userNameEl) {
    userNameEl.textContent = user.name;
  }
  
  // Ottengo i dettagli del piano
  const plans = getAllPlans();
  const userPlan = plans.find((p) => p.id === user.plan_id);
  
  // Mostro il piano
  const userPlanEl = document.getElementById('user-plan');
  if (userPlanEl) {
    userPlanEl.textContent = userPlan ? userPlan.name : '-';
  }
  
  // Mostro i crediti
  const userCreditsEl = document.getElementById('user-credits');
  if (userCreditsEl) {
    userCreditsEl.textContent = user.credits;
  }
  
  // Mostro le richieste mensili
  const userMonthlyRequestsEl = document.getElementById('user-monthly-requests');
  if (userMonthlyRequestsEl) {
    userMonthlyRequestsEl.textContent = userPlan ? userPlan.monthly_requests : '-';
  }
}

// ========================================
// CARICAMENTO COLORI
// ========================================

function loadColors() {
  // Ottengo i colori disponibili
  const colors = getAvailableColors();
  
  // Seleziono il select dei colori
  const colorSelect = document.getElementById('color');
  if (!colorSelect) return;
  
  // Svuoto le opzioni esistenti (tranne la prima)
  while (colorSelect.options.length > 1) {
    colorSelect.remove(1);
  }
  
  // Aggiungo le opzioni dei colori
  colors.forEach((color) => {
    const option = document.createElement('option');
    option.value = color.id;
    option.textContent = color.name;
    colorSelect.appendChild(option);
  });
}

// ========================================
// CARICAMENTO RICHIESTE UTENTE
// ========================================

function loadUserRequests() {
  // Ottengo la sessione
  const session = getSession();
  if (!session) return;
  
  // Ottengo le richieste dell'utente
  const requests = getRequestsByUserId(session.userId);
  
  // Seleziono il container delle richieste
  const requestsListEl = document.getElementById('requests-list');
  if (!requestsListEl) return;
  
  // Se non ci sono richieste
  if (requests.length === 0) {
    requestsListEl.innerHTML = `
      <div class="text-center text-[#666666] py-8">
        <i data-lucide="file-text" class="w-12 h-12 mx-auto mb-4 text-[#333333]"></i>
        <p>Nessuna richiesta ancora</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  // Genero l'HTML delle richieste
  requestsListEl.innerHTML = requests.map((request) => {
    // Determino il badge stato
    const statusBadge = getStatusBadge(request.status);
    
    // Determino il nome colore
    const colorName = request.color_name || 'N/A';
    
    return `
      <div class="bg-[#111111] border border-[#222222] rounded-lg p-6 hover:bg-[#1a1a1a] transition-colors">
        <div class="flex items-start justify-between mb-4">
          <div>
            <h3 class="font-semibold text-white mb-1">${request.file_path || 'Senza nome'}</h3>
            <p class="text-[#a0a0a0] text-sm">${request.description || ''}</p>
          </div>
          ${statusBadge}
        </div>
        <div class="flex items-center gap-4 text-sm text-[#666666]">
          <span>Colore: ${colorName}</span>
          <span>Priorità: ${request.priority}</span>
          <span>${new Date(request.created_at).toLocaleDateString('it-IT')}</span>
        </div>
      </div>
    `;
  }).join('');
  
  // Ricreo le icone
  lucide.createIcons();
}

// Funzione helper per ottenere il badge stato
function getStatusBadge(status) {
  const statusMap = {
    pending: { class: 'badge-pending', label: 'In attesa' },
    in_progress: { class: 'badge-in-progress', label: 'In lavorazione' },
    ready: { class: 'badge-ready', label: 'Pronta' },
    completed: { class: 'badge-completed', label: 'Completata' },
    cancelled: { class: 'badge-cancelled', label: 'Cancellata' }
  };
  
  const statusInfo = statusMap[status] || { class: 'badge-pending', label: status };
  
  return `<span class="badge ${statusInfo.class}">${statusInfo.label}</span>`;
}

// ========================================
// FORM RICHIESTA
// ========================================

function initRequestForm() {
  // Seleziono il form
  const form = document.getElementById('request-form');
  if (!form) return;
  
  // Aggiungo event listener submit
  form.addEventListener('submit', async (e) => {
    // Prevengo il comportamento default
    e.preventDefault();
    
    // Ottengo i valori dal form
    const fileName = document.getElementById('file-name').value;
    const fileLink = document.getElementById('file-link').value;
    const description = document.getElementById('description').value;
    const colorId = document.getElementById('color').value;
    
    // Ottengo l'utente corrente
    const user = getCurrentUser();
    if (!user) {
      showToast('Utente non autenticato', 'error');
      return;
    }
    
    // Creo la richiesta
    const success = createRequest(user.user_id, fileName || fileLink, description, colorId);
    
    if (success) {
      showToast('Richiesta inviata con successo', 'success');
      // Resetto il form
      form.reset();
      // Ricarico le richieste
      loadUserRequests();
    } else {
      showToast('Errore invio richiesta', 'error');
    }
  });
}

// ========================================
// LOGOUT
// ========================================

function initLogout() {
  // Seleziono il bottone logout
  const logoutBtn = document.getElementById('logout-btn');
  if (!logoutBtn) return;
  
  // Aggiungo event listener click
  logoutBtn.addEventListener('click', () => {
    logout();
  });
}

// ========================================
// TOAST (Semplice implementazione inline)
// ========================================

function showToast(message, type = 'info') {
  // Creo il container se non esiste
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'fixed bottom-4 right-4 z-50 space-y-2';
    document.body.appendChild(container);
  }
  
  // Creo l'elemento toast
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  
  // Aggiungo al container
  container.appendChild(toast);
  
  // Rimuovo dopo 4 secondi
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => {
      container.removeChild(toast);
    }, 300);
  }, 4000);
}
