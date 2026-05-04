// ========================================
// PAGE-ADMIN.JS - Controller Dashboard Admin
// ========================================

// Aspetto che il DOM sia caricato
document.addEventListener('DOMContentLoaded', async () => {
  // Inizializzo le icone Lucide
  lucide.createIcons();
  
  // Verifico l'autenticazione admin (senza reindirizzamento)
  if (!requireAuth('admin')) {
    // Se non autenticato, mostro messaggio di errore
    document.body.innerHTML = `
      <div class="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div class="text-center">
          <h1 class="text-3xl font-serif text-white mb-4" style="font-family: 'Playfair Display', serif;">Accesso Non Autorizzato</h1>
          <p class="text-[#a0a0a0] mb-6">Devi effettuare il login come admin per accedere a questa pagina.</p>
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
  
  // Inizializzo la navigazione sidebar
  initSidebarNavigation();
  
  // Carico la vista dashboard di default
  loadDashboardView();
  
  // Inizializzo i modali
  initModals();
  
  // Inizializzo i form
  initForms();
  
  // Inizializzo il logout
  initLogout();
  
  // Inizializzo export/import DB
  initDbExportImport();
});

// ========================================
// NAVIGAZIONE SIDEBAR
// ========================================

function initSidebarNavigation() {
  // Seleziono tutti i link di navigazione
  const navLinks = document.querySelectorAll('.admin-nav-item, .nav-link');
  const allViews = Array.from(document.querySelectorAll('.view-content'));
  
  // Per ogni link
  navLinks.forEach((link) => {
    // Aggiungo event listener click
    link.addEventListener('click', (e) => {
      // Prevengo il comportamento default
      e.preventDefault();

      // Vista corrente (prima visibile)
      const currentView = allViews.find((v) => !v.classList.contains('hidden'));
      
      // Rimuovo la classe active da tutti i link
      navLinks.forEach((l) => {
        l.classList.remove('active', 'text-[#00d4aa]', 'bg-[#1a1a1a]');
        if (!l.classList.contains('text-[#666666]')) {
          l.classList.add('text-[#666666]');
        }
      });
      
      // Aggiungo la classe active al link cliccato
      link.classList.add('active', 'text-[#00d4aa]', 'bg-[#1a1a1a]');
      link.classList.remove('text-[#666666]');
      
      // Ottengo la vista da caricare
      const view = link.getAttribute('data-view');

      // Funzione che mostra la vista selezionata con animazione
      const showNextView = () => {
        // Nascondo tutte le viste e pulisco classi animazione
        allViews.forEach((v) => {
          v.classList.remove('view-enter', 'view-exit');
          v.classList.add('hidden');
        });

        // Mostro la vista selezionata
        const viewElement = document.getElementById(`view-${view}`);
        if (!viewElement) return;

        viewElement.classList.remove('hidden');
        viewElement.classList.remove('view-exit');
        viewElement.classList.add('view-enter');

        // Carico i dati specifici della vista
        switch (view) {
          case 'dashboard':
            loadDashboardView();
            break;
          case 'requests':
            loadRequestsView();
            break;
          case 'users':
            loadUsersView();
            break;
          case 'colors':
            loadColorsView();
            break;
          case 'plans':
            loadPlansView();
            break;
          case 'settings':
            loadSettingsView();
            break;
        }
      };
      
      // Se ho una vista corrente, faccio exit e poi enter (altrimenti mostro subito)
      if (currentView) {
        currentView.classList.remove('view-enter');
        currentView.classList.add('view-exit');
        setTimeout(() => {
          showNextView();
        }, 220);
      } else {
        showNextView();
      }
    });
  });
}

// ========================================
// VISTA DASHBOARD
// ========================================

function loadDashboardView() {
  // Carico le metriche
  const metrics = getDashboardMetrics();
  
  // Aggiorno le card metriche
  document.getElementById('metric-pending').textContent = metrics.pending;
  document.getElementById('metric-in-progress').textContent = metrics.inProgress;
  document.getElementById('metric-ready').textContent = metrics.ready;
  document.getElementById('metric-users').textContent = metrics.users;
  
  // Carico le ultime richieste
  loadRecentRequests();
  
  // Carico il grafico
  loadRequestsChart();
}

function loadRecentRequests() {
  // Ottengo tutte le richieste
  const requests = getAllRequests();
  
  // Prendo le prime 5
  const recentRequests = requests.slice(0, 5);
  
  // Seleziono la tabella
  const tableBody = document.getElementById('recent-requests-table');
  if (!tableBody) return;
  
  // Se non ci sono richieste
  if (recentRequests.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" class="text-center text-[#666666] py-8">Nessuna richiesta</td>
      </tr>
    `;
    return;
  }
  
  // Genero l'HTML delle righe
  tableBody.innerHTML = recentRequests.map((request) => {
    const statusBadge = getStatusBadge(request.status);
    
    return `
      <tr class="border-b border-[#222222] hover:bg-[#1a1a1a] transition-colors">
        <td class="py-3 px-4 text-[#a0a0a0]">#${request.id}</td>
        <td class="py-3 px-4 text-[#a0a0a0]">${request.user_name || 'N/A'}</td>
        <td class="py-3 px-4 text-[#a0a0a0]">${request.plan_name || 'N/A'}</td>
        <td class="py-3 px-4 text-[#a0a0a0]">${request.priority}</td>
        <td class="py-3 px-4">${statusBadge}</td>
        <td class="py-3 px-4">
          <button class="text-[#00d4aa] hover:underline text-sm" onclick="viewRequestDetails(${request.id})">Dettagli</button>
        </td>
      </tr>
    `;
  }).join('');
}

function loadRequestsChart() {
  // Ottengo tutte le richieste
  const requests = getAllRequests();
  
  // Raggruppo per giorno (ultimi 7 giorni)
  const last7Days = [];
  const today = new Date();
  
  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    last7Days.push(date.toISOString().slice(0, 10));
  }
  
  const requestsPerDay = last7Days.map((date) => {
    return requests.filter((r) => r.created_at && r.created_at.startsWith(date)).length;
  });
  
  // Seleziono il canvas
  const ctx = document.getElementById('requests-chart');
  if (!ctx) return;
  
  // Creo il grafico
  new Chart(ctx, {
    type: 'line',
    data: {
      labels: last7Days.map((d) => new Date(d).toLocaleDateString('it-IT', { weekday: 'short' })),
      datasets: [{
        label: 'Richieste',
        data: requestsPerDay,
        borderColor: '#00d4aa',
        backgroundColor: 'rgba(0, 212, 170, 0.2)',
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        x: {
          grid: {
            color: '#222222'
          },
          ticks: {
            color: '#666666'
          }
        },
        y: {
          grid: {
            color: '#222222'
          },
          ticks: {
            color: '#666666'
          },
          beginAtZero: true
        }
      }
    }
  });
}

// ========================================
// VISTA RICHIESTE
// ========================================

function loadRequestsView() {
  // Ottengo tutte le richieste
  const requests = getAllRequests();
  
  // Seleziono la tabella
  const tableBody = document.getElementById('requests-table');
  if (!tableBody) return;
  
  // Se non ci sono richieste
  if (requests.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="8" class="text-center text-[#666666] py-8">Nessuna richiesta</td>
      </tr>
    `;
    return;
  }
  
  // Genero l'HTML delle righe
  tableBody.innerHTML = requests.map((request) => {
    const statusBadge = getStatusBadge(request.status);
    
    return `
      <tr class="border-b border-[#222222] hover:bg-[#1a1a1a] transition-colors">
        <td class="py-3 px-4 text-[#a0a0a0]">#${request.id}</td>
        <td class="py-3 px-4 text-[#a0a0a0]">${request.user_name || 'N/A'}</td>
        <td class="py-3 px-4 text-[#a0a0a0]">${request.file_path || 'N/A'}</td>
        <td class="py-3 px-4 text-[#a0a0a0]">${request.color_name || 'N/A'}</td>
        <td class="py-3 px-4 text-[#a0a0a0]">${request.priority}</td>
        <td class="py-3 px-4">${statusBadge}</td>
        <td class="py-3 px-4 text-[#a0a0a0]">${new Date(request.created_at).toLocaleDateString('it-IT')}</td>
        <td class="py-3 px-4">
          <button class="text-[#00d4aa] hover:underline text-sm" onclick="viewRequestDetails(${request.id})">Dettagli</button>
        </td>
      </tr>
    `;
  }).join('');
}

// ========================================
// VISTA UTENTI
// ========================================

function loadUsersView() {
  // Ottengo tutti gli utenti
  const users = getAllUsers();
  
  // Seleziono la tabella
  const tableBody = document.getElementById('users-table');
  if (!tableBody) return;
  
  // Se non ci sono utenti
  if (users.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="8" class="text-center text-[#666666] py-8">Nessun utente</td>
      </tr>
    `;
    return;
  }
  
  // Genero l'HTML delle righe
  tableBody.innerHTML = users.map((user) => {
    const statusBadge = user.status === 'active' 
      ? '<span class="badge badge-completed">Attivo</span>'
      : '<span class="badge badge-cancelled">Disabilitato</span>';
    
    return `
      <tr class="border-b border-[#222222] hover:bg-[#1a1a1a] transition-colors">
        <td class="py-3 px-4 text-[#a0a0a0]">#${user.id}</td>
        <td class="py-3 px-4 text-white">${user.name}</td>
        <td class="py-3 px-4 text-[#a0a0a0]">${user.user_id}</td>
        <td class="py-3 px-4 text-[#a0a0a0]">${user.plan_id || 'N/A'}</td>
        <td class="py-3 px-4 text-[#00d4aa]">${user.credits}</td>
        <td class="py-3 px-4">${statusBadge}</td>
        <td class="py-3 px-4 text-[#a0a0a0]">${user.created_by}</td>
        <td class="py-3 px-4">
          <button class="text-[#00d4aa] hover:underline text-sm mr-2" onclick="editUser(${user.id})">Modifica</button>
          <button class="text-[#ef4444] hover:underline text-sm" onclick="disableUser(${user.id})">Disabilita</button>
        </td>
      </tr>
    `;
  }).join('');
}

// ========================================
// VISTA COLORI
// ========================================

function loadColorsView() {
  // Ottengo tutti i colori
  const colors = getAllColors();
  
  // Seleziono la griglia
  const colorsGrid = document.getElementById('colors-grid');
  if (!colorsGrid) return;
  
  // Se non ci sono colori
  if (colors.length === 0) {
    colorsGrid.innerHTML = `
      <div class="col-span-full text-center text-[#666666] py-8">
        <p>Nessun colore disponibile</p>
      </div>
    `;
    return;
  }
  
  // Genero l'HTML delle card
  colorsGrid.innerHTML = colors.map((color) => {
    const availabilityBadge = color.available
      ? '<span class="badge badge-completed">Disponibile</span>'
      : '<span class="badge badge-cancelled">Esaurito</span>';
    
    return `
      <div class="bg-[#111111] border border-[#222222] rounded-xl p-6 hover:bg-[#1a1a1a] transition-colors">
        <div class="flex items-center justify-between mb-4">
          <div class="w-12 h-12 rounded-lg" style="background-color: ${color.hex_code};"></div>
          ${availabilityBadge}
        </div>
        <h3 class="font-semibold text-white mb-2">${color.name}</h3>
        <p class="text-[#666666] text-sm mb-4">${color.hex_code}</p>
        <div class="flex gap-2">
          <button class="text-[#00d4aa] hover:underline text-sm" onclick="toggleColor(${color.id})">Toggle</button>
          <button class="text-[#ef4444] hover:underline text-sm" onclick="deleteColor(${color.id})">Elimina</button>
        </div>
      </div>
    `;
  }).join('');
}

// ========================================
// VISTA PIANI
// ========================================

function loadPlansView() {
  // Ottengo tutti i piani
  const plans = getAllPlans();
  
  // Seleziono la griglia
  const plansGrid = document.getElementById('plans-grid');
  if (!plansGrid) return;
  
  // Se non ci sono piani
  if (plans.length === 0) {
    plansGrid.innerHTML = `
      <div class="col-span-full text-center text-[#666666] py-8">
        <p>Nessun piano disponibile</p>
      </div>
    `;
    return;
  }
  
  // Genero l'HTML delle card
  plansGrid.innerHTML = plans.map((plan) => {
    return `
      <div class="bg-[#111111] border border-[#222222] rounded-xl p-6 hover:bg-[#1a1a1a] transition-colors">
        <h3 class="font-semibold text-white mb-2">${plan.name}</h3>
        <div class="text-[48px] font-bold text-[#00d4aa] mb-4">${plan.credits}</div>
        <ul class="space-y-2 text-sm text-[#a0a0a0]">
          <li>Richieste/mese: ${plan.monthly_requests === -1 ? 'Illimitate' : plan.monthly_requests}</li>
          <li>Priorità: ${plan.priority_level}</li>
          <li>Supporto: ${plan.support_level}</li>
        </ul>
      </div>
    `;
  }).join('');
}

// ========================================
// VISTA IMPOSTAZIONI
// ========================================

function loadSettingsView() {
  // La vista impostazioni è già statica nell'HTML
  // Qui posso aggiungere logica extra se necessario
}

// ========================================
// MODAL
// ========================================

function initModals() {
  // Modal dettagli richiesta
  const requestModal = document.getElementById('request-modal');
  const closeRequestModalBtn = document.getElementById('close-modal-btn');
  
  if (closeRequestModalBtn) {
    closeRequestModalBtn.addEventListener('click', () => {
      requestModal.classList.add('hidden');
    });
  }
  
  // Modal aggiungi utente
  const userModal = document.getElementById('user-modal');
  const addUserBtn = document.getElementById('add-user-btn');
  const closeUserModalBtn = document.getElementById('close-user-modal-btn');
  
  if (addUserBtn) {
    addUserBtn.addEventListener('click', () => {
      userModal.classList.remove('hidden');
    });
  }
  
  if (closeUserModalBtn) {
    closeUserModalBtn.addEventListener('click', () => {
      userModal.classList.add('hidden');
    });
  }
  
  // Modal aggiungi colore
  const colorModal = document.getElementById('color-modal');
  const addColorBtn = document.getElementById('add-color-btn');
  const closeColorModalBtn = document.getElementById('close-color-modal-btn');
  
  if (addColorBtn) {
    addColorBtn.addEventListener('click', () => {
      colorModal.classList.remove('hidden');
    });
  }
  
  if (closeColorModalBtn) {
    closeColorModalBtn.addEventListener('click', () => {
      colorModal.classList.add('hidden');
    });
  }
}

// ========================================
// FORMS
// ========================================

function initForms() {
  // Form aggiungi utente
  const addUserForm = document.getElementById('add-user-form');
  if (addUserForm) {
    addUserForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const name = document.getElementById('new-user-name').value;
      const userId = document.getElementById('new-user-id').value;
      const password = document.getElementById('new-user-password').value;
      const planId = parseInt(document.getElementById('new-user-plan').value);
      
      const success = createUser(name, userId, password, planId, 'ADMIN');
      
      if (success) {
        showToast('Utente creato con successo', 'success');
        document.getElementById('user-modal').classList.add('hidden');
        addUserForm.reset();
        loadUsersView();
      } else {
        showToast('Errore creazione utente', 'error');
      }
    });
  }
  
  // Form aggiungi colore
  const addColorForm = document.getElementById('add-color-form');
  if (addColorForm) {
    addColorForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const name = document.getElementById('new-color-name').value;
      const hexCode = document.getElementById('new-color-hex').value;
      
      const success = addColor(name, hexCode);
      
      if (success) {
        showToast('Colore aggiunto con successo', 'success');
        document.getElementById('color-modal').classList.add('hidden');
        addColorForm.reset();
        loadColorsView();
      } else {
        showToast('Errore aggiunta colore', 'error');
      }
    });
  }
}

// ========================================
// EXPORT/IMPORT DB
// ========================================

function initDbExportImport() {
  // Export DB
  const exportDbBtn = document.getElementById('export-db-btn');
  const exportDbSettingsBtn = document.getElementById('export-db-settings-btn');
  
  [exportDbBtn, exportDbSettingsBtn].forEach((btn) => {
    if (btn) {
      btn.addEventListener('click', () => {
        const success = exportDatabaseToFile();
        if (success) {
          showToast('Database esportato con successo', 'success');
        } else {
          showToast('Errore export database', 'error');
        }
      });
    }
  });
  
  // Import DB
  const importDbInput = document.getElementById('import-db-input');
  if (importDbInput) {
    importDbInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      
      if (confirm('Sei sicuro di voler importare questo database? Questo sovrascriverà il database corrente.')) {
        try {
          await importDatabaseFromFile(file);
          showToast('Database importato con successo', 'success');
          // Ricarico la vista corrente
          location.reload();
        } catch (error) {
          showToast('Errore import database', 'error');
        }
      }
    });
  }
}

// ========================================
// LOGOUT
// ========================================

function initLogout() {
  const logoutBtn = document.getElementById('admin-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      logout();
    });
  }
}

// ========================================
// FUNZIONI GLOBALI (per onclick inline)
// ========================================

// Dettagli richiesta
window.viewRequestDetails = function(requestId) {
  // Implementazione: aprirei il modal con i dettagli
  console.log('View request details:', requestId);
  showToast('Dettagli richiesta non implementati ancora', 'info');
};

// Modifica utente
window.editUser = function(userId) {
  console.log('Edit user:', userId);
  showToast('Modifica utente non implementata ancora', 'info');
};

// Disabilita utente
window.disableUser = function(userId) {
  if (confirm('Sei sicuro di voler disabilitare questo utente?')) {
    const success = disableUser(userId);
    if (success) {
      showToast('Utente disabilitato', 'success');
      loadUsersView();
    } else {
      showToast('Errore disabilitazione utente', 'error');
    }
  }
};

// Toggle colore
window.toggleColor = function(colorId) {
  const success = toggleColorAvailability(colorId);
  if (success) {
    showToast('Disponibilità colore aggiornata', 'success');
    loadColorsView();
  } else {
    showToast('Errore aggiornamento colore', 'error');
  }
};

// Elimina colore
window.deleteColor = function(colorId) {
  if (confirm('Sei sicuro di voler eliminare questo colore?')) {
    const success = deleteColor(colorId);
    if (success) {
      showToast('Colore eliminato', 'success');
      loadColorsView();
    } else {
      showToast('Errore eliminazione colore', 'error');
    }
  }
};

// ========================================
// UTILITY
// ========================================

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

function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'fixed bottom-4 right-4 z-50 space-y-2';
    document.body.appendChild(container);
  }
  
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  
  container.appendChild(toast);
  
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => {
      container.removeChild(toast);
    }, 300);
  }, 4000);
}
