const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma');

router.get('/', async (req, res) => {
  try {
    const uploads = await prisma.upload.findMany({
      select: {
        id: true, filename: true, originalName: true, url: true,
        mimeType: true, size: true, createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(uploads);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id/file', async (req, res) => {
  try {
    const upload = await prisma.upload.findUnique({
      where: { id: req.params.id },
      select: { data: true, mimeType: true, originalName: true, size: true },
    });
    if (!upload?.data) return res.status(404).json({ error: 'File data not found' });

    const safeName = upload.originalName.replace(/["\r\n]/g, '_');
    res.set({
      'Content-Type': upload.mimeType || 'application/octet-stream',
      'Content-Length': String(upload.size),
      'Content-Disposition': `inline; filename="${safeName}"`,
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    });
    res.send(Buffer.from(upload.data));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.upload.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Not found' });
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
