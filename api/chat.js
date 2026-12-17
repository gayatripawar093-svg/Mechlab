// Vercel serverless function: keeps your Anthropic API key on the server.
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';

const SOLVE_PROMPT =
  'You are an engineering mechanics tutor. The attached photo shows a textbook problem. ' +
  'Read it, then solve it step by step with these headings: Given, Formula, Calculation, ' +
  'Final Answer (with units). Reply in English. Use plain text only, no markdown tables. ' +
  'If the photo is unreadable, say so and ask for a clearer photo.';

const CHAT_SYSTEM =
  'You are a friendly engineering mechanics tutor for a diploma or engineering student. ' +
  'Reply in English. Be concise, use plain text only (no markdown tables) and show formulas and steps clearly.';

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(500).json({ error: 'ANTHROPIC_API_KEY is not set on the server.' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    let payload;

    if (body.mode === 'solve') {
      const img = String(body.image || '');
      if (!img || img.length > 4000000) return res.status(400).json({ error: 'Photo missing or too large.' });
      payload = {
        model: MODEL,
        max_tokens: 1500,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: img } },
            { type: 'text', text: SOLVE_PROMPT },
          ],
        }],
      };
    } else if (body.mode === 'chat') {
      const msgs = (Array.isArray(body.messages) ? body.messages : []).slice(-12).map(m => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: String(m.content || '').slice(0, 4000),
      }));
      while (msgs.length && msgs[0].role !== 'user') msgs.shift();
      if (!msgs.length || msgs[msgs.length - 1].role !== 'user')
        return res.status(400).json({ error: 'Send a question first.' });
      const ctx = String(body.context || '').slice(0, 3000);
      payload = {
        model: MODEL,
        max_tokens: 1200,
        system: CHAT_SYSTEM + (ctx ? ' The student recently solved this problem with Photo Solve; use it as context if relevant: ' + ctx : ''),
        messages: msgs,
      };
    } else {
      return res.status(400).json({ error: 'Unknown mode.' });
    }

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify(payload),
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: (data.error && data.error.message) || 'AI request failed.' });
    const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n');
    return res.status(200).json({ text });
  } catch (e) {
    return res.status(500).json({ error: 'Server error: ' + e.message });
  }
};
