import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import OpenAI from 'openai';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

function fallbackTasks(body = '', subject = '') {
  const lines = body.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const candidates = lines.filter(line =>
    /^(?:[-*•]|\d+[.)])\s+/.test(line) ||
    /\b(please|can you|could you|need to|needs to|send|confirm|review|approve|update|follow up|follow-up|provide|submit|release|schedule|verify)\b/i.test(line)
  );
  const unique = [...new Set(candidates)].slice(0, 12);
  return unique.map((line, i) => ({
    title: line.replace(/^(?:[-*•]|\d+[.)])\s+/, '').replace(/[?.!]+$/, '').slice(0, 90),
    description: `Pulled locally from: ${subject || 'email'}`,
    priority: /urgent|asap|today|blocking|immediately/i.test(line) ? 'Urgent' : /important|high priority|tomorrow/i.test(line) ? 'High' : 'Medium',
    dueDate: null,
    project: 'General'
  }));
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, aiConfigured: Boolean(process.env.OPENAI_API_KEY) });
});

app.post('/api/extract-tasks', async (req, res) => {
  const { prompt, subject = '', body = '' } = req.body || {};
  if (!body && !prompt) return res.status(400).json({ error: 'Email body is required.' });

  if (!process.env.OPENAI_API_KEY) {
    return res.json({ text: JSON.stringify(fallbackTasks(body, subject)), fallback: true });
  }

  try {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || 'gpt-5.4',
      input: prompt || `Extract actionable tasks from this email. Return only JSON.\n\n${body}`,
      max_output_tokens: 1800
    });
    res.json({ text: response.output_text || '[]', fallback: false });
  } catch (error) {
    console.error(error);
    const local = fallbackTasks(body, subject);
    if (local.length) return res.json({ text: JSON.stringify(local), fallback: true, warning: 'AI unavailable; used local extraction.' });
    res.status(500).json({ error: 'Task extraction failed. Check your API key and try again.' });
  }
});

const port = Number(process.env.PORT || 3001);
app.listen(port, () => console.log(`Triage Desk API running on http://localhost:${port}`));
