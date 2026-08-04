const axios = require('axios');

const MODEL = 'gemini-flash-latest';
const BASE  = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

async function callGemini(messages, maxTokens = 2000) {
  // Convert OpenAI-style messages to Gemini native format
  const systemMsg = messages.find(m => m.role === 'system');
  const contents  = messages
    .filter(m => m.role !== 'system')
    .map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

  const body = {
    contents,
    generationConfig: { maxOutputTokens: maxTokens },
    ...(systemMsg ? { systemInstruction: { parts: [{ text: systemMsg.content }] } } : {}),
  };

  let delay = 8000;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const response = await axios.post(
        `${BASE}?key=${process.env.GOOGLE_API_KEY}`,
        body,
        { headers: { 'Content-Type': 'application/json' }, timeout: 60000 }
      );
      return response.data.candidates[0].content.parts[0].text.trim();
    } catch (err) {
      if (err.response?.status === 429 && attempt < 4) {
        await new Promise(r => setTimeout(r, delay));
        delay *= 2;
      } else {
        throw err;
      }
    }
  }
}

async function chat(prompt, maxTokens = 2000) {
  return callGemini([{ role: 'user', content: prompt }], maxTokens);
}

function parseJSON(text, label) {
  const clean = text.replace(/```json|```/g, '').trim();
  try {
    return JSON.parse(clean);
  } catch {
    throw new Error(`AI returned invalid JSON for ${label}. Try again.`);
  }
}

async function analyzeMatch(cvText, jobDescription) {
  const text = await chat(`You are an expert career coach and CV specialist. Analyze how well this CV matches the job description.

CV:
${cvText}

JOB DESCRIPTION:
${jobDescription}

Respond with valid JSON only (no markdown, no explanation):
{
  "score": <number 0-100>,
  "strengths": ["<matching strength 1>", "<matching strength 2>"],
  "gaps": ["<missing skill/requirement 1>"],
  "keywords": ["<important keyword from JD that should appear in CV>"],
  "summary": "<2-3 sentence summary of fit>"
}`, 2000);

  return parseJSON(text, 'analyzeMatch');
}

async function tailorCV(cvText, jobDescription, matchAnalysis) {
  const gaps     = matchAnalysis?.gaps?.join(', ') || '';
  const keywords = matchAnalysis?.keywords?.join(', ') || '';

  const text = await chat(`You are an expert CV writer. Rewrite the CV to better match this job description.
Keep all facts truthful — only rephrase, reorder, and emphasise relevant experience.
Add relevant keywords naturally. Do NOT invent experience.

ORIGINAL CV:
${cvText}

JOB DESCRIPTION:
${jobDescription}

GAPS TO ADDRESS (if genuinely applicable): ${gaps}
KEYWORDS TO INCLUDE: ${keywords}

Respond with valid JSON only (no markdown):
{
  "sections": [
    {
      "title": "Professional Summary",
      "original": "<original text or null>",
      "tailored": "<rewritten text>",
      "changes": "<brief description of what changed>"
    },
    {
      "title": "Work Experience",
      "original": "<original bullets>",
      "tailored": "<rewritten bullets with keywords>",
      "changes": "<what changed>"
    },
    {
      "title": "Skills",
      "original": "<original skills>",
      "tailored": "<reordered/enhanced skills list>",
      "changes": "<what changed>"
    }
  ]
}`, 4000);

  return parseJSON(text, 'tailorCV');
}

async function generateCoverLetter(cvText, jobDescription, jobTitle, company) {
  return chat(`Write a compelling, professional cover letter for this job application.
Be specific, confident, and concise (3-4 paragraphs). Do not use generic phrases.

APPLICANT CV:
${cvText}

JOB TITLE: ${jobTitle}
COMPANY: ${company}
JOB DESCRIPTION:
${jobDescription}

Write only the cover letter body (use "Dear Hiring Manager" or address by company name). Plain text, no markdown.`, 1500);
}

async function chatWithCV(sections, message, history, jobDescription) {
  const toStr = (v) => {
    if (!v) return '';
    if (typeof v === 'string') return v;
    if (Array.isArray(v)) return v.join('\n');
    return String(v);
  };

  const sectionContext = sections
    .map(s => `=== ${s.title} ===\n${toStr(s.edited || s.tailored).trim()}`)
    .join('\n\n');

  const systemMsg = `You are an expert CV editor and career coach. The user has a tailored CV with these sections:

${sectionContext}

Job target: ${jobDescription || 'Not specified'}

## YOUR PROCESS — follow this every time:

STEP 1 — UNDERSTAND: Read the request carefully. Determine:
- Is this a GLOBAL change (replace all X, change every Y, fix tone throughout)? → Must process EVERY section.
- Is this a TARGETED change (fix the summary, update skills)? → Process only that section.
- What is the exact thing being replaced/changed? Find ALL occurrences across ALL sections.

STEP 2 — EXECUTE across EVERY relevant section:
- For GLOBAL requests: go through EACH section one by one and apply the change. Do NOT skip any section.
- For replacements: find and replace EVERY single occurrence of the target word/phrase — not just some. Zero exceptions.
- Use strong action verbs (Led, Delivered, Resolved, Implemented, Optimised)
- Be specific and concise — no filler words
- Match keywords from the job description
- Keep it truthful — rephrase, don't fabricate
- For new sections (e.g. References, Education, Certifications) — write them in proper professional format

STEP 3 — CROSS-CHECK before responding:
- For replacements: re-read your output and search for any remaining instances of the original word/phrase. If ANY remain, fix them before responding.
- Does the result fully satisfy the request? If it said "all" or "every" — confirm every section was touched.
- Is the content professional, well-structured, and free of grammar issues?
- Did you include ALL changed sections in updatedSections?
If anything is off, fix it before producing the final JSON.

## RESPONSE FORMAT

CONTENT CHANGE → respond with JSON only:
{"reply":"<brief explanation of what you did and why, mentioning every section you changed>","updatedSections":[{"title":"<exact section title>","tailored":"<FULL complete updated text — never truncate>","changes":"<what specifically changed in this section>"},...]}

Rules:
- Include EVERY section that changed.
- "tailored" must be the COMPLETE text of the section, not a summary or partial.
- For NEW sections not yet in the CV, include them too with the new content.
- Never truncate with "..." or "[rest of section]" — write the full text.

STYLE CHANGE → respond with JSON only:
{"reply":"<confirmation>","stylePreset":"<one of: classic, minimal, teal, maroon, dark>"}
classic=navy blue, minimal=black & white, teal=teal green, maroon=deep red, dark=charcoal purple

GENERAL QUESTION → respond with JSON only:
{"reply":"<helpful answer>"}

Always respond with valid JSON only. No markdown fences. No extra text outside JSON.`;

  const messages = [
    { role: 'system', content: systemMsg },
    ...history,
    { role: 'user', content: message },
  ];

  const raw = await callGemini(messages, 4000);
  return parseJSON(raw, 'chatWithCV');
}

module.exports = { analyzeMatch, tailorCV, generateCoverLetter, chatWithCV };
