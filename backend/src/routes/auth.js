const express = require('express');
const crypto = require('crypto');
const mendeleyService = require('../services/mendeleyService');
const config = require('../config');

const router = express.Router();

// In-memory token store (use Redis/DB in production)
const tokenStore = new Map();

/**
 * GET /api/auth/login
 * Redirect user to Mendeley OAuth authorization
 */
router.get('/login', (req, res) => {
  const state = crypto.randomBytes(16).toString('hex');
  tokenStore.set(`state:${state}`, { createdAt: Date.now() });
  const authUrl = mendeleyService.getAuthorizationUrl(state);
  res.json({ authUrl, state });
});

/**
 * GET /api/auth/callback
 * Handle OAuth callback from Mendeley
 */
router.get('/callback', async (req, res) => {
  const { code, state, error } = req.query;

  if (error) {
    return res.redirect(`${config.frontendUrl}?error=${encodeURIComponent(error)}`);
  }

  if (!code || !state) {
    return res.status(400).json({ error: 'Missing code or state parameter' });
  }

  try {
    const tokenData = await mendeleyService.exchangeCodeForToken(code);

    // Store tokens (in production, use encrypted session/DB)
    const sessionId = crypto.randomBytes(32).toString('hex');
    tokenStore.set(`session:${sessionId}`, {
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
      expiresAt: Date.now() + tokenData.expires_in * 1000,
      createdAt: Date.now(),
    });

    return res.redirect(`${config.frontendUrl}/callback?session=${sessionId}`);
  } catch (err) {
    console.error('OAuth callback error:', err.message);
    return res.redirect(`${config.frontendUrl}?error=auth_failed`);
  }
});

/**
 * POST /api/auth/refresh
 * Refresh the access token
 */
router.post('/refresh', async (req, res) => {
  const { sessionId } = req.body;
  const session = tokenStore.get(`session:${sessionId}`);

  if (!session) return res.status(401).json({ error: 'Invalid session' });

  try {
    const newTokenData = await mendeleyService.refreshToken(session.refreshToken);
    session.accessToken = newTokenData.access_token;
    session.expiresAt = Date.now() + newTokenData.expires_in * 1000;
    tokenStore.set(`session:${sessionId}`, session);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/**
 * GET /api/auth/session/:sessionId
 * Get session info (for frontend to verify auth)
 */
router.get('/session/:sessionId', (req, res) => {
  const session = tokenStore.get(`session:${req.params.sessionId}`);
  if (!session) return res.status(401).json({ error: 'Invalid session' });

  res.json({
    authenticated: true,
    expiresAt: session.expiresAt,
    isExpired: Date.now() > session.expiresAt,
  });
});

// Export tokenStore for use by other routes
router.tokenStore = tokenStore;

module.exports = router;
