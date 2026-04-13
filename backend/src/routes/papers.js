const express = require('express');
const paperService = require('../services/paperService');
const { addPaperJob } = require('../jobs/processPaperJob');

const router = express.Router();

/**
 * Middleware to extract access token from session
 */
function getAccessToken(req, tokenStore) {
  const sessionId = req.headers['x-session-id'] || req.query.sessionId;
  if (!sessionId) return null;
  const session = tokenStore.get(`session:${sessionId}`);
  if (!session || Date.now() > session.expiresAt) return null;
  return session.accessToken;
}

/**
 * GET /api/papers
 * List papers with optional filters
 */
router.get('/', async (req, res) => {
  try {
    const { year, topic, minRelevance, search, page, limit } = req.query;
    const result = await paperService.listPapers({
      year,
      topic,
      minRelevance,
      search,
      page: parseInt(page || '1', 10),
      limit: parseInt(limit || '20', 10),
    });
    res.json(result);
  } catch (error) {
    console.error('List papers error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/papers/:id
 * Get a single paper with its summary
 */
router.get('/:id', async (req, res) => {
  try {
    const paper = await paperService.getPaper(req.params.id);
    if (!paper) return res.status(404).json({ error: 'Paper not found' });
    res.json(paper);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/papers/sync
 * Sync user's Mendeley library
 */
router.post('/sync', async (req, res) => {
  const tokenStore = req.app.locals.tokenStore;
  const accessToken = getAccessToken(req, tokenStore);

  if (!accessToken) {
    return res.status(401).json({ error: 'Authentication required. Provide X-Session-ID header.' });
  }

  try {
    const result = await paperService.syncLibrary(accessToken);
    res.json(result);
  } catch (error) {
    console.error('Sync error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/papers/:id/process
 * Queue a paper for AI processing
 */
router.post('/:id/process', async (req, res) => {
  const tokenStore = req.app.locals.tokenStore;
  const accessToken = getAccessToken(req, tokenStore);

  try {
    const job = await addPaperJob(req.params.id, accessToken);
    res.json({ jobId: job.id, status: 'queued' });
  } catch (error) {
    console.error('Process error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/papers/:id/process/sync
 * Process a paper synchronously (no queue)
 */
router.post('/:id/process/sync', async (req, res) => {
  const tokenStore = req.app.locals.tokenStore;
  const accessToken = getAccessToken(req, tokenStore);

  try {
    const result = await paperService.processPaper(req.params.id, accessToken);
    res.json(result);
  } catch (error) {
    console.error('Process sync error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
