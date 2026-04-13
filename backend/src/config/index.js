require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3001,
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL,
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  mendeley: {
    clientId: process.env.MENDELEY_CLIENT_ID,
    clientSecret: process.env.MENDELEY_CLIENT_SECRET,
    redirectUri: process.env.MENDELEY_REDIRECT_URI || 'http://localhost:3001/api/auth/callback',
    authorizationUrl: 'https://api.mendeley.com/oauth/authorize',
    tokenUrl: 'https://api.mendeley.com/oauth/token',
    apiBaseUrl: 'https://api.mendeley.com',
    scopes: 'all',
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
  },
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  sessionSecret: process.env.SESSION_SECRET || 'change_me',
};
