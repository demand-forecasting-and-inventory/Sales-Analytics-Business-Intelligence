/**
 * 📋 Overview Page — high-level business KPIs and daily sales trend
 */
const OverviewPage = {
  async render() {
    const container = document.getElementById('page-container');
    container.innerHTML = '<div class="page-enter"><div class="flex items-center justify-center h-64"><div class="loading-spinner"></div></div></div>';

    try {
      const q = Sidebar.getFilterQuery();
      const [kpis, daily] = await Promise.all([
        API.get(`/api/overview/kpis?${q}`),
        API.get(`/api/overview/daily-sales?${q}`)
      ]);

      container.innerHTML = '<div class="page-enter">' + this._build(kpis, daily) + '</div>';

      // Render charts safely
      if (Array.isArray(daily) && daily.length > 0) {
        try {
          // Units sold time series
          ChartBuilder.line('chart-daily-units', {
            x: daily.map(d => d.date),
            y: daily.map(d => d.units_sold || 0),
            color: '#3B82F6',
            title: 'Daily Units Sold',
            height: 360
          });

          // Revenue time series
          ChartBuilder.line('chart-daily-revenue', {
            x: daily.map(d => d.date),
            y: daily.map(d => d.revenue || 0),
            color: '#22C55E',
            title: 'Daily Net Revenue ($)',
            height: 360
          });
        } catch (chartErr) {
          console.error('Chart Rendering Error:', chartErr);
        }
      } else {
        console.warn('Daily sales data is empty or invalid:', daily);
        // Display a fallback message in the charts container
        document.getElementById('chart-daily-units').innerHTML = '<div class="text-gray-500 text-sm p-4">No daily sales data available</div>';
        document.getElementById('chart-daily-revenue').innerHTML = '<div class="text-gray-500 text-sm p-4">No daily revenue data available</div>';
      }

      // Setup live pulse
      this._setupPulse();
    } catch (err) {
      console.error('Overview render error:', err);
      container.innerHTML = `<div class="p-4 text-red-500 bg-red-500/10 rounded-lg">Error loading overview: ${err.message}</div>`;
    }
  },

  _build(kpis, daily) {
    const k = kpis || {};
    const growthColor = (k.growth_pct || 0) >= 0 ? 'green' : 'red';
    const growthSign = (k.growth_pct || 0) >= 0 ? '+' : '';
    
    // Front-end Bulletproof Calculations for Financials
    const netRevenue = k.total_revenue || 0;
    const projRev = netRevenue * 1.05;
    const grossMargin = projRev * 0.40;
    const revAtRisk = projRev * 0.0294;

    return `
      <!-- Header -->
      <div class="mb-6">
        <h1 class="text-3xl font-extrabold text-white mb-1">Business Overview</h1>
        <p class="text-gray-400 text-sm">Key performance indicators and daily trends across your retail operations</p>
      </div>

      <!-- Live Pulse -->
      <div class="mb-5">
        <div class="live-ticker" id="live-ticker">
          <span class="live-dot"></span>
          <span class="text-gray-400 text-xs">LIVE FEED</span>
          <span class="text-white font-semibold text-sm" id="ticker-value">—</span>
          <span id="ticker-change" class="text-gray-500 text-xs">units/day</span>
        </div>
      </div>

      <!-- Financial & Risk Analytics -->
      <div class="mb-2">
        <h2 class="text-lg font-bold text-white mb-3">💸 Financial & Risk Analytics</h2>
      </div>
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        ${KPICard.create({ icon: '📈', label: 'Projected Revenue', value: '$' + projRev.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2}), color: 'green' })}
        ${KPICard.create({ icon: '💵', label: 'Gross Margin / Profit', value: '$' + grossMargin.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2}), color: 'blue' })}
        ${KPICard.create({ icon: '⚠️', label: 'Revenue at Risk (RaR)', value: '$' + revAtRisk.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2}), color: 'red' })}
      </div>

      <!-- Primary KPIs -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        ${KPICard.create({ icon: '📦', label: 'Total Volume', value: (k.total_units || 0).toLocaleString(), delta: growthSign + (k.growth_pct || 0) + '% period', color: growthColor })}
        ${KPICard.create({ icon: '💰', label: 'Net Revenue', value: '$' + (k.total_revenue || 0).toLocaleString(), color: 'green' })}
        ${KPICard.create({ icon: '📊', label: 'Avg Daily Units', value: (k.avg_daily_units || 0).toLocaleString(), color: 'blue' })}
        ${KPICard.create({ icon: '🔄', label: 'Transactions', value: (k.total_transactions || 0).toLocaleString(), color: 'purple' })}
      </div>

      <!-- Secondary KPIs -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        ${KPICard.create({ icon: '🏷️', label: 'Active SKUs', value: String(k.active_skus || 0), color: 'amber' })}
        ${KPICard.create({ icon: '🏪', label: 'Stores', value: String(k.active_stores || 0), color: 'cyan' })}
        ${KPICard.create({ icon: '🛒', label: 'Avg Order Size', value: String(k.avg_order_size || 0) + ' units', color: 'blue' })}
        ${KPICard.create({ icon: '🏷️', label: 'Avg Discount', value: (k.discount_rate || 0) + '%', color: 'red' })}
      </div>

      <div class="border-t border-white/5 my-6"></div>

      <!-- Daily Trends -->
      <h2 class="section-title">📈 Daily Trends</h2>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div class="chart-container"><div id="chart-daily-units"></div></div>
        <div class="chart-container"><div id="chart-daily-revenue"></div></div>
      </div>
    `;
  },

  _setupPulse() {
    WS.on('data:pulse', (tick) => {
      const valueEl = document.getElementById('ticker-value');
      const changeEl = document.getElementById('ticker-change');
      if (valueEl) valueEl.textContent = tick.value.toLocaleString();
      if (changeEl) {
        const isUp = tick.change >= 0;
        changeEl.textContent = `${isUp ? '+' : ''}${tick.change} (${tick.changePercent}%)`;
        changeEl.className = isUp ? 'text-accent-green font-semibold text-xs' : 'text-accent-red font-semibold text-xs';
      }
    });
  }
};
