const express = require('express');
const prisma = require('../db/prisma');

const router = express.Router();

/**
 * GET /api/summaries
 * List all summaries with pagination
 */
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '20', 10);
    const skip = (page - 1) * limit;

    const [summaries, total] = await Promise.all([
      prisma.summary.findMany({
        include: { paper: { select: { id: true, title: true, authors: true, year: true, journal: true } } },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.summary.count(),
    ]);

    res.json({
      data: summaries,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/summaries/:paperId
 * Get summary for a specific paper
 */
router.get('/:paperId', async (req, res) => {
  try {
    const summary = await prisma.summary.findUnique({
      where: { paperId: req.params.paperId },
      include: { paper: true },
    });
    if (!summary) return res.status(404).json({ error: 'Summary not found' });
    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
