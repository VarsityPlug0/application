const axios = require('axios');
const cheerio = require('cheerio');

async function scrapeJobPosting(url) {
  try {
    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
        'Referer': 'https://www.google.com/',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'cross-site',
        'Upgrade-Insecure-Requests': '1',
      },
      timeout: 15000,
      maxRedirects: 5,
    });

    const $ = cheerio.load(data);

    // Remove scripts, styles, nav, footer
    $('script, style, nav, footer, header, aside, .cookie-banner, .ad').remove();

    // Try common job description containers
    const selectors = [
      '[class*="job-description"]',
      '[class*="jobDescription"]',
      '[class*="description"]',
      '[id*="job-description"]',
      '[id*="jobDescription"]',
      'article',
      'main',
      '.content',
      '#content',
    ];

    let text = '';
    for (const selector of selectors) {
      const el = $(selector).first();
      if (el.length && el.text().trim().length > 200) {
        text = el.text().trim();
        break;
      }
    }

    if (!text) {
      text = $('body').text().trim();
    }

    // Clean up whitespace
    text = text.replace(/\s+/g, ' ').substring(0, 8000);

    // Try to extract title and company
    const title =
      $('h1').first().text().trim() ||
      $('title').text().split('|')[0].trim() ||
      'Job Position';

    const metaCompany =
      $('meta[property="og:site_name"]').attr('content') ||
      $('[class*="company"]').first().text().trim() ||
      '';

    return { text, title, company: metaCompany, url };
  } catch (err) {
    throw new Error(`Could not scrape URL: ${err.message}`);
  }
}

module.exports = { scrapeJobPosting };
