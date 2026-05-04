// ========================================
// MAIN.JS - Landing Page Controller v2.0
// ========================================

document.addEventListener('DOMContentLoaded', async () => {
  await initDb();
  lucide.createIcons();
  initScrollReveal();
  initCounters();
  initMobileMenu();
  updateHeaderAuth();
});

// ========================================
// SCROLL REVEAL
// ========================================

function initScrollReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.reveal, .reveal-scale').forEach(el => observer.observe(el));
}

// ========================================
// COUNTER ANIMATION
// ========================================

function initCounters() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  document.querySelectorAll('.counter-value[data-target]').forEach(el => observer.observe(el));
}

function animateCounter(el) {
  const target = parseInt(el.getAttribute('data-target'));
  const duration = 1500;
  const start = performance.now();

  function tick(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(eased * target);
    if (progress < 1) requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

// ========================================
// MOBILE MENU
// ========================================

function initMobileMenu() {
  const btn = document.getElementById('mobile-menu-btn');
  const menu = document.getElementById('mobile-menu');
  if (!btn || !menu) return;

  btn.addEventListener('click', () => {
    menu.classList.toggle('hidden');
  });

  menu.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => menu.classList.add('hidden'));
  });
}

// ========================================
// HEADER AUTH STATE
// ========================================

function updateHeaderAuth() {
  const navOut = document.getElementById('nav-logged-out');
  const navUser = document.getElementById('nav-logged-user');
  const navAdmin = document.getElementById('nav-logged-admin');

  if (!navOut) return;

  if (isSessionValid()) {
    const session = getSession();
    navOut.style.display = 'none';

    if (session.role === 'admin') {
      if (navAdmin) navAdmin.style.display = '';
    } else {
      if (navUser) navUser.style.display = '';
    }

    const logoutBtnHeader = document.getElementById('logout-btn-header');
    if (logoutBtnHeader) logoutBtnHeader.addEventListener('click', () => logout());

    const logoutBtnAdmin = document.getElementById('logout-btn-admin');
    if (logoutBtnAdmin) logoutBtnAdmin.addEventListener('click', () => logout());
  }
}

// ========================================
// FAQ TOGGLE
// ========================================

function toggleFaq(trigger) {
  const item = trigger.closest('[data-faq]');
  const answer = item.querySelector('.faq-answer');
  const icon = trigger.querySelector('i');

  const isOpen = !answer.classList.contains('hidden');

  document.querySelectorAll('[data-faq] .faq-answer').forEach(a => a.classList.add('hidden'));
  document.querySelectorAll('[data-faq] i[data-lucide="chevron-down"]').forEach(i => i.style.transform = '');

  if (!isOpen) {
    answer.classList.remove('hidden');
    if (icon) icon.style.transform = 'rotate(180deg)';
  }
}
