const pdfService = require('../services/pdfService');
const aiService = require('../services/aiService');
const mendeleyService = require('../services/mendeleyService');

describe('PdfService', () => {
  test('cleanText removes references section', () => {
    const text = 'Introduction\n\nContent here\n\nReferences\n\n[1] Smith et al.';
    const cleaned = pdfService.cleanText(text);
    expect(cleaned).not.toContain('References');
    expect(cleaned).not.toContain('[1] Smith et al.');
    expect(cleaned).toContain('Introduction');
  });

  test('cleanText removes in-text citations', () => {
    const text = 'This study [1,2] shows results (Smith, 2020).';
    const cleaned = pdfService.cleanText(text);
    expect(cleaned).not.toContain('[1,2]');
    expect(cleaned).not.toContain('(Smith, 2020)');
  });

  test('chunkText splits large text into chunks', () => {
    const bigText = 'paragraph\n\n'.repeat(500);
    const chunks = pdfService.chunkText(bigText, 1000);
    expect(chunks.length).toBeGreaterThan(1);
    chunks.forEach((chunk) => {
      // Each chunk can be at most maxCharsPerChunk + 2 (paragraph separator overhead)
      expect(chunk.length).toBeLessThanOrEqual(1002);
    });
  });

  test('chunkText returns empty array for empty input', () => {
    expect(pdfService.chunkText('')).toEqual([]);
    expect(pdfService.chunkText(null)).toEqual([]);
  });
});

describe('AiService', () => {
  test('returns mock summary when no API key', async () => {
    const summary = await aiService.summarizePaper('Test Paper', 'Test abstract', []);
    expect(summary).toHaveProperty('title');
    expect(summary).toHaveProperty('research_problem');
    expect(summary).toHaveProperty('keywords');
    expect(Array.isArray(summary.keywords)).toBe(true);
    expect(typeof summary.relevance_score).toBe('number');
  });

  test('buildPrompt includes title and abstract', () => {
    const messages = aiService.buildPrompt('My Paper', 'My abstract', ['chunk1']);
    expect(messages[0].role).toBe('system');
    expect(messages[1].role).toBe('user');
    expect(messages[1].content).toContain('My Paper');
    expect(messages[1].content).toContain('My abstract');
  });
});

describe('MendeleyService', () => {
  test('getAuthorizationUrl returns valid URL', () => {
    const url = mendeleyService.getAuthorizationUrl('teststate');
    expect(url).toContain('mendeley.com');
    expect(url).toContain('teststate');
    expect(url).toContain('response_type=code');
  });

  test('normalizeDocument transforms API response', () => {
    const doc = {
      id: 'abc-123',
      title: 'Test Paper',
      authors: [{ first_name: 'John', last_name: 'Doe' }],
      abstract: 'Test abstract',
      year: 2023,
      source: 'Nature',
      tags: ['AI', 'ML'],
    };
    const normalized = mendeleyService.normalizeDocument(doc);
    expect(normalized.mendeleyId).toBe('abc-123');
    expect(normalized.authors[0].firstName).toBe('John');
    expect(normalized.year).toBe(2023);
    expect(normalized.journal).toBe('Nature');
    expect(normalized.tags).toEqual(['AI', 'ML']);
  });

  test('_extractNextMarker parses Link header', () => {
    const link = '<https://api.mendeley.com/documents?marker=abc123&limit=100>; rel="next"';
    const marker = mendeleyService._extractNextMarker(link);
    expect(marker).toBe('abc123');
  });

  test('_extractNextMarker returns null when no next link', () => {
    const marker = mendeleyService._extractNextMarker(null);
    expect(marker).toBeNull();
  });
});
