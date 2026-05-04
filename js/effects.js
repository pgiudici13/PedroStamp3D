// ========================================
// EFFECTS.JS - Particles e Animazioni Avanzate
// ========================================

// Sistema di particelle interattivo
class ParticleSystem {
  constructor() {
    this.particles = [];
    this.maxParticles = 50;
    this.mouseX = 0;
    this.mouseY = 0;
    this.isActive = false;
    this.container = null;
    this.canvas = null;
    this.ctx = null;
    this.animationId = null;
  }

  init() {
    // Crea canvas per particelle
    this.canvas = document.createElement('canvas');
    this.canvas.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 1;
      opacity: 0.6;
    `;
    document.body.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    
    // Resize canvas
    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());
    
    // Mouse tracking
    document.addEventListener('mousemove', (e) => {
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
      
      // Genera particelle al movimento del mouse
      if (Math.random() > 0.8 && this.particles.length < this.maxParticles) {
        this.createParticle(e.clientX, e.clientY);
      }
    });
    
    // Start animation
    this.animate();
  }

  resizeCanvas() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  createParticle(x, y) {
    const particle = {
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 2,
      vy: (Math.random() - 0.5) * 2,
      size: Math.random() * 3 + 1,
      life: 1,
      decay: Math.random() * 0.02 + 0.005,
      color: this.getRandomColor()
    };
    
    this.particles.push(particle);
  }

  getRandomColor() {
    const colors = [
      'rgba(0, 212, 170, ',  // #00d4aa
      'rgba(0, 168, 255, ',  // #00a8ff
      'rgba(139, 92, 246, ', // #8b5cf6
      'rgba(245, 158, 11, '  // #f59e0b
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  updateParticles() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      
      // Update position
      p.x += p.vx;
      p.y += p.vy;
      
      // Apply gravity
      p.vy += 0.05;
      
      // Update life
      p.life -= p.decay;
      
      // Remove dead particles
      if (p.life <= 0 || p.y > this.canvas.height) {
        this.particles.splice(i, 1);
      }
    }
  }

  drawParticles() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    this.particles.forEach(p => {
      this.ctx.globalAlpha = p.life;
      this.ctx.fillStyle = p.color + p.life + ')';
      this.ctx.shadowBlur = 10;
      this.ctx.shadowColor = p.color + '0.5)';
      
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
    });
    
    this.ctx.globalAlpha = 1;
    this.ctx.shadowBlur = 0;
  }

  animate() {
    this.updateParticles();
    this.drawParticles();
    this.animationId = requestAnimationFrame(() => this.animate());
  }

  destroy() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
    this.particles = [];
  }
}

// Sistema di parallax scrolling
class ParallaxSystem {
  constructor() {
    this.layers = [];
    this.isActive = false;
  }

  init() {
    // Crea layers per parallax
    this.createLayers();
    this.setupScrollListener();
    this.isActive = true;
  }

  createLayers() {
    // Layer 1: Glow orbs lenti
    const layer1 = document.createElement('div');
    layer1.className = 'parallax-layer';
    layer1.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 120%;
      height: 120%;
      pointer-events: none;
      z-index: 0;
      background: radial-gradient(circle at 20% 30%, rgba(0, 212, 170, 0.1) 0%, transparent 50%),
                  radial-gradient(circle at 80% 70%, rgba(0, 168, 255, 0.08) 0%, transparent 50%),
                  radial-gradient(circle at 50% 50%, rgba(139, 92, 246, 0.05) 0%, transparent 60%);
    `;
    document.body.insertBefore(layer1, document.body.firstChild);
    this.layers.push({ element: layer1, speed: 0.2 });

    // Layer 2: Particelle fluttuanti
    const layer2 = document.createElement('div');
    layer2.className = 'parallax-layer floating-orbs';
    layer2.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 2;
    `;
    
    // Aggiungi orb fluttuanti
    for (let i = 0; i < 5; i++) {
      const orb = document.createElement('div');
      orb.style.cssText = `
        position: absolute;
        width: ${Math.random() * 100 + 50}px;
        height: ${Math.random() * 100 + 50}px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(0, 212, 170, 0.1), transparent);
        filter: blur(20px);
        left: ${Math.random() * 100}%;
        top: ${Math.random() * 100}%;
        animation: floatOrb ${15 + Math.random() * 10}s infinite ease-in-out;
        animation-delay: ${Math.random() * 5}s;
      `;
      layer2.appendChild(orb);
    }
    
    document.body.insertBefore(layer2, document.body.firstChild);
    this.layers.push({ element: layer2, speed: 0.5 });
  }

  setupScrollListener() {
    let ticking = false;
    
    const updateParallax = () => {
      const scrolled = window.pageYOffset;
      
      this.layers.forEach(layer => {
        const yPos = -(scrolled * layer.speed);
        layer.element.style.transform = `translateY(${yPos}px)`;
      });
      
      ticking = false;
    };
    
    const requestTick = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateParallax);
        ticking = true;
      }
    };
    
    window.addEventListener('scroll', requestTick);
  }

  destroy() {
    this.layers.forEach(layer => {
      if (layer.element && layer.element.parentNode) {
        layer.element.parentNode.removeChild(layer.element);
      }
    });
    this.layers = [];
    this.isActive = false;
  }
}

// Sistema di gradient morphing
class GradientMorphing {
  constructor() {
    this.elements = [];
    this.isActive = false;
  }

  init() {
    // Trova tutti gli elementi con gradienti animati
    this.elements = document.querySelectorAll('.bg-gradient-animated, .text-gradient, .card');
    this.setupMorphing();
    this.isActive = true;
  }

  setupMorphing() {
    // Aggiungi CSS per morphing
    const style = document.createElement('style');
    style.textContent = `
      @keyframes gradientMorph {
        0%, 100% { background-position: 0% 50%; }
        25% { background-position: 100% 50%; }
        50% { background-position: 100% 100%; }
        75% { background-position: 0% 100%; }
      }
      
      @keyframes floatOrb {
        0%, 100% { transform: translate(0, 0) scale(1); }
        25% { transform: translate(30px, -20px) scale(1.1); }
        50% { transform: translate(-20px, 30px) scale(0.9); }
        75% { transform: translate(-30px, -10px) scale(1.05); }
      }
      
      .gradient-morph {
        background-size: 400% 400%;
        animation: gradientMorph 15s ease infinite;
      }
    `;
    document.head.appendChild(style);

    // Applica morphing agli elementi
    this.elements.forEach(element => {
      if (element.classList.contains('bg-gradient-animated')) {
        element.classList.add('gradient-morph');
      }
    });
  }

  destroy() {
    this.elements = [];
    this.isActive = false;
  }
}

// Cursor glow effect
class CursorGlow {
  constructor() {
    this.glow = null;
    this.isActive = false;
  }

  init() {
    // Crea elemento glow
    this.glow = document.createElement('div');
    this.glow.style.cssText = `
      position: fixed;
      width: 400px;
      height: 400px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(0, 212, 170, 0.1), transparent);
      filter: blur(40px);
      pointer-events: none;
      z-index: 9999;
      transform: translate(-50%, -50%);
      opacity: 0;
      transition: opacity 0.3s ease;
    `;
    document.body.appendChild(this.glow);
    
    // Mouse tracking
    document.addEventListener('mousemove', (e) => {
      this.glow.style.left = e.clientX + 'px';
      this.glow.style.top = e.clientY + 'px';
    });
    
    // Show/hide su hover elementi interattivi
    document.addEventListener('mouseover', (e) => {
      if (e.target.matches('button, a, .card, input, select, textarea')) {
        this.glow.style.opacity = '1';
      }
    });
    
    document.addEventListener('mouseout', (e) => {
      if (e.target.matches('button, a, .card, input, select, textarea')) {
        this.glow.style.opacity = '0';
      }
    });
    
    this.isActive = true;
  }

  destroy() {
    if (this.glow && this.glow.parentNode) {
      this.glow.parentNode.removeChild(this.glow);
    }
    this.isActive = false;
  }
}

// Sistema di effetti principale
class EffectsManager {
  constructor() {
    this.particleSystem = new ParticleSystem();
    this.parallaxSystem = new ParallaxSystem();
    this.gradientMorphing = new GradientMorphing();
    this.cursorGlow = new CursorGlow();
    this.isEnabled = false;
    this.performanceMode = false;
  }

  init(options = {}) {
    this.performanceMode = options.performanceMode || false;
    
    // Disabilita effetti su mobile o in performance mode
    if (this.isMobile() || this.performanceMode) {
      console.log('Effects disabled for mobile or performance mode');
      return;
    }
    
    // Inizializza sistemi
    setTimeout(() => {
      this.particleSystem.init();
      this.parallaxSystem.init();
      this.gradientMorphing.init();
      this.cursorGlow.init();
      this.isEnabled = true;
      
      console.log('Premium effects initialized');
    }, 1000); // Delay per assicurarsi che il DOM sia caricato
  }

  isMobile() {
    return window.innerWidth <= 768 || /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  }

  destroy() {
    this.particleSystem.destroy();
    this.parallaxSystem.destroy();
    this.gradientMorphing.destroy();
    this.cursorGlow.destroy();
    this.isEnabled = false;
  }

  toggle() {
    if (this.isEnabled) {
      this.destroy();
    } else {
      this.init();
    }
  }
}

// Inizializzazione globale
window.effectsManager = new EffectsManager();

// Auto-inizializzazione al DOM ready
document.addEventListener('DOMContentLoaded', () => {
  // Controlla se ci sono preferenze salvate
  const performanceMode = localStorage.getItem('performanceMode') === 'true';
  window.effectsManager.init({ performanceMode });
});

// Esporta per uso in altri script
window.ParticleSystem = ParticleSystem;
window.ParallaxSystem = ParallaxSystem;
window.GradientMorphing = GradientMorphing;
window.CursorGlow = CursorGlow;
