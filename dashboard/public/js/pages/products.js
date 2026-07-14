/**
 * 🏷️ Products & Pricing Page — SKU leaderboard and price distribution
 */
const ProductsPage = {
  sortBy: 'units_sold',
  currentTopSkus: [],

  generatePO(skuId) {
    const sku = this.currentTopSkus.find(s => s.sku_id === skuId);
    if (!sku) return;

    const content = `===========================================
PURCHASE ORDER
===========================================
Date: ${new Date().toLocaleDateString()}
SKU: ${sku.sku_id}
Product: ${sku.sku_name || 'Unknown'}
Category: ${sku.category || 'Unknown'}
-------------------------------------------
Current Stock: ${sku.current_stock}
Forecasted Demand: ${sku.forecasted_demand}
Required Restock Quantity: ${sku.restock_qty}
-------------------------------------------
Authorized by: AI Restock Engine
===========================================`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `PO_${sku.sku_id}.txt`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },

  generateAdCopy(btnElement, productA, productB) {
    const originalText = btnElement.innerHTML;
    btnElement.innerHTML = '<svg class="animate-spin -ml-1 mr-2 h-3 w-3 text-current inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> Generating...';
    btnElement.disabled = true;

    setTimeout(() => {
      btnElement.innerHTML = originalText;
      btnElement.disabled = false;

      const template = `🚀 Exclusive Offer!\n\nWe noticed you love ${productA}. Upgrade your experience by pairing it with ${productB}!\n\nGrab this ultimate bundle today and get a 15% discount.\n\n👉 Click here to claim your offer!`;
      
      this._showAdModal(template);
    }, 800);
  },

  _showAdModal(text) {
    let modal = document.getElementById('ad-copy-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'ad-copy-modal';
      modal.className = 'fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm opacity-0 pointer-events-none transition-opacity duration-300';
      modal.innerHTML = `
        <div class="bg-surface-800 border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl transform scale-95 transition-transform duration-300">
          <div class="flex justify-between items-center mb-4">
            <h3 class="text-lg font-bold text-white flex items-center gap-2">✨ AI Generated Copy</h3>
            <button onclick="ProductsPage._closeAdModal()" class="text-gray-400 hover:text-white transition"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg></button>
          </div>
          <textarea id="ad-copy-textarea" class="w-full h-40 bg-surface-900 text-gray-300 p-3 rounded-xl border border-white/5 focus:border-accent-purple focus:ring-1 focus:ring-accent-purple outline-none resize-none text-sm font-mono mb-4" readonly></textarea>
          <div class="flex justify-end gap-3">
            <button onclick="ProductsPage._closeAdModal()" class="px-4 py-2 rounded-lg text-sm text-gray-400 hover:text-white transition">Close</button>
            <button onclick="ProductsPage._copyAdText(this)" class="px-4 py-2 rounded-lg text-sm bg-gradient-to-r from-accent-blue to-accent-purple text-white font-medium hover:opacity-90 transition flex items-center gap-2">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"></path></svg>
              <span>Copy to Clipboard</span>
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    }
    
    document.getElementById('ad-copy-textarea').value = text;
    
    const copyBtn = modal.querySelector('button:last-child span');
    if (copyBtn) copyBtn.textContent = 'Copy to Clipboard';

    modal.classList.remove('opacity-0', 'pointer-events-none');
    modal.firstElementChild.classList.remove('scale-95');
    modal.firstElementChild.classList.add('scale-100');
  },

  _closeAdModal() {
    const modal = document.getElementById('ad-copy-modal');
    if (modal) {
      modal.classList.add('opacity-0', 'pointer-events-none');
      modal.firstElementChild.classList.remove('scale-100');
      modal.firstElementChild.classList.add('scale-95');
    }
  },

  async _copyAdText(btnElement) {
    const text = document.getElementById('ad-copy-textarea').value;
    try {
      await navigator.clipboard.writeText(text);
      const span = btnElement.querySelector('span');
      if (span) {
        span.textContent = 'Copied!';
        setTimeout(() => { span.textContent = 'Copy to Clipboard'; }, 2000);
      }
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  },

  async render() {
    const container = document.getElementById('page-container');
    container.innerHTML = '<div class="page-enter"><div class="flex items-center justify-center h-64"><div class="loading-spinner"></div></div></div>';

    const q = Sidebar.getFilterQuery();
    const [topSkus, priceDist] = await Promise.all([
      API.get(`/api/top-skus?${q}&sortBy=${this.sortBy}&limit=15`),
      API.get(`/api/price-distribution?${q}`)
    ]);
    
    this.currentTopSkus = topSkus;

    container.innerHTML = '<div class="page-enter">' + this._build(topSkus, priceDist) + '</div>';

    // Charts
    if (topSkus && topSkus.length > 0) {
      console.log('Raw Chart Data (topSkus):', topSkus);
      const skusX = topSkus.map(d => d[this.sortBy]);
      const skusY = topSkus.map(d => d.sku_name || d.sku_id);
      if (!skusX.length) console.warn("X array is empty for chart-top-skus!");

      ChartBuilder.bar('chart-top-skus', {
        x: skusX,
        y: skusY,
        title: `Top 15 Products by ${this.sortBy === 'units_sold' ? 'Volume' : 'Revenue'}`,
        orientation: 'h',
        color: '#3B82F6',
        height: Math.max(380, topSkus.length * 32)
      });
    }

    if (priceDist && priceDist.length > 0) {
      console.log('Raw Chart Data (priceDist):', priceDist);
      const priceX = priceDist.map(d => d.price_bracket);
      const priceY = priceDist.map(d => d.units_sold);
      if (!priceX.length) console.warn("X array is empty for chart-price-dist!");

      ChartBuilder.bar('chart-price-dist', {
        x: priceX,
        y: priceY,
        title: 'Units Sold by Price Bracket',
        colorArray: ['#06B6D4', '#3B82F6', '#22C55E', '#F59E0B', '#8B5CF6'],
        height: 340
      });

      ChartBuilder.donut('chart-price-revenue', {
        labels: priceDist.map(d => d.price_bracket),
        values: priceDist.map(d => d.revenue),
        colors: ['#06B6D4', '#3B82F6', '#22C55E', '#F59E0B', '#8B5CF6'],
        title: 'Revenue by Price Bracket',
        height: 340
      });
    }
  },

  _build(topSkus, priceDist) {
    const skuRows = (topSkus || []).map((s, i) => {
      // Pricing Badge
      let pricingBadge = '—';
      if (s.price_strategy === 'Markup') {
        pricingBadge = `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent-green/20 text-accent-green text-xs border border-accent-green/30 font-medium"><svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path></svg>Markup +${s.suggested_change}%</span>`;
      } else if (s.price_strategy === 'Discount') {
        pricingBadge = `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent-red/20 text-accent-red text-xs border border-accent-red/30 font-medium"><svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6"></path></svg>Discount ${s.suggested_change}%</span>`;
      }

      // Inventory Badge
      let inventoryCell = '<span class="text-xs px-2 py-0.5 rounded-full bg-surface-600 text-gray-400">In Stock</span>';
      if (s.restock_qty > 0) {
        inventoryCell = `
          <div class="flex items-center gap-2">
            <span class="text-xs px-2 py-0.5 rounded-full bg-accent-amber/20 text-accent-amber border border-accent-amber/30 font-medium">Low Stock</span>
            <button onclick="ProductsPage.generatePO('${s.sku_id}')" class="text-[10px] px-2 py-1 rounded bg-surface-600 hover:bg-surface-500 text-white transition border border-white/10" title="Restock ${s.restock_qty}">Generate P.O.</button>
          </div>
        `;
      }

      return `
      <tr>
        <td class="font-mono text-xs text-gray-500">${i + 1}</td>
        <td class="font-mono text-xs">${s.sku_id}</td>
        <td>${s.sku_name || '—'}</td>
        <td><span class="text-xs px-2 py-0.5 rounded-full bg-surface-600 text-gray-300">${s.category || '—'}</span></td>
        <td class="font-mono">${(s.units_sold || 0).toLocaleString()}</td>
        <td class="font-mono">$${(s.revenue || 0).toLocaleString()}</td>
        <td>${pricingBadge}</td>
        <td>${inventoryCell}</td>
      </tr>
      `;
    }).join('');

    const crossSellCards = (topSkus || [])
      .filter(s => s.frequently_bought_together)
      .slice(0, 4)
      .map(s => {
        const paired = s.frequently_bought_together;
        return `
          <div class="glass-card p-4 rounded-xl border border-white/5 bg-surface-800/50 hover:bg-surface-700/50 transition">
            <div class="flex items-start justify-between mb-2">
              <div class="w-8 h-8 rounded bg-accent-purple/20 text-accent-purple flex items-center justify-center">📦</div>
              <span class="text-xs font-bold text-accent-green px-2 py-0.5 rounded-full bg-accent-green/10 border border-accent-green/20">+${paired.conversion_increase_pct}% Conv.</span>
            </div>
            <p class="text-[10px] text-gray-400 mb-1 uppercase tracking-wider font-semibold">Bundle Suggestion For:</p>
            <p class="text-sm font-medium text-white mb-2 truncate" title="${s.sku_name}">${s.sku_name}</p>
            <div class="flex items-center justify-center my-2 text-gray-600"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg></div>
            <p class="text-[10px] text-gray-400 mb-1 uppercase tracking-wider font-semibold">Frequently Bought With:</p>
            <p class="text-sm font-medium text-accent-blue truncate mb-4" title="${paired.sku_name}">${paired.sku_name}</p>
            <button onclick="ProductsPage.generateAdCopy(this, '${s.sku_name.replace(/'/g, "\\'")}', '${paired.sku_name.replace(/'/g, "\\'")}')" class="w-full py-2 rounded-lg text-xs font-semibold border border-accent-purple/50 text-accent-purple hover:bg-accent-purple/10 transition flex items-center justify-center gap-1.5">
              ✨ Generate Ad Copy
            </button>
          </div>
        `;
      }).join('');

    const crossSellSection = crossSellCards ? `
      <div class="mt-8 mb-8">
        <h2 class="section-title">🤖 AI Cross-Sell Opportunities (Market Basket)</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          ${crossSellCards}
        </div>
      </div>
      <div class="border-t border-white/5 my-6"></div>
    ` : '';

    return `
      <div class="mb-6">
        <h1 class="text-3xl font-extrabold text-white mb-1">Products & Pricing</h1>
        <p class="text-gray-400 text-sm">SKU performance leaderboard and price segment analysis</p>
      </div>

      <!-- Sort Toggle -->
      <div class="flex items-center gap-3 mb-5">
        <span class="text-xs text-gray-500 uppercase font-semibold">Sort by:</span>
        <button onclick="ProductsPage.sortBy='units_sold';ProductsPage.render()" class="text-xs px-3 py-1.5 rounded-lg transition ${this.sortBy === 'units_sold' ? 'bg-accent-blue/20 text-accent-blue border border-accent-blue/30' : 'bg-surface-600 text-gray-400 border border-transparent hover:border-white/10'}">Volume</button>
        <button onclick="ProductsPage.sortBy='revenue';ProductsPage.render()" class="text-xs px-3 py-1.5 rounded-lg transition ${this.sortBy === 'revenue' ? 'bg-accent-green/20 text-accent-green border border-accent-green/30' : 'bg-surface-600 text-gray-400 border border-transparent hover:border-white/10'}">Revenue</button>
      </div>

      <!-- Top SKUs Chart -->
      <div class="flex items-center justify-between mb-2">
        <h2 class="section-title mb-0">🏆 Product Leaderboard</h2>
        <button onclick="exportToCSV(ProductsPage.currentTopSkus, 'product_leaderboard.csv')" class="text-sm px-3 py-1.5 rounded-lg border border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white transition flex items-center gap-2">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
          Export CSV
        </button>
      </div>
      <div class="chart-container mb-6"><div id="chart-top-skus"></div></div>

      <!-- SKU Table -->
      <table class="data-table mb-8">
        <thead>
          <tr><th>#</th><th>SKU</th><th>Product</th><th>Category</th><th>Units Sold</th><th>Revenue</th><th>AI Pricing Strategy</th><th>Inventory Status</th></tr>
        </thead>
        <tbody>${skuRows || '<tr><td colspan="8" class="text-center text-gray-500">No data</td></tr>'}</tbody>
      </table>

      ${crossSellSection}

      <!-- Price Distribution -->
      <h2 class="section-title">💲 Price Segment Analysis</h2>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div class="chart-container"><div id="chart-price-dist"></div></div>
        <div class="chart-container"><div id="chart-price-revenue"></div></div>
      </div>
    `;
  }
};
