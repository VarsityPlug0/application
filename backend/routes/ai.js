const express = require('express');
const rateLimit = require('express-rate-limit');
const prisma = require('../lib/prisma');
const { analyzeMatch, tailorCV, generateCoverLetter, chatWithCV } = require('../services/claude');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();
router.use(verifyToken);

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { error: 'Too many AI requests. Please wait before trying again.' },
  standardHeaders: true,
  legacyHeaders: false,
});
router.use(aiLimiter);

function parseId(val) {
  const id = parseInt(val);
  return isNaN(id) ? null : id;
}

// Analyze CV match
router.post('/analyze', async (req, res) => {
  try {
    const { cvId, jobDescription } = req.body;
    if (!cvId || !jobDescription) {
      return res.status(400).json({ error: 'cvId and jobDescription are required' });
    }
    const id = parseId(cvId);
    if (!id) return res.status(400).json({ error: 'Invalid cvId' });

    const cv = await prisma.masterCV.findFirst({ where: { id, userId: req.user.id } });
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
    if (!cvId || !jobDescription) {
      return res.status(400).json({ error: 'cvId and jobDescription are required' });
    }
    const id = parseId(cvId);
    if (!id) return res.status(400).json({ error: 'Invalid cvId' });

    const cv = await prisma.masterCV.findFirst({ where: { id, userId: req.user.id } });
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
    if (!cvId || !jobDescription) {
      return res.status(400).json({ error: 'cvId and jobDescription are required' });
    }
    const id = parseId(cvId);
    if (!id) return res.status(400).json({ error: 'Invalid cvId' });

    const cv = await prisma.masterCV.findFirst({ where: { id, userId: req.user.id } });
    if (!cv) return res.status(404).json({ error: 'CV not found' });

    const letter = await generateCoverLetter(cv.content, jobDescription, jobTitle, company);
    res.json({ coverLetter: letter });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CV Chat — refine sections via natural language
router.post('/chat', async (req, res) => {
  try {
    const { sections, message, history, jobDescription } = req.body;
    if (!message) return res.status(400).json({ error: 'message is required' });

    // Sanitize history — only allow known safe fields
    const safeHistory = (history || [])
      .filter(m => ['user', 'assistant'].includes(m.role))
      .map(m => ({ role: m.role, content: String(m.content || '') }));

    const result = await chatWithCV(sections || [], message, safeHistory, jobDescription || '');
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
