/**
 * KPI Card component — renders animated metric cards
 */
const KPICard = {
  /**
   * Create a single KPI card HTML
   * @param {Object} opts
   * @param {string} opts.icon - Emoji icon
   * @param {string} opts.label - Metric label
   * @param {string} opts.value - Main value
   * @param {string} [opts.delta] - Change indicator (+4.3%, -2%, etc.)
   * @param {string} [opts.color] - Accent color class (blue, green, amber, red, purple, cyan)
   */
  create({ icon, label, value, delta, color = 'blue' }) {
    const colorMap = {
      blue: 'from-blue-500/20 to-blue-600/10',
      green: 'from-green-500/20 to-green-600/10',
      amber: 'from-amber-500/20 to-amber-600/10',
      red: 'from-red-500/20 to-red-600/10',
      purple: 'from-purple-500/20 to-purple-600/10',
      cyan: 'from-cyan-500/20 to-cyan-600/10'
    };

    let deltaHtml = '';
    if (delta) {
      const isPositive = delta.startsWith('+');
      const isNegative = delta.startsWith('-');
      const deltaClass = isPositive ? 'positive' : isNegative ? 'negative' : 'neutral';
      const arrow = isPositive ? '↑' : isNegative ? '↓' : '→';
      deltaHtml = `<div class="kpi-delta ${deltaClass}">${arrow} ${delta}</div>`;
    }

    return `
      <div class="kpi-card">
        <div class="kpi-icon bg-gradient-to-br ${colorMap[color] || colorMap.blue}">
          ${icon}
        </div>
        <div class="kpi-label">${label}</div>
        <div class="kpi-value">${value}</div>
        ${deltaHtml}
      </div>
    `;
  },

  /**
   * Render a row of KPI cards
   * @param {Array} cards - Array of card options
   * @returns {string} HTML string
   */
  row(cards) {
    const cols = cards.length <= 3 ? cards.length : 4;
    const gridClass = `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-${cols} gap-5`;
    return `
      <div class="${gridClass}">
        ${cards.map(c => this.create(c)).join('')}
      </div>
    `;
  }
};
