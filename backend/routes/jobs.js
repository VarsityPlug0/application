const express = require('express');
const { scrapeJobPosting } = require('../services/scraper');

const router = express.Router();

router.post('/scrape', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'URL is required' });

    const result = await scrapeJobPosting(url);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
