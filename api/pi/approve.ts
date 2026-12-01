import { getServerCatalogPrice, validateServerPaymentAmount } from './_catalog';

const DEFAULT_PI_APP_ID = 'piappstudio-QVT1FNbDcNvVGzNMN-1f2LWG9MHQ5pUr';
const APPROVE_TIMEOUT_MS = 4000; // < 4.2s requirement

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
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const apiKey = (process.env.PI_NETWORK_API_KEY || process.env.PI_API_KEY || '')
    .trim()
    .replace(/^['"]|['"]$/g, '');
  const appId = (process.env.PI_APP_ID || DEFAULT_PI_APP_ID).trim();

  if (req.method === 'GET') {
    res.setHeader('Content-Type', 'application/json');
    return res.status(200).json({
      ok: true,
      hasKey: !!apiKey,
      appId,
      sandbox: true,
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, piStatus: 405, error: 'Method not allowed', details: null });
  }

  if (!apiKey) {
    return res.status(500).json({
      ok: false,
      piStatus: 500,
      error: 'PI_API_KEY / PI_NETWORK_API_KEY missing in server environment',
      details: null,
    });
  }

  try {
    const body = await parseBody(req);
    const paymentId = body.paymentId || body.payment_id || body.id;
    const requestedProductId = body.productId || body?.metadata?.productId;

    if (!paymentId || typeof paymentId !== 'string') {
      return res.status(400).json({ ok: false, piStatus: 400, error: 'Missing paymentId', details: null });
    }

    if (requestedProductId && getServerCatalogPrice(requestedProductId) === null) {
      return res.status(400).json({
        ok: false,
        piStatus: 400,
        error: `Unknown product "${requestedProductId}" in server catalog`,
        details: { productId: requestedProductId },
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), APPROVE_TIMEOUT_MS);

    let r: Response;
    try {
      // First await: direct POST to Pi approve endpoint (no pre-GET before approve)
      r = await fetch(`https://api.minepi.com/v2/payments/${encodeURIComponent(paymentId)}/approve`, {
        method: 'POST',
        headers: {
          Authorization: `Key ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    const text = await r.text().catch(() => '');
    let data: any = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { raw: text };
    }

    console.log('APPROVE', paymentId, r.status);

    const alreadyApproved = data?.error === 'already_approved' || data?.status?.developer_approved === true;
    if (!r.ok && !alreadyApproved) {
      return res.status(r.status).json({
        ok: false,
        piStatus: r.status,
        error: data?.error_message || data?.error || data?.message || `Pi API error ${r.status}`,
        details: data,
      });
    }

    // Validate authoritative Pi amount against server product catalog (do NOT trust frontend amount)
    const authoritativeProductId = data?.metadata?.productId || requestedProductId;
    if (authoritativeProductId || data?.amount !== undefined) {
      const check = validateServerPaymentAmount(authoritativeProductId, data?.amount);
      if (!check.valid) {
        fetch(`https://api.minepi.com/v2/payments/${encodeURIComponent(paymentId)}/cancel`, {
          method: 'POST',
          headers: {
            Authorization: `Key ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({}),
        }).catch(() => {});

        return res.status(400).json({
          ok: false,
          piStatus: r.status,
          error: check.error,
          details: { expected: check.expected, actual: check.actual, productId: authoritativeProductId },
        });
      }
    }

    return res.status(200).json({
      ok: true,
      approved: true,
      success: true,
      piStatus: r.status,
      paymentId,
      error: null,
      details: data,
    });
  } catch (e: any) {
    const isAbort = e?.name === 'AbortError';
    console.error('APPROVE EXCEPTION', e?.message || e);
    return res.status(isAbort ? 504 : 500).json({
      ok: false,
      piStatus: isAbort ? 504 : 500,
      error: isAbort ? 'Pi approve request timed out (<4.2s)' : e?.message || 'Approve failed',
      details: null,
    });
  }
}
