const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const prisma = require('../lib/prisma');
const { parseFile } = require('../services/parser');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();
router.use(verifyToken);

const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only PDF and DOCX files are allowed'));
  },
});

const imageUpload = multer({
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  },
});

// Upload and parse a CV file
router.post('/upload', upload.single('cv'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const text = await parseFile(req.file.path, req.file.mimetype);
    fs.unlinkSync(req.file.path);

    const name = req.body.name || req.file.originalname.replace(/\.[^/.]+$/, '');
    const cv = await prisma.masterCV.create({
      data: { name, content: text, fileName: req.file.originalname, userId: req.user.id },
    });

    res.json({ id: cv.id, name: cv.name, preview: text.substring(0, 500) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Extract CV text from an image using vision AI
router.post('/image', imageUpload.single('cv'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image uploaded' });

    const imageData = fs.readFileSync(req.file.path);
    const base64 = imageData.toString('base64');
    const mimeType = req.file.mimetype || 'image/jpeg';
    fs.unlinkSync(req.file.path);

    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: 'google/gemini-2.5-flash',
        messages: [{
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64}` } },
            { type: 'text', text: 'Extract all text from this CV/resume image exactly as it appears. Preserve the structure, headings, bullet points, and formatting as plain text. Output only the extracted CV text, nothing else.' },
          ],
        }],
      },
      { headers: { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`, 'Content-Type': 'application/json' } }
    );

    const text = response.data.choices[0].message.content.trim();
    const name = req.body.name || 'CV from Image';

    const cv = await prisma.masterCV.create({
      data: { name, content: text, fileName: req.file.originalname || 'image', userId: req.user.id },
    });

    res.json({ id: cv.id, name: cv.name, preview: text.substring(0, 500) });
  } catch (err) {
    res.status(500).json({ error: err.response?.data?.error?.message || err.message });
  }
});

// Save CV from plain text
router.post('/text', async (req, res) => {
  try {
    const { name, content } = req.body;
    if (!content) return res.status(400).json({ error: 'Content is required' });

    const cv = await prisma.masterCV.create({
      data: { name: name || 'My CV', content, userId: req.user.id },
    });

    res.json({ id: cv.id, name: cv.name });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// List saved CVs (metadata only, no content)
router.get('/', async (req, res) => {
  try {
    const cvs = await prisma.masterCV.findMany({
      where: { userId: req.user.id },
      orderBy: { updatedAt: 'desc' },
      select: { id: true, name: true, fileName: true, createdAt: true, updatedAt: true },
    });
    res.json(cvs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get one CV (with content) — only owner
router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid id' });

    const cv = await prisma.masterCV.findFirst({ where: { id, userId: req.user.id } });
    if (!cv) return res.status(404).json({ error: 'CV not found' });
    res.json(cv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a CV — only owner
router.delete('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid id' });

    const cv = await prisma.masterCV.findFirst({ where: { id, userId: req.user.id } });
    if (!cv) return res.status(404).json({ error: 'CV not found' });

    await prisma.masterCV.delete({ where: { id } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
