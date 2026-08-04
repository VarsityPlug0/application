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
  // Trim HTML to avoid token limits — keep up to 30k chars
  const trimmed = rawHtml.replace(/<script[\s\S]*?<\/script>/gi, '')
                         .replace(/<style[\s\S]*?<\/style>/gi, '')
                         .replace(/<[^>]+>/g, ' ')
                         .replace(/\s+/g, ' ')
                         .trim()
                         .substring(0, 30000);

  const response = await gemini.post('chat/completions', {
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
  });

  const raw   = response.data.choices[0].message.content.trim().replace(/```json|```/g, '').trim();
  const parsed = JSON.parse(raw);
  if (parsed.error) throw new Error(parsed.error);
  return parsed;
}

async function scrapeJobPosting(url) {
  let rawHtml = '';

  try {
    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'Cache-Control': 'no-cache',
        'Referer': 'https://www.google.com/',
        'Upgrade-Insecure-Requests': '1',
      },
      timeout: 15000,
      maxRedirects: 5,
    });
    rawHtml = data;
  } catch (err) {
    throw new Error(`Could not fetch URL: ${err.message}`);
  }

  const $ = cheerio.load(rawHtml);
  $('script, style, nav, footer, header, aside, .cookie-banner, .ad').remove();

  // Try common job description containers
  const selectors = [
    '[class*="job-description"]', '[class*="jobDescription"]',
    '[class*="description"]',     '[id*="job-description"]',
    '[id*="jobDescription"]',     'article', 'main', '.content', '#content',
  ];

  let text = '';
  for (const selector of selectors) {
    const el = $(selector).first();
    if (el.length && el.text().trim().length > 200) {
      text = el.text().trim()
      break
    }
  }
  if (!text) text = $('body').text().trim();

  const cleanText = text.replace(/\s+/g, ' ').substring(0, 8000);

  const title = $('h1').first().text().trim() ||
                $('title').text().split('|')[0].trim() ||
                'Job Position';

  const metaCompany = $('meta[property="og:site_name"]').attr('content') ||
                      $('[class*="company"]').first().text().trim() || '';

  // If the scraped text looks meaningful (>300 chars), return it directly
  if (cleanText.length > 300) {
    return { text: cleanText, title, company: metaCompany, url };
  }

  // Otherwise fall back to Gemini to extract from raw HTML
  try {
    const result = await extractWithGemini(rawHtml, url);
    return { ...result, url };
  } catch (geminiErr) {
    // If Gemini also fails, return whatever we scraped
    if (cleanText.length > 50) {
      return { text: cleanText, title, company: metaCompany, url };
    }
    throw new Error(`Could not extract job posting. Try pasting the description manually.`);
  }
}

module.exports = { scrapeJobPosting };
