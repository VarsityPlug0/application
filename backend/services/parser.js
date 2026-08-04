const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const fs = require('fs');
const axios = require('axios');

async function extractWithVision(buffer, mimeType = 'application/pdf') {
  const base64 = buffer.toString('base64');
  const response = await axios.post(
    'https://openrouter.ai/api/v1/chat/completions',
    {
      model: 'google/gemini-flash-1.5',
      messages: [{
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64}` } },
          { type: 'text', text: 'Extract all text from this CV/resume exactly as it appears. Preserve structure, headings, and bullet points as plain text. Output only the extracted text.' },
        ],
      }],
    },
    { headers: { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`, 'Content-Type': 'application/json' } }
  );
  return response.data.choices[0].message.content.trim();
}

async function parsePDF(filePath) {
  const buffer = fs.readFileSync(filePath);
  try {
    const data = await pdfParse(buffer);
    if (data.text && data.text.trim().length > 50) return data.text;
    // Empty result — fall back to vision
    return await extractWithVision(buffer, 'application/pdf');
  } catch {
    return await extractWithVision(buffer, 'application/pdf');
  }
}

async function parseDOCX(filePath) {
  const result = await mammoth.extractRawText({ path: filePath });
  return result.value;
}

async function parseFile(filePath, mimetype) {
  if (mimetype === 'application/pdf' || filePath.endsWith('.pdf')) {
    return parsePDF(filePath);
  } else if (
    mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    filePath.endsWith('.docx')
  ) {
    return parseDOCX(filePath);
  }
  throw new Error('Unsupported file type. Please upload PDF or DOCX.');
}

module.exports = { parseFile, parsePDF, parseDOCX };
