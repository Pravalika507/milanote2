const express = require('express');
const router = express.Router();
const multer = require('multer');
const { randomUUID } = require('crypto');
const prisma = require('../lib/prisma');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const isImage = file.mimetype.startsWith('image/');
    const isPdf = file.mimetype === 'application/pdf';
    if (isImage || isPdf) cb(null, true);
    else cb(new Error('Only images and PDF files are allowed'));
  },
});

router.post('/', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  try {
    const id = randomUUID();
    const record = await prisma.upload.create({
      data: {
        id,
        filename: id,
        originalName: req.file.originalname,
        url: `/api/uploads/${id}/file`,
        mimeType: req.file.mimetype,
        size: req.file.size,
        data: req.file.buffer,
      },
      select: {
        id: true, filename: true, originalName: true, url: true,
        mimeType: true, size: true, createdAt: true,
      },
    });
    res.json(record);
  } catch (err) {
    console.error('Database upload failed:', err.message);
    res.status(500).json({ error: 'Upload could not be saved to the database' });
  }
});

module.exports = router;
