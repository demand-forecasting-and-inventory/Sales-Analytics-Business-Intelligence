/**
 * 🔮 Forecast Page — future sales predictions visualization
 */
const ForecastPage = {
  async render() {
    const container = document.getElementById('page-container');
    container.innerHTML = '<div class="page-enter"><div class="flex items-center justify-center h-64"><div class="loading-spinner"></div></div></div>';

    const slider = document.getElementById('forecast-slider');
    const days = slider ? slider.value : 7;
    
    const data = await API.get(`/api/forecast?days=${days}`);

    container.innerHTML = '<div class="page-enter">' + this._build(days) + '</div>';

    if (data && data.historical && data.forecast) {
      this._renderChart(data);
    }
  },

  _build(days) {
    return `
      <div class="mb-6">
        <h1 class="text-3xl font-extrabold text-white mb-1">Demand Forecast</h1>
        <p class="text-gray-400 text-sm">Projected net revenue over the next <strong class="text-white">${days} days</strong> using Attention LSTM and XGBoost models</p>
      </div>

      <div class="glass-card p-6 mb-8">
        <div id="chart-forecast" style="height: 500px;"></div>
      </div>
    `;
  },

  _renderChart(data) {
    const traceHist = {
      x: data.historical.map(d => d.date),
      y: data.historical.map(d => d.value),
      type: 'scatter',
      mode: 'lines',
      name: 'Historical Revenue',
      line: { color: '#94A3B8', width: 2 }
    };

    const traceLstm = {
      x: data.forecast.map(d => d.date),
      y: data.forecast.map(d => d.lstm_prediction),
      type: 'scatter',
      mode: 'lines+markers',
      name: 'LSTM Prediction',
      line: { color: '#3B82F6', width: 3 }
    };

    const traceXgb = {
      x: data.forecast.map(d => d.date),
      y: data.forecast.map(d => d.xgboost_prediction),
      type: 'scatter',
      mode: 'lines',
      name: 'XGBoost Baseline',
      line: { color: '#22C55E', width: 2, dash: 'dot' }
    };

    // Confidence interval (LSTM)
    const traceUpper = {
      x: data.forecast.map(d => d.date),
      y: data.forecast.map(d => d.upper_bound),
      type: 'scatter',
      mode: 'lines',
      name: 'Upper Bound',
      line: { width: 0 },
      showlegend: false
    };

    const traceLower = {
      x: data.forecast.map(d => d.date),
      y: data.forecast.map(d => d.lower_bound),
      type: 'scatter',
      mode: 'lines',
      fill: 'tonexty',
      fillcolor: 'rgba(59, 130, 246, 0.1)',
      name: '95% Confidence',
      line: { width: 0 }
    };

    const layout = {
      paper_bgcolor: 'transparent',
      plot_bgcolor: 'transparent',
      font: { color: '#94A3B8' },
      hovermode: 'x unified',
      margin: { t: 20, r: 20, l: 50, b: 40 },
      xaxis: { showgrid: false },
      yaxis: { gridcolor: 'rgba(255,255,255,0.05)' }
    };

    Plotly.newPlot('chart-forecast', [traceHist, traceUpper, traceLower, traceLstm, traceXgb], layout, { responsive: true, displayModeBar: false });
  }
};
