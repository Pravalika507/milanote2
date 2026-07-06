const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma');

// GET cards by boardId
router.get('/', async (req, res) => {
  try {
    const { board_id } = req.query;
    const cards = await prisma.card.findMany({
      where: { boardId: board_id, deletedAt: null },
      orderBy: { zIndex: 'asc' },
    });
    res.json(cards);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create card
router.post('/', async (req, res) => {
  try {
    const { boardId, type, x, y, width, height, content, zIndex } = req.body;
    const card = await prisma.card.create({
      data: {
        boardId,
        type,
        x: x ?? 100,
        y: y ?? 100,
        width: width ?? 220,
        height: height ?? 160,
        content: content ?? {},
        zIndex: zIndex ?? 1,
      },
    });
    res.status(201).json(card);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update card
router.put('/:id', async (req, res) => {
  try {
    const allowed = ['x', 'y', 'width', 'height', 'content', 'zIndex', 'locked'];
    const data = {};
    allowed.forEach((key) => {
      if (req.body[key] !== undefined) data[key] = req.body[key];
    });
    const card = await prisma.card.update({
      where: { id: req.params.id },
      data,
    });
    res.json(card);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE card (soft-delete into trash)
router.delete('/:id', async (req, res) => {
  try {
    const card = await prisma.card.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date(), deletedBy: req.body?.deletedBy || 'You' },
    });
    res.json(card);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
