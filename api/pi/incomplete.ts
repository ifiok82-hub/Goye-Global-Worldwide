// Vercel Serverless Function: POST /api/pi/incomplete
// Handles incomplete Pi payments found by onIncompletePaymentFound callback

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
  if (res && typeof res.setHeader === 'function') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
  if (req.method === 'OPTIONS') {
    return res && typeof res.status === 'function'
      ? res.status(200).end()
      : new Response(null, { status: 200 });
  }

  const apiKey = (process.env.PI_NETWORK_API_KEY || process.env.PI_API_KEY || '')
    .trim()
    .replace(/^['"]|['"]$/g, '');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const body = await parseBody(req);
    const payment = body.payment || body;
    const paymentId = payment.identifier || payment.paymentId || payment.id;
    const txid = payment.transaction?.txid || payment.txid;

    console.log('INCOMPLETE HIT', paymentId, { hasTxid: !!txid, status: payment.status });

    if (!apiKey) {
      return res.status(500).json({ error: 'PI_API_KEY missing in server environment' });
    }

    let action = 'none';
    if (paymentId) {
      if (txid && !payment.status?.developer_completed) {
        action = 'complete';
        const r = await fetch(`https://api.minepi.com/v2/payments/${encodeURIComponent(paymentId)}/complete`, {
          method: 'POST',
          headers: {
            Authorization: `Key ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ txid }),
        });
        console.log('Incomplete complete status:', paymentId, r.status);
      } else if (!payment.status?.developer_completed && !payment.status?.cancelled) {
        action = 'cancel';
        const r = await fetch(`https://api.minepi.com/v2/payments/${encodeURIComponent(paymentId)}/cancel`, {
          method: 'POST',
          headers: {
            Authorization: `Key ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({}),
        });
        console.log('Incomplete cancel status:', paymentId, r.status);
      }
    }

    return res.status(200).json({ handled: true, action, paymentId });
  } catch (err: any) {
    console.error('Error handling incomplete payment:', err);
    return res.status(500).json({ handled: false, error: err?.message });
  }
}
