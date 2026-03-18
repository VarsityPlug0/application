const express = require('express');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

// List all applications
router.get('/', async (req, res) => {
  const apps = await prisma.application.findMany({
    orderBy: { createdAt: 'desc' },
    include: { masterCV: { select: { name: true } } },
  });
  res.json(apps);
});

// Get one application
router.get('/:id', async (req, res) => {
  const app = await prisma.application.findUnique({
    where: { id: parseInt(req.params.id) },
    include: { masterCV: true },
  });
  if (!app) return res.status(404).json({ error: 'Application not found' });
  res.json(app);
});

// Create application
router.post('/', async (req, res) => {
  try {
    const { jobTitle, company, jobUrl, jobDescription, masterCVId } = req.body;
    const app = await prisma.application.create({
      data: {
        jobTitle: jobTitle || 'Unknown Position',
        company: company || 'Unknown Company',
        jobUrl,
        jobDescription,
        masterCVId: masterCVId ? parseInt(masterCVId) : null,
      },
    });
    res.json(app);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update application (save tailored CV, status, cover letter, etc.)
router.put('/:id', async (req, res) => {
  try {
    const { tailoredCV, coverLetter, matchScore, status, notes, appliedAt } = req.body;
    const app = await prisma.application.update({
      where: { id: parseInt(req.params.id) },
      data: {
        ...(tailoredCV !== undefined && { tailoredCV: JSON.stringify(tailoredCV) }),
        ...(coverLetter !== undefined && { coverLetter }),
        ...(matchScore !== undefined && { matchScore }),
        ...(status !== undefined && { status }),
        ...(notes !== undefined && { notes }),
        ...(appliedAt !== undefined && { appliedAt: new Date(appliedAt) }),
      },
    });
    res.json(app);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete application
router.delete('/:id', async (req, res) => {
  await prisma.application.delete({ where: { id: parseInt(req.params.id) } });
  res.json({ success: true });
});

module.exports = router;
