const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const { PrismaClient } = require('@prisma/client');
const { parseFile } = require('../services/parser');

const router = express.Router();
const prisma = new PrismaClient();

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
    fs.unlinkSync(req.file.path); // clean up temp file

    const name = req.body.name || req.file.originalname.replace(/\.[^/.]+$/, '');
    const cv = await prisma.masterCV.create({
      data: { name, content: text, fileName: req.file.originalname },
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
        model: 'google/gemini-flash-1.5',
        messages: [{
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: { url: `data:${mimeType};base64,${base64}` },
            },
            {
              type: 'text',
              text: 'Extract all text from this CV/resume image exactly as it appears. Preserve the structure, headings, bullet points, and formatting as plain text. Output only the extracted CV text, nothing else.',
            },
          ],
        }],
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const text = response.data.choices[0].message.content.trim();
    const name = req.body.name || 'CV from Image';

    const cv = await prisma.masterCV.create({
      data: { name, content: text, fileName: req.file.originalname || 'image' },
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
      data: { name: name || 'My CV', content },
    });

    res.json({ id: cv.id, name: cv.name });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// List all saved CVs
router.get('/', async (req, res) => {
  const cvs = await prisma.masterCV.findMany({ orderBy: { updatedAt: 'desc' } });
  res.json(cvs);
});

// Get one CV
router.get('/:id', async (req, res) => {
  const cv = await prisma.masterCV.findUnique({ where: { id: parseInt(req.params.id) } });
  if (!cv) return res.status(404).json({ error: 'CV not found' });
  res.json(cv);
});

// Delete a CV
router.delete('/:id', async (req, res) => {
  await prisma.masterCV.delete({ where: { id: parseInt(req.params.id) } });
  res.json({ success: true });
});

module.exports = router;
