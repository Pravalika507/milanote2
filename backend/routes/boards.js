const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma');
const CANVAS_BG_TYPES = new Set(['white', 'dots', 'grid', 'custom']);

function normalizeViewState(value) {
  const viewState = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const canvasBg = viewState.canvasBg && typeof viewState.canvasBg === 'object'
    ? viewState.canvasBg
    : {};
  const type = CANVAS_BG_TYPES.has(canvasBg.type) ? canvasBg.type : 'dots';
  const color = /^#[0-9a-fA-F]{6}$/.test(canvasBg.color || '')
    ? canvasBg.color.toLowerCase()
    : '#f4f4f6';

  return { ...viewState, canvasBg: { type, color } };
}

// GET all boards
router.get('/', async (req, res) => {
  try {
    const boards = await prisma.board.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json(boards);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET every explicit board-save event, newest first
router.get('/save-logs', async (req, res) => {
  try {
    const logs = await prisma.saveLog.findMany({
      orderBy: { savedAt: 'desc' },
      select: {
        id: true,
        boardId: true,
        boardName: true,
        cardCount: true,
        savedAt: true,
      },
    });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single board with cards
router.get('/:id', async (req, res) => {
  try {
    const board = await prisma.board.findUnique({
      where: { id: req.params.id },
      include: {
        cards: {
          where: { deletedAt: null },
          orderBy: { zIndex: 'asc' },
        },
      },
    });
    if (!board) return res.status(404).json({ error: 'Board not found' });
    res.json(board);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create board
router.post('/', async (req, res) => {
  try {
    const { name = 'Untitled Board' } = req.body;
    const board = await prisma.board.create({ data: { name } });
    res.status(201).json(board);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT save the complete current board state in one database transaction
router.put('/:id/save', async (req, res) => {
  try {
    const { name, viewState, cards } = req.body;
    if (!Array.isArray(cards)) {
      return res.status(400).json({ error: 'cards must be an array' });
    }

    const boardData = {};
    if (typeof name === 'string' && name.trim()) boardData.name = name.trim();
    if (viewState && typeof viewState === 'object' && !Array.isArray(viewState)) {
      boardData.viewState = normalizeViewState(viewState);
    }

    const allowedCardFields = ['x', 'y', 'width', 'height', 'content', 'zIndex', 'locked'];
    const operations = [
      prisma.board.upsert({
        where: { id: req.params.id },
        update: boardData,
        create: {
          id: req.params.id,
          name: boardData.name || 'Untitled Board',
          viewState: boardData.viewState || {},
        },
      }),
      ...cards
        .filter((card) => card && typeof card.id === 'string' && typeof card.type === 'string')
        .map((card) => {
          const data = {};
          allowedCardFields.forEach((key) => {
            if (card[key] !== undefined) data[key] = card[key];
          });
          return prisma.card.upsert({
            where: { id: card.id },
            update: data,
            create: {
              id: card.id,
              boardId: req.params.id,
              type: card.type,
              x: card.x ?? 100,
              y: card.y ?? 100,
              width: card.width ?? 220,
              height: card.height ?? 160,
              content: card.content ?? {},
              zIndex: card.zIndex ?? 1,
              locked: card.locked ?? false,
            },
          });
        }),
      prisma.saveLog.create({
        data: {
          boardId: req.params.id,
          boardName: boardData.name || 'Untitled Board',
          cardCount: cards.length,
        },
      }),
    ];

    await prisma.$transaction(operations);
    res.json({ ok: true, savedCards: cards.length, savedAt: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update board metadata and persisted canvas view
router.put('/:id', async (req, res) => {
  try {
    const data = {};
    if (typeof req.body.name === 'string' && req.body.name.trim()) data.name = req.body.name.trim();
    if (req.body.viewState && typeof req.body.viewState === 'object') {
      data.viewState = normalizeViewState(req.body.viewState);
    }
    const board = await prisma.board.update({
      where: { id: req.params.id },
      data,
    });
    res.json(board);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE board
router.delete('/:id', async (req, res) => {
  try {
    await prisma.board.delete({ where: { id: req.params.id } });
    res.json({ message: 'Board deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
