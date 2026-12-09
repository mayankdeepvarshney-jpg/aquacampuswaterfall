/**
 * Water Conservation Awareness Portal — Express Server Entry Point
 *
 * Default storage: In-memory store (./data/store.js seeded from ./data/seed.js)
 * Optional SQLite: See commented setup inside ./data/seed.js
 */

const path = require('path');
const os = require('os');
const express = require('express');
const cors = require('cors');
const { createRateLimiter } = require('./middleware/security');

const usersRouter = require('./routes/users');
const tipsRouter = require('./routes/tips');
const quizRouter = require('./routes/quiz');
const pledgesRouter = require('./routes/pledges');
const leaksRouter = require('./routes/leaks');
const aiRouter = require('./routes/ai');
const impactRouter = require('./routes/impact');
const alertsRouter = require('./routes/alerts');

const app = express();
const PORT = process.env.PORT || 3000;

// Security & Parsing Middleware
app.use(cors());
app.use(express.json({ limit: '50kb' }));
app.use('/api', createRateLimiter({ windowMs: 60 * 1000, max: 120 }));

// Static Frontend
app.use(express.static(path.join(__dirname, 'public')));

// Alias /leaks.html -> /leak.html for convenience
app.get('/leaks.html', (req, res) => {
  res.redirect(301, '/leak.html');
});

// API Routes
app.use('/api/users', usersRouter);
app.use('/api/tips', tipsRouter);
app.use('/api/quiz', quizRouter);
app.use('/api/pledges', pledgesRouter);
app.use('/api/leaks', leaksRouter);
app.use('/api/ai', aiRouter);
app.use('/api/impact', impactRouter);
app.use('/api/alerts', alertsRouter);

// API Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', storage: 'in-memory', timestamp: new Date().toISOString() });
});

// Local Wi-Fi / LAN IP helper so QR posters can be scanned by phones on the same Wi-Fi
app.get('/api/network-info', (req, res) => {
  const nets = os.networkInterfaces();
  let lanIp = null;
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        lanIp = net.address;
        break;
      }
    }
    if (lanIp) break;
  }
  res.json({ lan_ip: lanIp, port: Number(PORT) });
});

// API 404 Handler
app.use('/api', (req, res) => {
  res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
});

// Central Error Handler (JSON responses with proper HTTP status codes)
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request payload too large (max 50kb).' });
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }

  const status = err.status || 500;
  const payload = {
    error: err.message || 'Internal server error'
  };
  if (err.details) {
    payload.details = err.details;
  }

  if (status >= 500) {
    console.error('[Server Error]', err);
  }
  res.status(status).json(payload);
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`AquaCampus Water Portal running at http://localhost:${PORT}`);
  });
}

module.exports = app;
