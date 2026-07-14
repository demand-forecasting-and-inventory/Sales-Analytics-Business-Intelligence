/**
 * Main App controller — initializes everything and handles routing
 */
const App = {
  pages: {
    overview: OverviewPage,
    trends: TrendsPage,
    breakdown: BreakdownPage,
    products: ProductsPage,
    explorer: ExplorerPage,
    aiModel: AIModelPage,
    forecast: ForecastPage,
    aiAssistant: AIAssistantPage
  },

  init() {
    // Connect WebSocket
    WS.connect();

    // Initialize components
    Sidebar.init();

    // Initialize particle background
    this.initParticles();

    // Load initial page
    this.renderPage('overview');

    // Fetch and display Proactive Daily Briefing
    this.initProactiveBriefing();
  },

  async initProactiveBriefing() {
    try {
      const res = await fetch('/api/llm/briefing');
      const data = await res.json();
      if (data && data.briefing) {
        this.showToast(data.briefing);
      }
    } catch (err) {
      console.error('Failed to load proactive briefing', err);
    }
  },

  showToast(message) {
    const toastContainer = document.getElementById('toast-container');
    if (!toastContainer) return;
    
    const toast = document.createElement('div');
    toast.className = 'glass-card p-4 rounded-xl shadow-2xl flex items-start gap-3 border-l-4 border-accent-blue transform transition-all duration-500 translate-y-12 opacity-0';
    toast.innerHTML = `
      <div class="text-2xl mt-1">💡</div>
      <div>
        <h4 class="text-sm font-bold text-white mb-1">Proactive Daily Briefing</h4>
        <p class="text-xs text-gray-300 leading-relaxed">${message}</p>
      </div>
      <button class="ml-auto text-gray-500 hover:text-white" onclick="this.parentElement.remove()">✕</button>
    `;
    
    toastContainer.appendChild(toast);
    
    // Animate in
    requestAnimationFrame(() => {
      setTimeout(() => {
        toast.classList.remove('translate-y-12', 'opacity-0');
      }, 50);
    });

    // Auto remove after 15 seconds
    setTimeout(() => {
      if (toast.parentElement) {
        toast.classList.add('opacity-0');
        setTimeout(() => toast.remove(), 500);
      }
    }, 15000);
  },

  renderPage(pageName) {
    const page = this.pages[pageName];
    if (page && page.render) {
      page.render();
    }
  },

  /**
   * Particle canvas background animation
   */
  initParticles() {
    const canvas = document.getElementById('particle-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let particles = [];
    let animationFrame;

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }

    function createParticles() {
      particles = [];
      const count = Math.floor((canvas.width * canvas.height) / 18000);
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: (Math.random() - 0.5) * 0.3,
          vy: (Math.random() - 0.5) * 0.3,
          size: Math.random() * 1.5 + 0.5,
          opacity: Math.random() * 0.3 + 0.1
        });
      }
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(59, 130, 246, ${p.opacity})`;
        ctx.fill();
      });

      // Draw connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 120) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(59, 130, 246, ${0.06 * (1 - dist / 120)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }

      animationFrame = requestAnimationFrame(draw);
    }

    resize();
    createParticles();
    draw();

    window.addEventListener('resize', () => {
      resize();
      createParticles();
    });
  }
};

// ─── Boot ────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
