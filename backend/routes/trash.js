const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma');

const RETENTION_DAYS = 90;

function expiryCutoff() {
  return new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);
}

// GET /api/trash - delete expired records, then return recoverable cards.
router.get('/', async (req, res) => {
  try {
    await prisma.card.deleteMany({
      where: { deletedAt: { not: null, lt: expiryCutoff() } },
    });
    const cards = await prisma.card.findMany({
      where: { deletedAt: { not: null } },
      include: { board: { select: { id: true, name: true } } },
      orderBy: { deletedAt: 'desc' },
    });
    res.json(cards);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/trash/:id/restore
router.post('/:id/restore', async (req, res) => {
  try {
    const card = await prisma.card.update({
      where: { id: req.params.id },
      data: { deletedAt: null, deletedBy: null },
    });
    res.json(card);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/trash - permanently empty all recoverable trash.
router.delete('/', async (req, res) => {
  try {
    const result = await prisma.card.deleteMany({
      where: { deletedAt: { not: null } },
    });
    res.json({ deleted: result.count });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/trash/:id - permanently delete one trashed card only.
router.delete('/:id', async (req, res) => {
  try {
    const result = await prisma.card.deleteMany({
      where: { id: req.params.id, deletedAt: { not: null } },
    });
    if (!result.count) return res.status(404).json({ error: 'Trash item not found' });
    res.json({ deleted: 1 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
