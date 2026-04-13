const pdfParse = require('pdf-parse');

class PdfService {
  /**
   * Extract text from a PDF buffer
   */
  async extractText(pdfBuffer) {
    try {
      const data = await pdfParse(pdfBuffer);
      return data.text;
    } catch (error) {
      throw new Error(`PDF extraction failed: ${error.message}`);
    }
  }

  /**
   * Clean extracted text:
   * - Remove references section
   * - Normalize whitespace
   * - Remove citation noise
   */
  cleanText(rawText) {
    if (!rawText) return '';

    let text = rawText;

    // Remove references/bibliography section (supports English and Portuguese)
    text = text.replace(
      /\n\s*(references|bibliography|works cited|referências)\s*\n[\s\S]*$/i,
      ''
    );

    // Remove in-text citations like [1], [2,3], (Author, 2020)
    text = text.replace(/\[\d+(?:,\s*\d+)*\]/g, '');
    text = text.replace(/\([A-Z][a-zA-Z]+(?:\s+et\s+al\.?)?,\s+\d{4}\)/g, '');

    // Remove known encoding artifacts (control chars and replacement chars) while preserving Unicode
    text = text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F\uFFFD]/g, ' ');

    // Normalize whitespace
    text = text.replace(/[ \t]+/g, ' ');
    text = text.replace(/\n{3,}/g, '\n\n');

    return text.trim();
  }

  /**
   * Split text into chunks for LLM processing
   * ~4 chars per token → 3500 tokens ≈ 14000 chars
   */
  chunkText(text, maxCharsPerChunk = 14000) {
    if (!text) return [];

    const chunks = [];
    const paragraphs = text.split(/\n{2,}/);
    let currentChunk = '';

    for (const paragraph of paragraphs) {
      if (currentChunk.length + paragraph.length + 2 > maxCharsPerChunk) {
        if (currentChunk.trim()) {
          chunks.push(currentChunk.trim());
        }
        currentChunk = paragraph;
      } else {
        currentChunk += (currentChunk ? '\n\n' : '') + paragraph;
      }
    }

    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }

    return chunks;
  }
}

module.exports = new PdfService();
