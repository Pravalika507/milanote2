const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma');

router.get('/counts', async (req, res) => {
  try {
    if (!req.query.board_id) return res.status(400).json({ error: 'board_id required' });
    const comments = await prisma.comment.findMany({
      where: { card: { boardId: req.query.board_id, deletedAt: null } },
      select: { cardId: true, color: true },
      orderBy: { createdAt: 'asc' },
    });
    const result = {};
    comments.forEach((comment) => {
      const current = result[comment.cardId] || { count: 0, color: '#2563eb' };
      result[comment.cardId] = {
        count: current.count + 1,
        color: comment.color && comment.color !== '#ffffff' ? comment.color : current.color,
      };
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* GET /api/comments?card_id=xxx */
router.get('/', async (req, res) => {
  try {
    const comments = await prisma.comment.findMany({
      where: { cardId: req.query.card_id },
      orderBy: { createdAt: 'asc' },
    });
    res.json(comments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* POST /api/comments */
router.post('/', async (req, res) => {
  try {
    const { cardId, text, author, color } = req.body;
    if (!cardId || !text?.trim()) return res.status(400).json({ error: 'cardId and text required' });
    const safeColor = /^#[0-9a-fA-F]{6}$/.test(color || '') ? color.toLowerCase() : '#ffffff';
    const comment = await prisma.comment.create({
      data: {
        cardId,
        text: text.trim(),
        author: author || 'You',
        color: safeColor,
      },
    });
    res.status(201).json(comment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* PUT /api/comments/:id */
router.put('/:id', async (req, res) => {
  try {
    const data = {};
    if (typeof req.body.text === 'string' && req.body.text.trim()) data.text = req.body.text.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(req.body.color || '')) data.color = req.body.color.toLowerCase();
    if (!Object.keys(data).length) return res.status(400).json({ error: 'text or color required' });
    const comment = await prisma.comment.update({
      where: { id: req.params.id },
      data,
    });
    res.json(comment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* DELETE /api/comments/:id */
router.delete('/:id', async (req, res) => {
  try {
    await prisma.comment.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
