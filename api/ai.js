export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  // Accetta solo richieste che arrivano dalle pagine di questo stesso dominio
  let originHost = '';
  try { originHost = new URL(req.headers.origin).host; } catch {}
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (!originHost || originHost !== host) return res.status(403).json({ error: 'Origine non autorizzata' });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'ANTHROPIC_API_KEY non configurata' });

  const { model, max_tokens, system, messages } = req.body || {};
  if (typeof model !== 'string' || !model.startsWith('claude-sonnet-') || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'Richiesta non valida' });
  }
  const body = { model, max_tokens: Math.min(Number(max_tokens) || 400, 1000), messages };
  if (system) body.system = system;
  if (JSON.stringify(body).length > 60000) return res.status(413).json({ error: 'Richiesta troppo grande' });

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    return res.status(response.ok ? 200 : response.status).json(data);
  } catch (err) {
    return res.status(500).json({ error: 'Errore AI: ' + err.message });
  }
}
