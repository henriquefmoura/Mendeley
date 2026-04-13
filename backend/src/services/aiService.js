const OpenAI = require('openai');
const config = require('../config');

class AiService {
  constructor() {
    if (config.openai.apiKey) {
      this.client = new OpenAI({ apiKey: config.openai.apiKey });
    } else {
      this.client = null;
    }
    this.model = config.openai.model;
  }

  /**
   * Build the summarization prompt for a paper
   */
  buildPrompt(title, abstract, textChunks) {
    const contentParts = [];

    if (title) contentParts.push(`Title: ${title}`);
    if (abstract) contentParts.push(`Abstract: ${abstract}`);
    if (textChunks && textChunks.length > 0) {
      // Use the first chunk (introduction/methods) as it's most informative
      contentParts.push(`Full Text (excerpt):\n${textChunks[0]}`);
    }

    const content = contentParts.join('\n\n');

    return [
      {
        role: 'system',
        content: `You are an academic researcher. Analyze the following paper and extract:
- research problem
- objective
- methodology
- key findings
- limitations
- contributions

Be precise, avoid hallucination, and only use information from the text.

Return ONLY valid JSON in this exact format:
{
  "title": "",
  "research_problem": "",
  "objective": "",
  "methodology": "",
  "data_used": "",
  "key_findings": "",
  "limitations": "",
  "contributions": "",
  "keywords": [],
  "relevance_score": 0,
  "summary_short": "",
  "summary_detailed": ""
}

For relevance_score, rate the academic rigor and significance from 0-10.
For keywords, extract 3-8 relevant academic keywords.`,
      },
      {
        role: 'user',
        content,
      },
    ];
  }

  /**
   * Generate a structured summary for a paper
   */
  async summarizePaper(title, abstract, textChunks) {
    if (!this.client) {
      return this._getMockSummary(title, abstract);
    }

    const messages = this.buildPrompt(title, abstract, textChunks);

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages,
        response_format: { type: 'json_object' },
        temperature: 0.2,
        max_tokens: 2048,
      });

      const rawJson = response.choices[0]?.message?.content;
      if (!rawJson) throw new Error('Empty response from OpenAI');

      const parsed = JSON.parse(rawJson);
      return this._normalizeSummary(parsed, title);
    } catch (error) {
      if (error.code === 'insufficient_quota' || error.status === 429) {
        throw new Error('OpenAI rate limit or quota exceeded');
      }
      throw new Error(`AI summarization failed: ${error.message}`);
    }
  }

  /**
   * Normalize the summary object returned by the LLM
   */
  _normalizeSummary(raw, fallbackTitle) {
    return {
      title: raw.title || fallbackTitle || '',
      research_problem: raw.research_problem || raw.researchProblem || '',
      objective: raw.objective || '',
      methodology: raw.methodology || '',
      data_used: raw.data_used || raw.dataUsed || '',
      key_findings: raw.key_findings || raw.keyFindings || '',
      limitations: raw.limitations || '',
      contributions: raw.contributions || '',
      keywords: Array.isArray(raw.keywords) ? raw.keywords : [],
      relevance_score: parseFloat(raw.relevance_score ?? raw.relevanceScore ?? 5),
      summary_short: raw.summary_short || raw.summaryShort || '',
      summary_detailed: raw.summary_detailed || raw.summaryDetailed || '',
    };
  }

  /**
   * Return a mock summary when OpenAI is not configured (development/testing)
   */
  _getMockSummary(title, abstract) {
    return {
      title: title || 'Unknown Title',
      research_problem: abstract ? abstract.slice(0, 200) : 'Not available without AI processing',
      objective: 'Configure OPENAI_API_KEY to enable AI summarization',
      methodology: 'N/A',
      data_used: 'N/A',
      key_findings: 'N/A',
      limitations: 'N/A',
      contributions: 'N/A',
      keywords: [],
      relevance_score: 5,
      summary_short: abstract ? abstract.slice(0, 300) : 'No abstract available',
      summary_detailed: abstract || 'Configure OPENAI_API_KEY to enable detailed AI summaries',
    };
  }
}

module.exports = new AiService();
