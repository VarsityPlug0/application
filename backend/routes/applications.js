const express = require('express');
const prisma = require('../lib/prisma');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();
router.use(verifyToken);

// List user's applications
router.get('/', async (req, res) => {
  try {
    const apps = await prisma.application.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: { masterCV: { select: { name: true } } },
    });
    res.json(apps);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get one application — only owner
router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid id' });

    const app = await prisma.application.findFirst({
      where: { id, userId: req.user.id },
      include: { masterCV: true },
    });
    if (!app) return res.status(404).json({ error: 'Application not found' });
    res.json(app);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create application
router.post('/', async (req, res) => {
  try {
    const { jobTitle, company, jobUrl, jobDescription, masterCVId } = req.body;
    if (!jobDescription) return res.status(400).json({ error: 'jobDescription is required' });

    const app = await prisma.application.create({
      data: {
        jobTitle: jobTitle || 'Unknown Position',
        company: company || 'Unknown Company',
        jobUrl,
        jobDescription,
        masterCVId: masterCVId ? parseInt(masterCVId) : null,
        userId: req.user.id,
      },
    });
    res.json(app);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update application — only owner
router.put('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid id' });

    const existing = await prisma.application.findFirst({ where: { id, userId: req.user.id } });
    if (!existing) return res.status(404).json({ error: 'Application not found' });

    const { tailoredCV, coverLetter, matchScore, status, notes, appliedAt, photoData } = req.body;
    const app = await prisma.application.update({
      where: { id },
      data: {
        ...(tailoredCV !== undefined && { tailoredCV: JSON.stringify(tailoredCV) }),
        ...(coverLetter !== undefined && { coverLetter }),
        ...(matchScore !== undefined && { matchScore }),
        ...(status !== undefined && { status }),
        ...(notes !== undefined && { notes }),
        ...(photoData !== undefined && { photoData }),
        ...(appliedAt !== undefined && { appliedAt: new Date(appliedAt) }),
      },
    });
    res.json(app);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete application — only owner
router.delete('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid id' });

    const existing = await prisma.application.findFirst({ where: { id, userId: req.user.id } });
    if (!existing) return res.status(404).json({ error: 'Application not found' });

    await prisma.application.delete({ where: { id } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
