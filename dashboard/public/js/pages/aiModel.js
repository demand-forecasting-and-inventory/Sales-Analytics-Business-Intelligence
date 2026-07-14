/**
 * 🧠 AI Model Page — evaluation metrics, architecture, and feature importance
 */
const AIModelPage = {
  async render() {
    const container = document.getElementById('page-container');
    container.innerHTML = '<div class="page-enter"><div class="flex items-center justify-center h-64"><div class="loading-spinner"></div></div></div>';

    const comparison = await API.get('/api/model/comparison');

    container.innerHTML = '<div class="page-enter">' + this._build(comparison) + '</div>';

    if (comparison) {
      // Feature Importance Chart
      ChartBuilder.bar('chart-feature-importance', {
        x: comparison.feature_importance.map(f => f.score),
        y: comparison.feature_importance.map(f => f.feature),
        title: 'Top Predictive Features',
        orientation: 'h',
        color: '#8B5CF6',
        height: 340
      });
      
      // Model Comparison Radar/Bar (just a simple bar for now to show MAPE)
      ChartBuilder.bar('chart-model-comparison', {
        x: ['LSTM (Attention)', 'XGBoost (Baseline)', 'Random Forest'],
        y: [
          comparison.metrics.lstm.mape,
          comparison.metrics.xgboost.mape,
          comparison.metrics.random_forest.mape
        ],
        title: 'Model Error Rate (MAPE % - Lower is Better)',
        colorArray: ['#3B82F6', '#22C55E', '#F59E0B'],
        height: 340
      });
    }
  },

  _build(data) {
    const m = data?.metrics || {};
    const arch = data?.lstm_architecture || {};
    
    return `
      <div class="mb-6">
        <h1 class="text-3xl font-extrabold text-white mb-1">AI Model Evaluation</h1>
        <p class="text-gray-400 text-sm">Deep learning architecture specs, comparative performance, and feature importance</p>
      </div>

      <!-- Primary Metrics -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        ${KPICard.create({ icon: '🎯', label: 'LSTM Accuracy', value: (m.lstm?.accuracy || 0).toFixed(1) + '%', color: 'blue' })}
        ${KPICard.create({ icon: '📉', label: 'LSTM MAPE', value: (m.lstm?.mape || 0).toFixed(2) + '%', color: 'green' })}
        ${KPICard.create({ icon: '⚖️', label: 'Baseline Accuracy', value: (m.xgboost?.accuracy || 0).toFixed(1) + '%', color: 'gray' })}
        ${KPICard.create({ icon: '📏', label: 'LSTM MAE', value: (m.lstm?.mae || 0).toLocaleString(), color: 'purple' })}
      </div>

      <!-- Charts -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-8">
        <div class="chart-container"><div id="chart-model-comparison"></div></div>
        <div class="chart-container"><div id="chart-feature-importance"></div></div>
      </div>

      <div class="border-t border-white/5 my-6"></div>

      <!-- Architecture -->
      <h2 class="section-title">🏗️ Neural Network Architecture</h2>
      <div class="glass-card p-6 grid grid-cols-2 md:grid-cols-4 gap-6 text-sm">
        <div>
          <span class="block text-gray-500 mb-1">Architecture Type</span>
          <strong class="text-white">Attention LSTM</strong>
        </div>
        <div>
          <span class="block text-gray-500 mb-1">Hidden Layers</span>
          <strong class="text-white">${arch.layers || 0}</strong>
        </div>
        <div>
          <span class="block text-gray-500 mb-1">Layer Units</span>
          <strong class="text-white">${(arch.units || []).join(' → ')}</strong>
        </div>
        <div>
          <span class="block text-gray-500 mb-1">Optimizer / Loss</span>
          <strong class="text-white">${arch.optimizer || 'N/A'} / ${arch.loss || 'N/A'}</strong>
        </div>
      </div>
    `;
  }
};
