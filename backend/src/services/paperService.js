const prisma = require('../db/prisma');
const mendeleyService = require('./mendeleyService');
const pdfService = require('./pdfService');
const aiService = require('./aiService');

class PaperService {
  /**
   * Sync the user's Mendeley library to the local database.
   * Returns { synced, skipped, errors }
   */
  async syncLibrary(accessToken) {
    const documents = await mendeleyService.fetchAllDocuments(accessToken);
    let synced = 0;
    let skipped = 0;
    const errors = [];

    for (const doc of documents) {
      try {
        const normalized = mendeleyService.normalizeDocument(doc);

        await prisma.paper.upsert({
          where: { mendeleyId: normalized.mendeleyId },
          update: {
            title: normalized.title,
            authors: normalized.authors,
            abstract: normalized.abstract,
            year: normalized.year,
            journal: normalized.journal,
            tags: normalized.tags,
          },
          create: normalized,
        });

        synced++;
      } catch (error) {
        errors.push({ id: doc.id, error: error.message });
      }
    }

    return { total: documents.length, synced, skipped, errors };
  }

  /**
   * Process a single paper: fetch PDF, extract text, generate AI summary
   */
  async processPaper(paperId, accessToken) {
    const paper = await prisma.paper.findUnique({ where: { id: paperId } });
    if (!paper) throw new Error(`Paper ${paperId} not found`);

    let pdfText = paper.pdfText;

    // Fetch and process PDF if not already done
    if (!pdfText && accessToken) {
      const files = await mendeleyService.fetchDocumentFiles(accessToken, paper.mendeleyId);
      const pdfFile = files.find((f) => f.mime_type === 'application/pdf');

      if (pdfFile) {
        const pdfBuffer = await mendeleyService.downloadFile(accessToken, pdfFile.id);
        const rawText = await pdfService.extractText(pdfBuffer);
        pdfText = pdfService.cleanText(rawText);

        await prisma.paper.update({
          where: { id: paperId },
          data: { pdfText },
        });
      }
    }

    // Generate AI summary
    const textChunks = pdfText ? pdfService.chunkText(pdfText) : [];
    const summaryData = await aiService.summarizePaper(paper.title, paper.abstract, textChunks);

    const summary = await prisma.summary.upsert({
      where: { paperId },
      create: {
        paperId,
        researchProblem: summaryData.research_problem,
        objective: summaryData.objective,
        methodology: summaryData.methodology,
        dataUsed: summaryData.data_used,
        keyFindings: summaryData.key_findings,
        limitations: summaryData.limitations,
        contributions: summaryData.contributions,
        keywords: summaryData.keywords,
        relevanceScore: summaryData.relevance_score,
        summaryShort: summaryData.summary_short,
        summaryDetailed: summaryData.summary_detailed,
        rawJson: summaryData,
      },
      update: {
        researchProblem: summaryData.research_problem,
        objective: summaryData.objective,
        methodology: summaryData.methodology,
        dataUsed: summaryData.data_used,
        keyFindings: summaryData.key_findings,
        limitations: summaryData.limitations,
        contributions: summaryData.contributions,
        keywords: summaryData.keywords,
        relevanceScore: summaryData.relevance_score,
        summaryShort: summaryData.summary_short,
        summaryDetailed: summaryData.summary_detailed,
        rawJson: summaryData,
      },
    });

    await prisma.paper.update({
      where: { id: paperId },
      data: { processedAt: new Date() },
    });

    return { paper, summary };
  }

  /**
   * List papers with filters and pagination
   */
  async listPapers({ year, topic, minRelevance, search, page = 1, limit = 20 } = {}) {
    const skip = (page - 1) * limit;
    const where = {};

    if (year) where.year = parseInt(year, 10);

    if (topic) {
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { title: { contains: topic, mode: 'insensitive' } },
            { abstract: { contains: topic, mode: 'insensitive' } },
          ],
        },
      ];
    }

    if (search) {
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { title: { contains: search, mode: 'insensitive' } },
            { abstract: { contains: search, mode: 'insensitive' } },
            { journal: { contains: search, mode: 'insensitive' } },
          ],
        },
      ];
    }

    const summaryFilter = minRelevance
      ? { summary: { relevanceScore: { gte: parseFloat(minRelevance) } } }
      : {};

    const [papers, total] = await Promise.all([
      prisma.paper.findMany({
        where: { ...where, ...summaryFilter },
        include: { summary: true },
        skip,
        take: limit,
        orderBy: { year: 'desc' },
      }),
      prisma.paper.count({ where: { ...where, ...summaryFilter } }),
    ]);

    return {
      data: papers,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  }

  /**
   * Get a single paper with its summary
   */
  async getPaper(id) {
    return prisma.paper.findUnique({
      where: { id },
      include: { summary: true },
    });
  }
}

module.exports = new PaperService();
