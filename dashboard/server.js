require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');

const { initializeData } = require('./src/services/dataService');
const apiRoutes = require('./src/routes/api');
const { setupRealtimeSockets } = require('./src/sockets/realtime');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// ─── Middleware ───────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ─── API Routes ──────────────────────────────────────────────
app.use('/api', apiRoutes);

// ─── SPA Fallback ────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── Boot ────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;

async function boot() {
  console.log('⏳ Loading dataset...');
  await initializeData();
  console.log('✅ Data loaded successfully');

  setupRealtimeSockets(io);
  console.log('🔌 WebSocket handlers attached');

  server.listen(PORT, () => {
    console.log(`\n📊 Sales Analytics & Business Intelligence Dashboard`);
    console.log(`   http://localhost:${PORT}\n`);
  });
}

boot().catch(err => {
  console.error('❌ Failed to boot:', err);
  process.exit(1);
});
