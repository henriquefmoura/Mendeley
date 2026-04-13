const axios = require('axios');
const config = require('../config');

class MendeleyService {
  constructor() {
    this.baseUrl = config.mendeley.apiBaseUrl;
  }

  /**
   * Build OAuth 2.0 authorization URL
   */
  getAuthorizationUrl(state) {
    const params = new URLSearchParams({
      client_id: config.mendeley.clientId,
      redirect_uri: config.mendeley.redirectUri,
      response_type: 'code',
      scope: config.mendeley.scopes,
      state: state || 'default',
    });
    return `${config.mendeley.authorizationUrl}?${params.toString()}`;
  }

  /**
   * Exchange authorization code for access token
   */
  async exchangeCodeForToken(code) {
    const params = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: config.mendeley.redirectUri,
    });

    const credentials = Buffer.from(
      `${config.mendeley.clientId}:${config.mendeley.clientSecret}`
    ).toString('base64');

    const response = await axios.post(config.mendeley.tokenUrl, params.toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${credentials}`,
      },
    });

    return response.data;
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshToken(refreshToken) {
    const params = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    });

    const credentials = Buffer.from(
      `${config.mendeley.clientId}:${config.mendeley.clientSecret}`
    ).toString('base64');

    const response = await axios.post(config.mendeley.tokenUrl, params.toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${credentials}`,
      },
    });

    return response.data;
  }

  /**
   * Create an authenticated Axios instance
   */
  createApiClient(accessToken) {
    const client = axios.create({
      baseURL: this.baseUrl,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    // Retry on 429 rate limit
    client.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 429) {
          const retryAfter = parseInt(error.response.headers['retry-after'] || '5', 10);
          await new Promise((resolve) => setTimeout(resolve, retryAfter * 1000));
          return client.request(error.config);
        }
        return Promise.reject(error);
      }
    );

    return client;
  }

  /**
   * Fetch all documents in the user's library with pagination
   */
  async fetchAllDocuments(accessToken) {
    const client = this.createApiClient(accessToken);
    const documents = [];
    let marker = null;
    const limit = 100;

    do {
      const params = { limit, view: 'all' };
      if (marker) params.marker = marker;

      const response = await client.get('/documents', { params });
      const batch = response.data;

      if (!Array.isArray(batch) || batch.length === 0) break;

      documents.push(...batch);

      // Mendeley uses Link header for pagination
      const linkHeader = response.headers.link;
      marker = this._extractNextMarker(linkHeader);
    } while (marker);

    return documents;
  }

  /**
   * Fetch a single document by ID
   */
  async fetchDocument(accessToken, documentId) {
    const client = this.createApiClient(accessToken);
    const response = await client.get(`/documents/${documentId}`, {
      params: { view: 'all' },
    });
    return response.data;
  }

  /**
   * Fetch files (PDFs) associated with a document
   */
  async fetchDocumentFiles(accessToken, documentId) {
    const client = this.createApiClient(accessToken);
    try {
      const response = await client.get('/files', {
        params: { document_id: documentId },
      });
      return response.data;
    } catch (error) {
      console.warn(`Failed to fetch files for document ${documentId}: ${error.message}`);
      return [];
    }
  }

  /**
   * Download a file's binary content
   */
  async downloadFile(accessToken, fileId) {
    const client = this.createApiClient(accessToken);
    const response = await client.get(`/files/${fileId}`, {
      responseType: 'arraybuffer',
    });
    return Buffer.from(response.data);
  }

  /**
   * Extract next page marker from Link header
   */
  _extractNextMarker(linkHeader) {
    if (!linkHeader) return null;
    const match = linkHeader.match(/marker=([^&>]+)[^>]*>;\s*rel="next"/);
    return match ? decodeURIComponent(match[1]) : null;
  }

  /**
   * Normalize a Mendeley document into our internal format
   */
  normalizeDocument(doc) {
    return {
      mendeleyId: doc.id,
      title: doc.title || 'Untitled',
      authors: (doc.authors || []).map((a) => ({
        firstName: a.first_name || '',
        lastName: a.last_name || '',
      })),
      abstract: doc.abstract || null,
      year: doc.year || null,
      journal: doc.source || doc.publisher || null,
      tags: doc.tags || [],
      pdfUrl: null,
    };
  }
}

module.exports = new MendeleyService();
