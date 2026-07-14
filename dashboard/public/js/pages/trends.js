/**
 * 📈 Trends & Time Series Page — deep-dive into seasonality and promotion impact
 */
const TrendsPage = {
  async render() {
    const container = document.getElementById('page-container');
    container.innerHTML = '<div class="page-enter"><div class="flex items-center justify-center h-64"><div class="loading-spinner"></div></div></div>';

    const q = Sidebar.getFilterQuery();
    const [seasonality, promo, daily] = await Promise.all([
      API.get(`/api/seasonality?${q}`),
      API.get(`/api/promo-impact?${q}`),
      API.get(`/api/overview/daily-sales?${q}`)
    ]);

    container.innerHTML = '<div class="page-enter">' + this._build(seasonality, promo) + '</div>';

    // Render charts
    if (seasonality && seasonality.monthly && seasonality.weekly) {
      console.log('Raw Chart Data (seasonality.monthly):', seasonality.monthly);
      const monthlyX = seasonality.monthly.map(d => d.month);
      const monthlyY = seasonality.monthly.map(d => d.units_sold);
      if (!monthlyX.length) console.warn("X array is empty for chart-monthly!");
      
      ChartBuilder.bar('chart-monthly', {
        x: monthlyX,
        y: monthlyY,
        title: 'Average Units Sold by Month',
        color: '#06B6D4',
        height: 340
      });

      console.log('Raw Chart Data (seasonality.weekly):', seasonality.weekly);
      const weeklyX = seasonality.weekly.map(d => d.weekday);
      const weeklyY = seasonality.weekly.map(d => d.units_sold);
      if (!weeklyX.length) console.warn("X array is empty for chart-weekday!");

      ChartBuilder.line('chart-weekday', {
        x: weeklyX,
        y: weeklyY,
        title: 'Average Units Sold by Day of Week',
        color: '#F59E0B',
        height: 340,
        showMarkers: true
      });
    }

    if (promo && promo.chart) {
      console.log('Raw Chart Data (promo.chart):', promo.chart);
      const promoX = promo.chart.map(d => d.promo_flag);
      const promoY = promo.chart.map(d => d.units_sold);
      if (!promoX.length) console.warn("X array is empty for chart-promo!");

      ChartBuilder.bar('chart-promo', {
        x: promoX,
        y: promoY,
        title: 'Average Daily Units: Promo vs No Promo',
        colorArray: ['#64748B', '#22C55E'],
        height: 320
      });
    }

    // Cumulative volume chart
    if (daily && daily.length > 0) {
      let cumulative = 0;
      const cumData = daily.map(d => {
        cumulative += d.units_sold;
        return { date: d.date, cumulative };
      });
      console.log('Raw Chart Data (cumData):', cumData);
      const cumX = cumData.map(d => d.date);
      const cumY = cumData.map(d => d.cumulative);
      if (!cumX.length) console.warn("X array is empty for chart-cumulative!");

      ChartBuilder.line('chart-cumulative', {
        x: cumX,
        y: cumY,
        title: 'Cumulative Sales Volume',
        color: '#8B5CF6',
        height: 340
      });
    }
  },

  _build(seasonality, promo) {
    const p = promo || {};
    return `
      <div class="mb-6">
        <h1 class="text-3xl font-extrabold text-white mb-1">Trends & Time Series</h1>
        <p class="text-gray-400 text-sm">Seasonal patterns, promotion effectiveness, and cumulative growth</p>
      </div>

      <!-- Seasonality -->
      <h2 class="section-title">📅 Seasonal Patterns</h2>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-8">
        <div class="chart-container"><div id="chart-monthly"></div></div>
        <div class="chart-container"><div id="chart-weekday"></div></div>
      </div>

      <div class="border-t border-white/5 my-6"></div>

      <!-- Promotion Impact -->
      <h2 class="section-title">🎁 Promotion Effectiveness</h2>
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-8">
        <div class="glass-card p-6">
          <p class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Promotion Lift</p>
          <p class="text-3xl font-extrabold ${(p.lift || 0) >= 0 ? 'text-accent-green' : 'text-accent-red'}">${(p.lift || 0) > 0 ? '+' : ''}${p.lift || 0}%</p>
          <div class="mt-4 space-y-2 text-sm text-gray-400">
            <div>📦 Without promo: <strong class="text-white">${(p.no_promo_avg || 0).toLocaleString()}</strong> avg units</div>
            <div>🎁 With promo: <strong class="text-white">${(p.with_promo_avg || 0).toLocaleString()}</strong> avg units</div>
            <div class="border-t border-white/5 pt-2 mt-2">
              <span class="text-gray-500">Promo transactions:</span> <strong class="text-white">${(p.promo_transactions || 0).toLocaleString()}</strong>
            </div>
            <div>
              <span class="text-gray-500">Non-promo transactions:</span> <strong class="text-white">${(p.non_promo_transactions || 0).toLocaleString()}</strong>
            </div>
          </div>
        </div>
        <div class="chart-container lg:col-span-2"><div id="chart-promo"></div></div>
      </div>

      <div class="border-t border-white/5 my-6"></div>

      <!-- Cumulative -->
      <h2 class="section-title">📊 Cumulative Growth</h2>
      <div class="chart-container"><div id="chart-cumulative"></div></div>
    `;
  }
};
