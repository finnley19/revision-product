// Vercel serverless proxy for Anthropic — keeps the API key server-side.
// The key lives in the ANTHROPIC_API_KEY environment variable on Vercel.
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: { message: 'POST only' } });
    return;
  }
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    res.status(500).json({ error: { message: 'ANTHROPIC_API_KEY is not set on the server' } });
    return;
  }
  const { system, user, maxTokens, model } = req.body || {};
  if (!system || !user) {
    res.status(400).json({ error: { message: 'system and user are required' } });
    return;
  }
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: model || 'claude-sonnet-4-6',
        max_tokens: Math.min(maxTokens || 8000, 16000),
        system: system,
        messages: [{ role: 'user', content: user }]
      })
    });
    const json = await r.json();
    res.status(r.status).json(json);
  } catch (e) {
    res.status(502).json({ error: { message: 'Upstream request failed: ' + e.message } });
  }
}
