// ========================================
// MAIN.JS - Script Principale Landing Page
// ========================================

// Aspetto che il DOM sia completamente caricato
document.addEventListener('DOMContentLoaded', () => {
  // Inizializzo le icone Lucide
  lucide.createIcons();
  
  // Aggiorno l'header in base allo stato di login
  updateHeaderAuth();
  
  // Inizializzo l'animazione quadrati hero
  initHeroSquares();
  
  // Inizializzo le particelle luminose
  initParticles();
  
  // Inizializzo le animazioni on-scroll
  initScrollAnimations();
  
  // Inizializzo i contatori numerici
  initCounters();
  
  // Inizializzo l'accordion FAQ
  initFAQ();
  
  // Inizializzo l'animazione hero on-load
  initHeroAnimations();
});

// ========================================
// ANIMAZIONI ON-SCROLL (Intersection Observer)
// ========================================

function initScrollAnimations() {
  // Creo l'Intersection Observer
  const observer = new IntersectionObserver((entries) => {
    // Per ogni entry osservata
    entries.forEach((entry) => {
      // Se l'elemento è visibile (threshold 0.2)
      if (entry.isIntersecting) {
        // Aggiungo la classe visible
        entry.target.classList.add('visible');
        // Smetto di osservare l'elemento (animazione solo una volta)
        observer.unobserve(entry.target);
      }
    });
  }, {
    // Threshold: 20% dell'elemento deve essere visibile
    threshold: 0.2,
    // Root margin per triggerare un po' prima
    rootMargin: '0px 0px -50px 0px'
  });
  
  // Seleziono tutti gli elementi con classe animate-on-scroll
  const scrollElements = document.querySelectorAll('.animate-on-scroll');
  // Per ogni elemento, lo osservo
  scrollElements.forEach((el) => observer.observe(el));
  
  // Seleziono tutti gli elementi con classe animate-scale-on-scroll
  const scaleElements = document.querySelectorAll('.animate-scale-on-scroll');
  // Per ogni elemento, lo osservo
  scaleElements.forEach((el) => observer.observe(el));
}

// ========================================
// ANIMAZIONI ON-LOAD (Hero)
// ========================================

function initHeroAnimations() {
  // Seleziono gli elementi hero
  const heroTitle = document.querySelector('h1');
  const heroSubtitle = document.querySelector('h2');
  const heroParagraph = document.querySelector('p');
  const heroCTA = document.querySelector('a[href="login.html"]');
  const heroCTASecondary = document.querySelector('a[href="#piani"]');
  const hero3D = document.querySelector('.aspect-\\[4\\/3\\]');
  
  // Aggiungo le classi di animazione con delay
  if (heroTitle) heroTitle.classList.add('animate-fade-in-up');
  if (heroSubtitle) heroSubtitle.classList.add('animate-fade-in-up-delay-1');
  if (heroParagraph) heroParagraph.classList.add('animate-fade-in-up-delay-2');
  if (heroCTA) heroCTA.classList.add('animate-fade-in-scale-delay-3');
  if (heroCTASecondary) heroCTASecondary.classList.add('animate-fade-in-scale-delay-35');
  if (hero3D) hero3D.classList.add('animate-fade-in-up-hero-3d');
  
  // Aggiungo animazione gradient mesh
  const gradientMesh = document.querySelector('.bg-gradient-radial');
  if (gradientMesh) {
    gradientMesh.classList.add('animate-gradient-pulse');
  }
  
  // Aggiungo animazione float al hero 3D
  if (hero3D) {
    hero3D.classList.add('animate-float');
  }
}

// ========================================
// CONTATORI NUMERICI (Statistiche)
// ========================================

function initCounters() {
  // Seleziono tutti gli elementi con classe counter
  const counters = document.querySelectorAll('.counter');
  
  // Per ogni counter
  counters.forEach((counter) => {
    // Leggo il valore target dall'attributo data-target
    const target = parseInt(counter.getAttribute('data-target'), 10);
    // Se non c'è target, salto
    if (!target) return;
    
    // Creo un nuovo Intersection Observer per il counter
    const counterObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        // Se l'elemento è visibile
        if (entry.isIntersecting) {
          // Avvio l'animazione del counter
          animateCounter(counter, target);
          // Smetto di osservare
          counterObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    
    // Osservo il counter
    counterObserver.observe(counter);
  });
}

// Funzione per animare un counter
function animateCounter(element, target) {
  // Durata animazione: 2 secondi
  const duration = 2000;
  // Timestamp iniziale
  const start = performance.now();
  // Valore iniziale
  const startValue = 0;
  
  // Funzione di update frame
  function update(currentTime) {
    // Tempo trascorso
    const elapsed = currentTime - start;
    // Progresso (0 a 1)
    const progress = Math.min(elapsed / duration, 1);
    // Easing: ease-out
    const easeOut = 1 - Math.pow(1 - progress, 3);
    // Valore corrente
    const currentValue = Math.floor(startValue + (target - startValue) * easeOut);
    
    // Aggiorno il testo
    element.textContent = currentValue;
    
    // Se non ho finito, continuo
    if (progress < 1) {
      requestAnimationFrame(update);
    } else {
      // Imposto il valore finale
      element.textContent = target;
    }
  }
  
  // Avvio l'animazione
  requestAnimationFrame(update);
}

// ========================================
// ACCORDION FAQ
// ========================================

function initFAQ() {
  // Seleziono tutti i toggle FAQ
  const faqToggles = document.querySelectorAll('.faq-toggle');
  
  // Per ogni toggle
  faqToggles.forEach((toggle) => {
    // Aggiungo event listener click
    toggle.addEventListener('click', () => {
      // Trovo il contenuto FAQ (fratello successivo)
      const content = toggle.nextElementSibling;
      // Trovo l'icona
      const icon = toggle.querySelector('i');
      
      // Toggle classe open sul contenuto
      content.classList.toggle('open');
      // Toggle classe open sull'icona
      icon.classList.toggle('open');
      
      // Se aperto, cambio icona da plus a minus
      if (content.classList.contains('open')) {
        icon.setAttribute('data-lucide', 'minus');
      } else {
        icon.setAttribute('data-lucide', 'plus');
      }
      
      // Ricreo le icone Lucide
      lucide.createIcons();
    });
  });
}

// ========================================
// SMOOTH SCROLL PER ANCHOR LINKS
// ========================================

// Seleziono tutti i link che iniziano con #
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  // Aggiungo event listener click
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    
    // Leggo l'href
    const targetId = this.getAttribute('href');
    // Se è solo #, salto
    if (targetId === '#') return;
    
    // Trovo l'elemento target
    const targetElement = document.querySelector(targetId);
    // Se non esiste, salto
    if (!targetElement) return;
    
    // Calcolo la posizione target (meno l'altezza header)
    const headerOffset = 80;
    const elementPosition = targetElement.getBoundingClientRect().top;
    const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
    
    // Scroll smooth
    window.scrollTo({
      top: offsetPosition,
      behavior: 'smooth'
    });
  });
});

// ========================================
// HERO SQUARES ANIMATION
// ========================================

function initHeroSquares() {
  // Seleziono il container della griglia
  const gridContainer = document.getElementById('hero-squares-grid');
  if (!gridContainer) return;
  
  // Calcolo il numero di quadrati necessari
  const squareSize = window.innerWidth < 768 ? 40 : 55; // 35px + 5px gap o 50px + 5px gap
  const cols = Math.ceil(window.innerWidth / squareSize);
  const rows = Math.ceil(window.innerHeight / squareSize);
  const totalSquares = cols * rows;
  
  // Aumento il limite di quadrati per coprire tutto lo schermo
  const maxSquares = 1000;
  const actualSquares = Math.min(totalSquares, maxSquares);
  
  // Creo i quadrati
  const squares = [];
  for (let i = 0; i < actualSquares; i++) {
    const square = document.createElement('div');
    square.className = 'hero-square';
    gridContainer.appendChild(square);
    squares.push(square);
  }
  
  // Colori disponibili
  const colors = ['#00d4aa', '#00a8ff', '#8b5cf6', '#f59e0b'];
  
  // Funzione per colorare un quadrato casuale
  function colorRandomSquare() {
    // Scegli un quadrato casuale
    const randomIndex = Math.floor(Math.random() * squares.length);
    const square = squares[randomIndex];
    
    // Scegli un colore casuale
    const randomColor = colors[Math.floor(Math.random() * colors.length)];
    
    // Applico il colore
    square.style.backgroundColor = randomColor;
    
    // Dopo un po', torno al colore originale
    setTimeout(() => {
      square.style.backgroundColor = '#151515';
    }, 2000);
  }
  
  // Avvio l'animazione continua
  function animateSquares() {
    // Coloro alcuni quadrati contemporaneamente
    const numToColor = Math.min(5, squares.length);
    for (let i = 0; i < numToColor; i++) {
      setTimeout(() => {
        colorRandomSquare();
      }, i * 100);
    }
    
    // Loop
    setTimeout(animateSquares, 500);
  }
  
  // Avvio l'animazione
  animateSquares();
}

// ========================================
// PARTICLES ANIMATION
// ========================================

function initParticles() {
  // Creo il container delle particelle
  const particleContainer = document.createElement('div');
  particleContainer.className = 'particle-container';
  document.body.appendChild(particleContainer);
  
  // Numero di particelle
  const numParticles = 30;
  
  // Creo le particelle
  for (let i = 0; i < numParticles; i++) {
    const particle = document.createElement('div');
    particle.className = 'particle';
    
    // Posizione casuale orizzontale
    particle.style.left = Math.random() * 100 + '%';
    
    // Dimensione casuale
    const size = Math.random() * 4 + 2;
    particle.style.width = size + 'px';
    particle.style.height = size + 'px';
    
    // Colore casuale tra i colori del brand
    const colors = ['#00d4aa', '#00a8ff', '#8b5cf6', '#f59e0b'];
    particle.style.background = colors[Math.floor(Math.random() * colors.length)];
    
    // Delay casuale per l'animazione
    particle.style.animationDelay = Math.random() * 15 + 's';
    
    // Durata casuale
    particle.style.animationDuration = (Math.random() * 10 + 10) + 's';
    
    particleContainer.appendChild(particle);
  }
}

// ========================================
// HEADER DINAMICO IN BASE A LOGIN
// ========================================

function updateHeaderAuth() {
  // Seleziono i tre stati di navigazione
  const navLoggedOut = document.getElementById('nav-logged-out');
  const navLoggedUser = document.getElementById('nav-logged-user');
  const navLoggedAdmin = document.getElementById('nav-logged-admin');
  
  // Nascondo tutti
  if (navLoggedOut) navLoggedOut.classList.add('hidden');
  if (navLoggedUser) navLoggedUser.classList.add('hidden');
  if (navLoggedAdmin) navLoggedAdmin.classList.add('hidden');
  
  // Verifico se c'è una sessione attiva
  const session = getSession();
  
  if (!session) {
    // Non loggato: mostro nav non loggato
    if (navLoggedOut) navLoggedOut.classList.remove('hidden');
  } else if (session.role === 'admin') {
    // Admin: mostro nav admin
    if (navLoggedAdmin) navLoggedAdmin.classList.remove('hidden');
    // Aggiungo event listener logout
    const logoutBtn = document.getElementById('logout-btn-admin');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', logout);
    }
  } else {
    // Utente normale: mostro nav utente
    if (navLoggedUser) navLoggedUser.classList.remove('hidden');
    // Aggiungo event listener logout
    const logoutBtn = document.getElementById('logout-btn-header');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', logout);
    }
  }
}
