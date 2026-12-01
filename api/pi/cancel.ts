async function parseBody(req: any): Promise<any> {
  let body = req.body;
  if (!body && req.readable) {
    try {
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      body = Buffer.concat(chunks).toString('utf8');
    } catch {}
  }
  if (Buffer.isBuffer(body)) {
    body = body.toString('utf8');
  }
  if (typeof body === 'string') {
    try {
      return JSON.parse(body || '{}');
    } catch {
      return {};
    }
  }
  return body || {};
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const apiKey = (process.env.PI_NETWORK_API_KEY || process.env.PI_API_KEY || '')
    .trim()
    .replace(/^['"]|['"]$/g, '');

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, piStatus: 405, error: 'Method not allowed', details: null });
  }

  if (!apiKey) {
    return res.status(500).json({ ok: false, piStatus: 500, error: 'PI_API_KEY missing in server environment', details: null });
  }

  try {
    const body = await parseBody(req);
    const paymentId = body.paymentId || body.payment_id || body.id;
    if (!paymentId) {
      return res.status(400).json({ ok: false, piStatus: 400, error: 'Missing paymentId', details: null });
    }

    const r = await fetch(`https://api.minepi.com/v2/payments/${encodeURIComponent(paymentId)}/cancel`, {
      method: 'POST',
      headers: {
        Authorization: `Key ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });

    console.log('CANCEL', paymentId, r.status);

    const text = await r.text().catch(() => '');
    let data: any = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { raw: text };
    }

    return res.status(200).json({
      ok: r.ok,
      piStatus: r.status,
      success: true,
      cancelled: true,
      paymentId,
      error: r.ok ? null : data?.error || `Pi API error ${r.status}`,
      details: data,
    });
  } catch (e: any) {
    console.error('CANCEL EXCEPTION', e?.message || e);
    return res.status(500).json({ ok: false, piStatus: 500, error: e?.message || 'Cancel failed', details: null });
  }
}
