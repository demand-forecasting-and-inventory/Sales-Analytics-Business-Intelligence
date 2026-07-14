/**
 * 🌍 Market Breakdown Page — geographic and channel distribution analysis
 */
const BreakdownPage = {
  currentMarket: null,
  
  async render() {
    const container = document.getElementById('page-container');
    container.innerHTML = '<div class="page-enter"><div class="flex items-center justify-center h-64"><div class="loading-spinner"></div></div></div>';

    const q = Sidebar.getFilterQuery();
    const market = await API.get(`/api/market-breakdown?${q}`);
    this.currentMarket = market;

    container.innerHTML = '<div class="page-enter">' + this._build(market) + '</div>';

    if (market) {
      console.log('Raw Chart Data (market.byCountry):', market.byCountry);
      const countryX = market.byCountry ? market.byCountry.map(d => d.units_sold) : [];
      const countryY = market.byCountry ? market.byCountry.map(d => d.country) : [];
      if (!countryX.length) console.warn("X array is empty for chart-country!");

      // Country bar chart
      ChartBuilder.bar('chart-country', {
        x: countryX,
        y: countryY,
        title: 'Units Sold by Country',
        orientation: 'h',
        color: '#3B82F6',
        height: 360
      });

      // Channel donut
      ChartBuilder.donut('chart-channel', {
        labels: market.byChannel.map(d => d.channel),
        values: market.byChannel.map(d => d.units_sold),
        colors: ['#3B82F6', '#22C55E', '#F59E0B', '#EF4444'],
        title: 'Sales Distribution by Channel',
        height: 360
      });

      console.log('Raw Chart Data (market.byCategory):', market.byCategory);
      const categoryX = market.byCategory ? market.byCategory.map(d => d.category) : [];
      const categoryY = market.byCategory ? market.byCategory.map(d => d.units_sold) : [];
      if (!categoryX.length) console.warn("X array is empty for chart-category!");

      // Category bar chart
      ChartBuilder.bar('chart-category', {
        x: categoryX,
        y: categoryY,
        title: 'Units Sold by Category',
        colorArray: market.byCategory.map((_, i) => ChartBuilder.colors.gradient[i % 6]),
        height: 360
      });

      // Category donut (revenue-like view)
      ChartBuilder.donut('chart-category-share', {
        labels: market.byCategory.map(d => d.category),
        values: market.byCategory.map(d => d.units_sold),
        colors: ChartBuilder.colors.gradient,
        title: 'Category Share (%)',
        height: 360
      });

      // Summary table
      const tbody = document.getElementById('breakdown-table-body');
      if (tbody && market.byCountry) {
        const total = market.byCountry.reduce((s, c) => s + c.units_sold, 0);
        tbody.innerHTML = market.byCountry.slice().reverse().map((c, i) => {
          const pct = total > 0 ? ((c.units_sold / total) * 100).toFixed(1) : '0';
          return `<tr>
            <td>${i + 1}</td>
            <td class="font-semibold">${c.country}</td>
            <td class="font-mono">${c.units_sold.toLocaleString()}</td>
            <td class="font-mono">${pct}%</td>
            <td><div class="h-2 rounded-full bg-surface-600 overflow-hidden"><div class="h-full rounded-full bg-accent-blue" style="width:${pct}%"></div></div></td>
          </tr>`;
        }).join('');
      }
    }
  },

  _build(market) {
    return `
      <div class="mb-6">
        <h1 class="text-3xl font-extrabold text-white mb-1">Market Breakdown</h1>
        <p class="text-gray-400 text-sm">Geographic distribution, channel mix, and category performance</p>
      </div>

      <!-- Geographic + Channel -->
      <h2 class="section-title">🌍 Geographic & Channel Distribution</h2>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-8">
        <div class="chart-container"><div id="chart-country"></div></div>
        <div class="chart-container"><div id="chart-channel"></div></div>
      </div>

      <div class="border-t border-white/5 my-6"></div>

      <!-- Category Analysis -->
      <h2 class="section-title">📦 Category Analysis</h2>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-8">
        <div class="chart-container"><div id="chart-category"></div></div>
        <div class="chart-container"><div id="chart-category-share"></div></div>
      </div>

      <div class="border-t border-white/5 my-6"></div>

      <!-- Country Summary Table -->
      <div class="flex items-center justify-between mb-2">
        <h2 class="section-title mb-0">📋 Country Summary</h2>
        <button onclick="exportToCSV(BreakdownPage.currentMarket?.byCountry, 'country_summary.csv')" class="text-sm px-3 py-1.5 rounded-lg border border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white transition flex items-center gap-2">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
          Export CSV
        </button>
      </div>
      <table class="data-table">
        <thead>
          <tr><th>#</th><th>Country</th><th>Units Sold</th><th>Share</th><th>Distribution</th></tr>
        </thead>
        <tbody id="breakdown-table-body">
          <tr><td colspan="5" class="text-center text-gray-500">Loading...</td></tr>
        </tbody>
      </table>
    `;
  }
};
