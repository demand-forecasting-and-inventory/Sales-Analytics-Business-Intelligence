/**
 * ChartBuilder — Plotly.js wrapper with dark theme defaults
 */
const ChartBuilder = {
  darkLayout: {
    paper_bgcolor: 'rgba(0,0,0,0)',
    plot_bgcolor: 'rgba(0,0,0,0)',
    font: { family: 'Inter, sans-serif', color: '#94A3B8', size: 12 },
    margin: { l: 50, r: 30, t: 45, b: 45 },
    xaxis: {
      gridcolor: 'rgba(255,255,255,0.04)',
      linecolor: 'rgba(255,255,255,0.06)',
      zerolinecolor: 'rgba(255,255,255,0.06)'
    },
    yaxis: {
      gridcolor: 'rgba(255,255,255,0.04)',
      linecolor: 'rgba(255,255,255,0.06)',
      zerolinecolor: 'rgba(255,255,255,0.06)'
    },
    legend: {
      bgcolor: 'rgba(0,0,0,0)',
      font: { color: '#94A3B8' }
    }
  },

  config: {
    responsive: true,
    displayModeBar: true,
    modeBarButtonsToRemove: ['lasso2d', 'select2d'],
    displaylogo: false
  },

  colors: {
    blue: '#3B82F6',
    cyan: '#06B6D4',
    green: '#22C55E',
    amber: '#F59E0B',
    red: '#EF4444',
    purple: '#8B5CF6',
    slate: '#64748B',
    gradient: ['#3B82F6', '#22C55E', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4']
  },

  /**
   * Line chart
   */
  line(elementId, { x, y, name, color, title, height = 400, showMarkers = false }) {
    const trace = {
      x, y,
      type: 'scatter',
      mode: showMarkers ? 'lines+markers' : 'lines',
      name: name || '',
      line: { color: color || this.colors.blue, width: 3, shape: 'spline' }
    };

    if (showMarkers) {
      trace.marker = { size: 6, color: color || this.colors.blue };
    }

    const layout = {
      ...this.darkLayout,
      height,
      title: { text: title || '', font: { size: 15, color: '#E2E8F0' } },
      xaxis: {
        ...this.darkLayout.xaxis,
        ...(x && x.length && typeof x[0] === 'string' && isNaN(Date.parse(x[0])) ? { type: 'category' } : {})
      }
    };

    Plotly.newPlot(elementId, [trace], layout, this.config);
  },

  /**
   * Multi-line chart
   */
  multiLine(elementId, traces, { title, height = 400 } = {}) {
    const plotTraces = traces.map((t, i) => ({
      x: t.x,
      y: t.y,
      type: 'scatter',
      mode: t.mode || 'lines+markers',
      name: t.name || `Series ${i}`,
      line: { color: t.color || this.colors.gradient[i], width: 3, dash: t.dash },
      marker: { size: 6 }
    }));

    const layout = {
      ...this.darkLayout,
      height,
      title: { text: title || '', font: { size: 15, color: '#E2E8F0' } }
    };

    Plotly.newPlot(elementId, plotTraces, layout, this.config);
  },

  /**
   * Bar chart (vertical or horizontal)
   */
  bar(elementId, { x, y, color, title, height = 380, orientation = 'v', colorArray }) {
    const trace = {
      x,
      y,
      type: 'bar',
      orientation,
      marker: {
        color: colorArray || color || this.colors.blue,
        line: { color: 'rgba(255,255,255,0.05)', width: 1 }
      }
    };

    const layout = {
      ...this.darkLayout,
      height,
      title: { text: title || '', font: { size: 15, color: '#E2E8F0' } },
      xaxis: {
        ...this.darkLayout.xaxis,
        ...(orientation === 'v' && x && x.length && typeof x[0] === 'string' ? { type: 'category' } : {})
      },
      yaxis: {
        ...this.darkLayout.yaxis,
        ...(orientation === 'h' ? { type: 'category', categoryorder: 'total ascending' } : {})
      }
    };

    Plotly.newPlot(elementId, [trace], layout, this.config);
  },

  /**
   * Grouped bar chart
   */
  groupedBar(elementId, traces, { title, height = 380 } = {}) {
    const plotTraces = traces.map((t, i) => ({
      x: t.x,
      y: t.y,
      type: 'bar',
      name: t.name || `Group ${i}`,
      marker: { color: t.color || this.colors.gradient[i], cornerradius: 4 }
    }));

    const layout = {
      ...this.darkLayout,
      height,
      barmode: 'group',
      title: { text: title || '', font: { size: 15, color: '#E2E8F0' } }
    };

    Plotly.newPlot(elementId, plotTraces, layout, this.config);
  },

  /**
   * Donut chart
   */
  donut(elementId, { labels, values, colors, title, height = 380 }) {
    const trace = {
      labels,
      values,
      type: 'pie',
      hole: 0.5,
      marker: {
        colors: colors || this.colors.gradient,
        line: { color: '#0F172A', width: 2 }
      },
      textinfo: 'label+percent',
      textfont: { color: '#E2E8F0', size: 12 }
    };

    const layout = {
      ...this.darkLayout,
      height,
      title: { text: title || '', font: { size: 15, color: '#E2E8F0' } },
      showlegend: true
    };

    Plotly.newPlot(elementId, [trace], layout, this.config);
  }
};
