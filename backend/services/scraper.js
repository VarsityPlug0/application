const axios   = require('axios');
const cheerio = require('cheerio');

const gemini = axios.create({
  baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
  headers: {
    'Authorization': `Bearer ${process.env.GOOGLE_API_KEY}`,
    'Content-Type': 'application/json',
  },
});

async function extractWithGemini(rawHtml, url) {
  const trimmed = rawHtml.replace(/<script[\s\S]*?<\/script>/gi, '')
                         .replace(/<style[\s\S]*?<\/style>/gi, '')
                         .replace(/<[^>]+>/g, ' ')
                         .replace(/\s+/g, ' ')
                         .trim()
                         .substring(0, 30000);

  const body = {
    model: 'gemini-2.0-flash',
    max_tokens: 2000,
    messages: [{
      role: 'user',
      content: `Extract the job posting details from this webpage text. Return JSON only, no markdown.

URL: ${url}

PAGE TEXT:
${trimmed}

Return this exact JSON:
{
  "title": "<job title>",
  "company": "<company name>",
  "text": "<full job description including responsibilities, requirements, qualifications — preserve all details>"
}

If you cannot find a job posting, return: {"error": "No job posting found on this page"}`,
    }],
  };

  let delay = 8000, response;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      response = await gemini.post('chat/completions', body);
      break;
    } catch (err) {
      if (err.response?.status === 429 && attempt < 4) {
        await new Promise(r => setTimeout(r, delay));
        delay *= 2;
      } else throw err;
    }
  }

  const raw    = response.data.choices[0].message.content.trim().replace(/```json|```/g, '').trim();
  const parsed = JSON.parse(raw);
  if (parsed.error) throw new Error(parsed.error);
  return parsed;
}

async function fetchUrl(url) {
  const scraperApiKey = process.env.SCRAPER_API_KEY;

  if (scraperApiKey) {
    // Route through ScraperAPI — bypasses bot protection on major job sites
    const { data } = await axios.get('http://api.scraperapi.com', {
      params: { api_key: scraperApiKey, url, render: false },
      timeout: 30000,
    });
    return data;
  }

  // Direct fetch fallback (works on simple sites only)
  const { data } = await axios.get(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
      'Cache-Control': 'no-cache',
      'Referer': 'https://www.google.com/',
    },
    timeout: 15000,
    maxRedirects: 5,
  });
  return data;
}

async function scrapeJobPosting(url) {
  let rawHtml = '';

  try {
    rawHtml = await fetchUrl(url);
  } catch (err) {
    throw new Error(`Could not fetch URL: ${err.message}`);
  }

  const $ = cheerio.load(rawHtml);
  $('script, style, nav, footer, header, aside, .cookie-banner, .ad').remove();

  const selectors = [
    '[class*="job-description"]', '[class*="jobDescription"]',
    '[class*="description"]',     '[id*="job-description"]',
    '[id*="jobDescription"]',     'article', 'main', '.content', '#content',
  ];

  let text = '';
  for (const selector of selectors) {
    const el = $(selector).first();
    if (el.length && el.text().trim().length > 200) {
      text = el.text().trim();
      break;
    }
  }
  if (!text) text = $('body').text().trim();

  const cleanText    = text.replace(/\s+/g, ' ').substring(0, 8000);
  const title        = $('h1').first().text().trim() || $('title').text().split('|')[0].trim() || 'Job Position';
  const metaCompany  = $('meta[property="og:site_name"]').attr('content') || $('[class*="company"]').first().text().trim() || '';

  if (cleanText.length > 300) {
    return { text: cleanText, title, company: metaCompany, url };
  }

  // Fall back to Gemini to extract from raw HTML
  try {
    const result = await extractWithGemini(rawHtml, url);
    return { ...result, url };
  } catch {
    if (cleanText.length > 50) return { text: cleanText, title, company: metaCompany, url };
    throw new Error('Could not extract job posting. Try pasting the description manually.');
  }
}

module.exports = { scrapeJobPosting };
