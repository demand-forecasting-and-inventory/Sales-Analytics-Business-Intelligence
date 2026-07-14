const { getDailySales } = require('../services/dataService');

/**
 * Real-time WebSocket handlers — live data pulse for the analytics dashboard
 */
function setupRealtimeSockets(io) {
  let tickInterval = null;
  const dailySales = getDailySales();
  const lastKnownSales = dailySales.length > 0
    ? dailySales[dailySales.length - 1].units_sold
    : 500;

  let currentValue = lastKnownSales;
  let connectionCount = 0;

  io.on('connection', (socket) => {
    connectionCount++;
    console.log(`   👤 Client connected (${connectionCount} total)`);

    socket.emit('connected', {
      message: 'Connected to Analytics Dashboard',
      timestamp: new Date().toISOString()
    });

    // Start live data pulse when first client connects
    if (connectionCount === 1 && !tickInterval) {
      tickInterval = setInterval(() => {
        const change = (Math.random() - 0.48) * currentValue * 0.003;
        currentValue = Math.max(currentValue * 0.9, Math.min(currentValue * 1.1, currentValue + change));

        io.emit('data:pulse', {
          timestamp: new Date().toISOString(),
          value: Math.round(currentValue),
          change: Math.round(change),
          changePercent: ((change / currentValue) * 100).toFixed(3)
        });
      }, 2000);
    }

    socket.on('disconnect', () => {
      connectionCount--;
      console.log(`   👤 Client disconnected (${connectionCount} remaining)`);
      if (connectionCount === 0 && tickInterval) {
        clearInterval(tickInterval);
        tickInterval = null;
      }
    });
  });
}

module.exports = { setupRealtimeSockets };
