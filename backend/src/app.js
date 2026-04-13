require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const config = require('./config');

const authRouter = require('./routes/auth');
const papersRouter = require('./routes/papers');
const summariesRouter = require('./routes/summaries');
const { startWorker, closeQueue } = require('./jobs/processPaperJob');
const prisma = require('./db/prisma');

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({ origin: config.frontendUrl, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api', limiter);

// Share tokenStore with routes
app.locals.tokenStore = authRouter.tokenStore;

// Routes
app.use('/api/auth', authRouter);
app.use('/api/papers', papersRouter);
app.use('/api/summaries', summariesRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
let server;
async function start() {
  try {
    // Test DB connection
    await prisma.$connect();
    console.log('Database connected');
  } catch (err) {
    console.warn('Database connection failed (continuing without DB):', err.message);
  }

  // Start job worker (best-effort, requires Redis)
  try {
    startWorker();
    console.log('Job worker started');
  } catch (err) {
    console.warn('Job worker not started (Redis may not be available):', err.message);
  }

  server = app.listen(config.port, () => {
    console.log(`Server running on http://localhost:${config.port}`);
  });
}

async function shutdown() {
  console.log('Shutting down...');
  await closeQueue();
  await prisma.$disconnect();
  if (server) server.close();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

if (require.main === module) {
  start().catch(console.error);
}

module.exports = { app, start };
