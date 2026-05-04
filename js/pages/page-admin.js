// ========================================
// PAGE-ADMIN.JS - Admin Dashboard v2.0
// ========================================

const statusLabels = {
  pending: 'In Attesa', confirmed: 'Confermata', in_progress: 'In Lavorazione',
  quality_check: 'Controllo Qualità', ready: 'Pronta', completed: 'Completata', cancelled: 'Cancellata'
};

const statusBadgeClass = {
  pending: 'badge-pending', confirmed: 'badge-confirmed', in_progress: 'badge-in-progress',
  quality_check: 'badge-quality_check', ready: 'badge-ready', completed: 'badge-completed', cancelled: 'badge-cancelled'
};

let ordersChart = null;

// ========================================
// INIT
// ========================================

document.addEventListener('DOMContentLoaded', async () => {
  await initDb();
  lucide.createIcons();

  const session = getSession();
  if (!session || session.role !== 'admin') {
    window.location.href = 'login.html';
    return;
  }

  initSidebar();
  initModals();
  initForms();
  initDbOperations();
  loadDashboardView();
});

// ========================================
// SIDEBAR NAV
// ========================================

function initSidebar() {
  const navItems = document.querySelectorAll('[data-view]');
  const sidebar = document.getElementById('admin-sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  const menuBtn = document.getElementById('mobile-menu-btn');

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const view = item.getAttribute('data-view');
      switchView(view);
      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      sidebar.classList.remove('open');
      overlay.classList.remove('active');
    });
  });

  menuBtn.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('active');
  });

  overlay.addEventListener('click', () => {
    sidebar.classList.remove('open');
    overlay.classList.remove('active');
  });

  document.getElementById('admin-logout-btn').addEventListener('click', () => { logout(); });
}

function switchView(viewName) {
  document.querySelectorAll('.view-content').forEach(v => v.classList.add('hidden'));
  const targetView = document.getElementById(`view-${viewName}`);
  if (targetView) {
    targetView.classList.remove('hidden');
    targetView.classList.add('view-enter');
    setTimeout(() => targetView.classList.remove('view-enter'), 400);
  }

  const loaders = {
    dashboard: loadDashboardView,
    orders: loadOrdersView,
    users: loadUsersView,
    colors: loadColorsView,
    plans: loadPlansView
  };

  if (loaders[viewName]) loaders[viewName]();
}

// ========================================
// DASHBOARD VIEW
// ========================================

function loadDashboardView() {
  const metrics = getDashboardMetrics();
  const grid = document.getElementById('metrics-grid');

  grid.innerHTML = [
    { label: 'In Attesa', value: metrics.pending, color: '#f59e0b' },
    { label: 'In Lavorazione', value: metrics.inProgress, color: '#8b5cf6' },
    { label: 'Pronte', value: metrics.ready, color: '#22c55e' },
    { label: 'Completate', value: metrics.completed, color: '#00d4aa' },
    { label: 'Totale Ordini', value: metrics.totalOrders, color: '#6366f1' },
    { label: 'Utenti Attivi', value: metrics.users, color: '#22d3ee' }
  ].map(m => `
    <div class="metric-card">
      <div class="flex items-center justify-between mb-3">
        <div class="metric-label">${m.label}</div>
        <div class="w-2 h-2 rounded-full" style="background: ${m.color};"></div>
      </div>
      <div class="metric-value">${m.value}</div>
    </div>
  `).join('');

  loadRecentOrders();
  loadOrdersChart();
}

function loadRecentOrders() {
  const orders = getAllOrders().slice(0, 5);
  const tbody = document.getElementById('recent-orders-table');
  if (!tbody) return;

  if (orders.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="text-center text-[#55556a] py-6 text-sm">Nessun ordine</td></tr>';
    return;
  }

  tbody.innerHTML = orders.map(o => `
    <tr>
      <td><span class="font-mono text-xs text-[#00d4aa]">${o.order_code}</span></td>
      <td class="text-[#8b8b9e]">${o.user_name || o.user_id || '-'}</td>
      <td><span class="badge ${statusBadgeClass[o.status] || 'badge-pending'}">${statusLabels[o.status] || o.status}</span></td>
      <td><button class="text-[#00d4aa] text-xs hover:underline" onclick="viewOrderDetail(${o.id})">Dettagli</button></td>
    </tr>
  `).join('');
}

function loadOrdersChart() {
  const orders = getAllOrders();
  const last7 = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    last7.push(d.toISOString().slice(0, 10));
  }

  const perDay = last7.map(date => orders.filter(o => o.created_at && o.created_at.startsWith(date)).length);
  const ctx = document.getElementById('orders-chart');
  if (!ctx) return;

  if (ordersChart) ordersChart.destroy();

  ordersChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: last7.map(d => new Date(d).toLocaleDateString('it-IT', { weekday: 'short' })),
      datasets: [{
        label: 'Ordini',
        data: perDay,
        borderColor: '#00d4aa',
        backgroundColor: 'rgba(0, 212, 170, 0.1)',
        fill: true,
        tension: 0.4,
        borderWidth: 2,
        pointRadius: 3,
        pointBackgroundColor: '#00d4aa'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#55556a', font: { size: 11 } } },
        y: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#55556a', font: { size: 11 } }, beginAtZero: true }
      }
    }
  });
}

// ========================================
// ORDERS VIEW
// ========================================

function loadOrdersView() {
  renderOrdersTable(getAllOrders());

  document.getElementById('order-search').addEventListener('input', filterOrders);
  document.getElementById('order-status-filter').addEventListener('change', filterOrders);
}

function filterOrders() {
  const search = document.getElementById('order-search').value.toLowerCase();
  const statusFilter = document.getElementById('order-status-filter').value;
  let orders = getAllOrders();

  if (search) {
    orders = orders.filter(o =>
      (o.order_code || '').toLowerCase().includes(search) ||
      (o.user_name || '').toLowerCase().includes(search) ||
      (o.user_user_id || '').toLowerCase().includes(search)
    );
  }
  if (statusFilter) {
    orders = orders.filter(o => o.status === statusFilter);
  }

  renderOrdersTable(orders);
}

function renderOrdersTable(orders) {
  const tbody = document.getElementById('orders-table');
  if (!tbody) return;

  if (orders.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center text-[#55556a] py-8 text-sm">Nessun ordine trovato</td></tr>';
    return;
  }

  tbody.innerHTML = orders.map(o => `
    <tr>
      <td><span class="font-mono text-xs text-[#00d4aa]">${o.order_code}</span></td>
      <td class="text-[#8b8b9e]">${o.user_name || '-'}</td>
      <td class="text-[#8b8b9e]">${o.file_name || o.file_link || '-'}</td>
      <td>
        <div class="flex items-center gap-1.5">
          ${o.color_hex ? `<div class="w-3 h-3 rounded-full" style="background:${o.color_hex}; border: 1px solid rgba(255,255,255,0.1);"></div>` : ''}
          <span class="text-[#8b8b9e]">${o.color_name || '-'}</span>
        </div>
      </td>
      <td class="text-[#8b8b9e]">${o.priority}</td>
      <td><span class="badge ${statusBadgeClass[o.status] || 'badge-pending'}">${statusLabels[o.status] || o.status}</span></td>
      <td class="text-[#55556a]">${o.created_at ? new Date(o.created_at).toLocaleDateString('it-IT') : '-'}</td>
      <td><button class="text-[#00d4aa] text-xs hover:underline" onclick="viewOrderDetail(${o.id})">Dettagli</button></td>
    </tr>
  `).join('');
}

// ========================================
// ORDER DETAIL MODAL
// ========================================

function viewOrderDetail(orderId) {
  const orders = getAllOrders();
  const order = orders.find(o => o.id === orderId);
  if (!order) return;

  const tracking = getTrackingByOrderId(orderId);
  const modal = document.getElementById('order-modal');
  const content = document.getElementById('order-modal-content');

  const allStatuses = ['pending', 'confirmed', 'in_progress', 'quality_check', 'ready', 'completed', 'cancelled'];

  content.innerHTML = `
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <span class="font-mono text-lg font-bold text-gradient">${order.order_code}</span>
        <span class="badge ${statusBadgeClass[order.status] || 'badge-pending'}">${statusLabels[order.status] || order.status}</span>
      </div>
      <div class="grid grid-cols-2 gap-3 text-sm">
        <div><div class="text-[#55556a] text-xs mb-0.5">Utente</div><div class="text-[#8b8b9e]">${order.user_name || '-'}</div></div>
        <div><div class="text-[#55556a] text-xs mb-0.5">File</div><div class="text-[#8b8b9e]">${order.file_name || order.file_link || '-'}</div></div>
        <div><div class="text-[#55556a] text-xs mb-0.5">Colore</div><div class="flex items-center gap-1.5 text-[#8b8b9e]">${order.color_hex ? `<div class="w-3 h-3 rounded-full" style="background:${order.color_hex};border:1px solid rgba(255,255,255,0.1);"></div>` : ''}${order.color_name || '-'}</div></div>
        <div><div class="text-[#55556a] text-xs mb-0.5">Priorità</div><div class="text-[#8b8b9e]">${order.priority}</div></div>
        <div class="col-span-2"><div class="text-[#55556a] text-xs mb-0.5">Descrizione</div><div class="text-[#8b8b9e]">${order.description || '-'}</div></div>
      </div>
      <div class="border-t border-white/[0.06] pt-4">
        <div class="text-xs font-semibold text-white mb-2">Aggiorna Stato</div>
        <div class="flex gap-2 flex-wrap">
          ${allStatuses.filter(s => s !== order.status).map(s => `
            <button class="text-xs px-3 py-1.5 rounded-md border border-white/[0.06] text-[#8b8b9e] hover:text-white hover:border-[#00d4aa] transition-all"
              onclick="changeOrderStatus(${order.id}, '${s}')">
              ${statusLabels[s]}
            </button>
          `).join('')}
        </div>
      </div>
      <div class="border-t border-white/[0.06] pt-4">
        <div class="text-xs font-semibold text-white mb-2">Note Admin</div>
        <textarea id="admin-notes-${order.id}" class="textarea-base text-xs" rows="2" placeholder="Aggiungi note...">${order.admin_notes || ''}</textarea>
        <button class="admin-btn admin-btn-primary mt-2 text-xs" onclick="saveAdminNotes(${order.id})">Salva Note</button>
      </div>
      ${tracking.length > 0 ? `
        <div class="border-t border-white/[0.06] pt-4">
          <div class="text-xs font-semibold text-white mb-3">Cronologia</div>
          <div class="tracking-timeline">
            ${tracking.map((t, i) => `
              <div class="tracking-step">
                <div class="tracking-dot ${i === tracking.length - 1 ? 'active' : 'completed'}">
                  <div class="w-2 h-2 rounded-full ${i === tracking.length - 1 ? 'bg-[#00d4aa]' : 'bg-white'}"></div>
                </div>
                <div>
                  <div class="text-xs font-medium text-white">${statusLabels[t.status] || t.status}</div>
                  ${t.message ? `<div class="text-[10px] text-[#8b8b9e]">${t.message}</div>` : ''}
                  <div class="text-[10px] text-[#55556a]">${t.changed_at ? new Date(t.changed_at).toLocaleString('it-IT') : ''}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;

  modal.classList.add('active');
  lucide.createIcons();
}

function changeOrderStatus(orderId, newStatus) {
  const message = statusLabels[newStatus] || newStatus;
  updateOrderStatus(orderId, newStatus, `Stato aggiornato a: ${message}`, 'ADMIN');
  showToast(`Stato aggiornato a "${message}"`, 'success');
  document.getElementById('order-modal').classList.remove('active');
  loadDashboardView();
  loadOrdersView();
}

function saveAdminNotes(orderId) {
  const notes = document.getElementById(`admin-notes-${orderId}`).value;
  updateOrderNotes(orderId, notes);
  showToast('Note salvate', 'success');
}

// ========================================
// USERS VIEW
// ========================================

function loadUsersView() {
  const users = getAllUsers();
  const tbody = document.getElementById('users-table');
  if (!tbody) return;

  if (users.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-[#55556a] py-8 text-sm">Nessun utente</td></tr>';
    return;
  }

  tbody.innerHTML = users.map(u => {
    const initial = (u.name || u.user_id).charAt(0).toUpperCase();
    const color = u.avatar_color || '#00d4aa';
    const isAdmin = u.user_id === 'ADMIN';

    return `
      <tr>
        <td>
          <div class="flex items-center gap-2.5">
            <div class="avatar w-7 h-7 text-xs" style="background: ${color};">${initial}</div>
            <span class="text-white text-sm">${u.name || '-'}</span>
          </div>
        </td>
        <td><span class="font-mono text-xs text-[#8b8b9e]">${u.user_id}</span></td>
        <td class="text-[#8b8b9e]">${u.plan_name || '-'}</td>
        <td class="text-[#00d4aa] font-medium">${u.credits || 0}</td>
        <td><span class="badge ${u.status === 'active' ? 'badge-completed' : 'badge-cancelled'}">${u.status === 'active' ? 'Attivo' : 'Disattivato'}</span></td>
        <td class="text-[#55556a]">${u.created_at ? new Date(u.created_at).toLocaleDateString('it-IT') : '-'}</td>
        <td>
          ${!isAdmin ? `
            <div class="flex gap-1">
              <button class="btn-icon w-7 h-7" onclick="${u.status === 'active' ? `disableUser('${u.user_id}')` : `enableUser('${u.user_id}')`}; loadUsersView();" title="${u.status === 'active' ? 'Disattiva' : 'Attiva'}">
                <i data-lucide="${u.status === 'active' ? 'user-x' : 'user-check'}" class="w-3.5 h-3.5"></i>
              </button>
              <button class="btn-icon w-7 h-7" onclick="if(confirm('Eliminare questo utente?')){deleteUser('${u.user_id}'); loadUsersView();}" title="Elimina">
                <i data-lucide="trash-2" class="w-3.5 h-3.5 text-red-400"></i>
              </button>
            </div>
          ` : '<span class="text-[10px] text-[#55556a]">Admin</span>'}
        </td>
      </tr>
    `;
  }).join('');

  lucide.createIcons();
}

// ========================================
// COLORS VIEW
// ========================================

function loadColorsView() {
  const colors = getAllColors();
  const grid = document.getElementById('colors-grid');
  if (!grid) return;

  if (colors.length === 0) {
    grid.innerHTML = '<div class="empty-state col-span-full"><p class="text-sm text-[#55556a]">Nessun colore</p></div>';
    return;
  }

  grid.innerHTML = colors.map(c => `
    <div class="color-card ${!c.available ? 'opacity-40' : ''}">
      <div class="color-swatch" style="background: ${c.hex_code};"></div>
      <div class="flex-1 min-w-0">
        <div class="text-sm text-white">${c.name}</div>
        <div class="text-xs text-[#55556a] font-mono">${c.hex_code}</div>
      </div>
      <div class="flex gap-1">
        <button class="btn-icon w-7 h-7" onclick="toggleColorAvailability(${c.id}); loadColorsView();" title="${c.available ? 'Disattiva' : 'Attiva'}">
          <i data-lucide="${c.available ? 'eye' : 'eye-off'}" class="w-3.5 h-3.5"></i>
        </button>
        <button class="btn-icon w-7 h-7" onclick="if(confirm('Eliminare?')){deleteColor(${c.id}); loadColorsView();}" title="Elimina">
          <i data-lucide="trash-2" class="w-3.5 h-3.5 text-red-400"></i>
        </button>
      </div>
    </div>
  `).join('');

  lucide.createIcons();
}

// ========================================
// PLANS VIEW
// ========================================

function loadPlansView() {
  const plans = getAllPlans();
  const grid = document.getElementById('plans-grid');
  if (!grid) return;

  grid.innerHTML = plans.map(p => `
    <div class="plan-card ${p.priority_level === 3 ? 'featured' : ''}">
      <h3 class="text-base font-semibold text-white mb-2">${p.name}</h3>
      <div class="text-2xl font-bold text-gradient mb-3">${p.credits} <span class="text-sm font-normal text-[#55556a]">crediti</span></div>
      <div class="space-y-2 text-xs text-[#8b8b9e]">
        <div class="flex justify-between"><span>Richieste/mese</span><span class="text-white">${p.monthly_requests === -1 ? 'Illimitato' : p.monthly_requests}</span></div>
        <div class="flex justify-between"><span>Livello priorità</span><span class="text-white">${p.priority_level}</span></div>
        <div class="flex justify-between"><span>Supporto</span><span class="text-white capitalize">${p.support_level}</span></div>
      </div>
    </div>
  `).join('');
}

// ========================================
// MODALS
// ========================================

function initModals() {
  const setupModal = (btnId, modalId, closeBtnId) => {
    const btn = document.getElementById(btnId);
    const modal = document.getElementById(modalId);
    const close = document.getElementById(closeBtnId);
    if (btn) btn.addEventListener('click', () => modal.classList.add('active'));
    if (close) close.addEventListener('click', () => modal.classList.remove('active'));
    if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('active'); });
  };

  setupModal('add-user-btn', 'user-modal', 'close-user-modal');
  setupModal('add-color-btn', 'color-modal', 'close-color-modal');

  const closeOrderModal = document.getElementById('close-order-modal');
  const orderModal = document.getElementById('order-modal');
  if (closeOrderModal) closeOrderModal.addEventListener('click', () => orderModal.classList.remove('active'));
  if (orderModal) orderModal.addEventListener('click', (e) => { if (e.target === orderModal) orderModal.classList.remove('active'); });

  // Populate plan select in user modal
  const planSelect = document.getElementById('new-user-plan');
  if (planSelect) {
    const plans = getAllPlans();
    planSelect.innerHTML = plans.map(p => `<option value="${p.id}">${p.name} (${p.credits} crediti)</option>`).join('');
  }
}

// ========================================
// FORMS
// ========================================

function initForms() {
  const userForm = document.getElementById('add-user-form');
  if (userForm) {
    userForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('new-user-name').value.trim();
      const userId = document.getElementById('new-user-id').value.trim();
      const password = document.getElementById('new-user-password').value;
      const planId = parseInt(document.getElementById('new-user-plan').value);

      if (createUser(name, userId, password, planId, 'ADMIN')) {
        showToast(`Utente "${userId}" creato`, 'success');
        userForm.reset();
        document.getElementById('user-modal').classList.remove('active');
        loadUsersView();
      } else {
        showToast('Errore creazione utente (ID duplicato?)', 'error');
      }
    });
  }

  const colorForm = document.getElementById('add-color-form');
  if (colorForm) {
    colorForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('new-color-name').value.trim();
      const hex = document.getElementById('new-color-hex').value;

      if (addColor(name, hex)) {
        showToast(`Colore "${name}" aggiunto`, 'success');
        colorForm.reset();
        document.getElementById('color-modal').classList.remove('active');
        loadColorsView();
      } else {
        showToast('Errore aggiunta colore', 'error');
      }
    });
  }
}

// ========================================
// DB OPERATIONS
// ========================================

function initDbOperations() {
  const exportDbBtn = document.getElementById('export-db-btn');
  if (exportDbBtn) {
    exportDbBtn.addEventListener('click', () => {
      exportDatabaseToFile();
      showToast('Database esportato', 'success');
    });
  }

  const exportJsonBtn = document.getElementById('export-json-btn');
  if (exportJsonBtn) {
    exportJsonBtn.addEventListener('click', () => {
      const json = exportToJson();
      if (json) {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `pedrostamp3d_export_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('JSON esportato', 'success');
      }
    });
  }

  const importInput = document.getElementById('import-db-input');
  if (importInput) {
    importInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      importDatabaseFromFile(file);
      showToast('Database importato. Ricaricamento...', 'success');
      setTimeout(() => window.location.reload(), 1500);
    });
  }

  const resetBtn = document.getElementById('reset-db-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (!confirm('Eliminare TUTTI i dati? Questa azione non può essere annullata.')) return;
      if (!confirm('Sei sicuro? Il database verrà completamente resettato.')) return;
      clearIndexedDb();
      showToast('Database resettato. Ricaricamento...', 'info');
      setTimeout(() => window.location.reload(), 1500);
    });
  }
}

function clearIndexedDb() {
  const request = indexedDB.deleteDatabase('PedroStamp3D');
  request.onsuccess = () => console.log('IndexedDB cleared');
}

// ========================================
// TOAST
// ========================================

function showToast(message, type) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'fixed bottom-4 right-4 z-[200] space-y-2';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type || 'info'}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 300);
  }, 4000);
}
