// ========================================
// PAGE-DASHBOARD.JS - User Dashboard v2.0
// ========================================

const statusLabels = {
  pending: 'In Attesa',
  confirmed: 'Confermata',
  in_progress: 'In Lavorazione',
  quality_check: 'Controllo Qualità',
  ready: 'Pronta',
  completed: 'Completata',
  cancelled: 'Cancellata'
};

const statusBadgeClass = {
  pending: 'badge-pending',
  confirmed: 'badge-confirmed',
  in_progress: 'badge-in-progress',
  quality_check: 'badge-quality_check',
  ready: 'badge-ready',
  completed: 'badge-completed',
  cancelled: 'badge-cancelled'
};

document.addEventListener('DOMContentLoaded', async () => {
  await initDb();
  lucide.createIcons();

  const session = getSession();
  if (!session || !isSessionValid()) {
    window.location.href = 'login.html';
    return;
  }

  const user = getUserByUserId(session.userId);
  if (!user) {
    clearSession();
    window.location.href = 'login.html';
    return;
  }

  loadUserInfo(user);
  loadColors();
  loadUserOrders(session.userId);
  initOrderForm(session.userId);
  initLogout();
});

// ========================================
// USER INFO
// ========================================

function loadUserInfo(user) {
  const plan = getPlanById(user.plan_id);
  const initial = (user.name || user.user_id).charAt(0).toUpperCase();
  const avatarColor = user.avatar_color || '#00d4aa';

  document.getElementById('user-greeting').textContent = user.name || user.user_id;
  document.getElementById('user-name-header').textContent = user.name || user.user_id;

  const avatarEl = document.getElementById('user-avatar');
  avatarEl.textContent = initial;
  avatarEl.style.background = avatarColor;

  document.getElementById('stat-plan').textContent = plan ? plan.name : '-';
  document.getElementById('stat-credits').textContent = user.credits || 0;
  document.getElementById('stat-monthly').textContent = plan ? (plan.monthly_requests === -1 ? 'Illimitato' : plan.monthly_requests) : '0';

  const orders = getOrdersByUserId(user.user_id);
  document.getElementById('stat-total').textContent = orders.length;
}

// ========================================
// COLORS
// ========================================

function loadColors() {
  const colors = getAvailableColors();
  const select = document.getElementById('color-select');
  if (!select) return;

  colors.forEach(color => {
    const option = document.createElement('option');
    option.value = color.id;
    option.textContent = color.name;
    option.style.color = color.hex_code;
    select.appendChild(option);
  });
}

// ========================================
// ORDERS
// ========================================

function loadUserOrders(userId) {
  const orders = getOrdersByUserId(userId);
  const listEl = document.getElementById('orders-list');
  const countEl = document.getElementById('orders-count');

  countEl.textContent = `${orders.length} ordini`;

  if (orders.length === 0) {
    listEl.innerHTML = `
      <div class="empty-state">
        <i data-lucide="inbox" class="w-10 h-10 text-[#3a3a4f] mx-auto mb-3"></i>
        <p class="text-sm text-[#55556a]">Nessun ordine ancora. Invia la tua prima richiesta!</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  listEl.innerHTML = orders.map(order => {
    const badgeClass = statusBadgeClass[order.status] || 'badge-pending';
    const statusLabel = statusLabels[order.status] || order.status;
    const colorDot = order.color_hex
      ? `<div class="w-3 h-3 rounded-full" style="background:${order.color_hex}; border: 1px solid rgba(255,255,255,0.1);"></div>`
      : '';
    const date = order.created_at
      ? new Date(order.created_at).toLocaleDateString('it-IT', { day: '2-digit', month: 'short' })
      : '';

    return `
      <div class="card p-4 hover:border-[rgba(0,212,170,0.2)] transition-all">
        <div class="flex items-start justify-between gap-3">
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2 mb-1.5">
              <span class="font-mono text-xs text-[#00d4aa]">${order.order_code}</span>
              <span class="badge ${badgeClass}">${statusLabel}</span>
            </div>
            <div class="text-sm text-white mb-1">${order.file_name || order.file_link || 'Senza nome'}</div>
            ${order.description ? `<div class="text-xs text-[#55556a] line-clamp-1">${order.description}</div>` : ''}
          </div>
          <div class="flex items-center gap-3 text-xs text-[#55556a] flex-shrink-0">
            <div class="flex items-center gap-1.5">
              ${colorDot}
              <span>${order.color_name || '-'}</span>
            </div>
            <span>${date}</span>
          </div>
        </div>
        ${order.order_code ? `
          <div class="mt-3 pt-3 border-t border-white/[0.04] flex items-center justify-between">
            <a href="tracking.html?code=${order.order_code}" class="text-xs text-[#00d4aa] hover:text-[#00eabb] transition-colors flex items-center gap-1">
              <i data-lucide="eye" class="w-3 h-3"></i>
              Visualizza Tracking
            </a>
            <span class="text-xs text-[#3a3a4f]">Priorità: ${order.priority}</span>
          </div>
        ` : ''}
      </div>
    `;
  }).join('');

  lucide.createIcons();
}

// ========================================
// ORDER FORM
// ========================================

function initOrderForm(userId) {
  const form = document.getElementById('order-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const fileName = document.getElementById('file-name').value.trim();
    const fileLink = document.getElementById('file-link').value.trim();
    const colorId = document.getElementById('color-select').value;
    const quantity = document.getElementById('quantity').value;
    const description = document.getElementById('description').value.trim();

    if (!fileName && !fileLink) {
      showToast('Inserisci il nome del file o un link', 'error');
      return;
    }

    if (!colorId) {
      showToast('Seleziona un colore', 'error');
      return;
    }

    const orderCode = createOrder(userId, fileName, fileLink, description, parseInt(colorId), parseInt(quantity));

    if (orderCode) {
      showToast(`Ordine ${orderCode} creato con successo!`, 'success');
      form.reset();
      loadUserOrders(userId);
      const user = getUserByUserId(userId);
      if (user) loadUserInfo(user);
    } else {
      showToast('Errore nella creazione dell\'ordine', 'error');
    }
  });
}

// ========================================
// LOGOUT
// ========================================

function initLogout() {
  const btn = document.getElementById('logout-btn');
  if (btn) {
    btn.addEventListener('click', () => { logout(); });
  }
}

// ========================================
// TOAST
// ========================================

function showToast(message, type) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'fixed bottom-4 right-4 z-50 space-y-2';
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
