const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { analyzeMatch, tailorCV, generateCoverLetter, chatWithCV } = require('../services/claude');

const router = express.Router();
const prisma = new PrismaClient();

// Analyze CV match against job description
router.post('/analyze', async (req, res) => {
  try {
    const { cvId, jobDescription } = req.body;
    if (!cvId || !jobDescription) {
      return res.status(400).json({ error: 'cvId and jobDescription are required' });
    }

    const cv = await prisma.masterCV.findUnique({ where: { id: parseInt(cvId) } });
    if (!cv) return res.status(404).json({ error: 'CV not found' });

    const analysis = await analyzeMatch(cv.content, jobDescription);
    res.json(analysis);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Tailor CV to job
router.post('/tailor', async (req, res) => {
  try {
    const { cvId, jobDescription, matchAnalysis } = req.body;

    const cv = await prisma.masterCV.findUnique({ where: { id: parseInt(cvId) } });
    if (!cv) return res.status(404).json({ error: 'CV not found' });

    const tailored = await tailorCV(cv.content, jobDescription, matchAnalysis);
    res.json(tailored);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Generate cover letter
router.post('/cover-letter', async (req, res) => {
  try {
    const { cvId, jobDescription, jobTitle, company } = req.body;

    const cv = await prisma.masterCV.findUnique({ where: { id: parseInt(cvId) } });
    if (!cv) return res.status(404).json({ error: 'CV not found' });

    const letter = await generateCoverLetter(cv.content, jobDescription, jobTitle, company);
    res.json({ coverLetter: letter });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CV Chat — refine sections or change style via natural language
router.post('/chat', async (req, res) => {
  try {
    const { sections, message, history, jobDescription } = req.body;
    if (!message) return res.status(400).json({ error: 'message is required' });
    const result = await chatWithCV(sections || [], message, history || [], jobDescription || '');
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
