import fs from 'fs';
import path from 'path';

const DEFAULT_PI_APP_ID = 'piappstudio-QVT1FNbDcNvVGzNMN-1f2LWG9MHQ5pUr';
const APPROVE_TIMEOUT_MS = 4000;

const SERVER_CATALOG: Record<string, number> = {
  'ai-training': 2,
  'defi-yield': 2,
  'smart-contract-development': 2,
  'digital-recharge-voucher': 0.5,
  'digital-documentation-archiving': 0.5,
  'sirwise-academy-8-modules': 2,
  'defi-yield-academy-module': 1,
  'risk-management-cold-storage': 1,
  'web3-blockchain-training': 1,
  'ai-training-academy-module': 1,
  'smart-contract-academy-module': 1,
  'crypto-digital-marketing': 1,
  'ai-prompt-engineering-module-1': 1,
  'generative-ai-business-module-2': 1,
  'usa-canada-study-sop-samples': 1.5,
  'pi-network-crash-course': 1.5,
  'web3-cyber-safety': 1,
  'crypto-defi-pi-economy': 1,
  'digital-marketing-remote-work': 1,
  'capstone-showcase-certificate': 1,
  'ai-starter-tripwire': 1,
  'pi-testnet-test': 0.01,
};

function resolveCorsOrigin(originHeader: string): string {
  const origin = originHeader.trim();
  if (!origin) return '*';
  try {
    const parsed = new URL(origin);
    const host = parsed.hostname.toLowerCase();
    if (
      origin === 'https://gasv.store' ||
      origin === 'https://www.gasv.store' ||
      origin === 'https://goyestoreuwg6251.pinet.com' ||
      host.endsWith('.pinet.com') ||
      host.endsWith('.vercel.app') ||
      host === 'localhost' ||
      host === '127.0.0.1'
    ) {
      return origin;
    }
  } catch {
    return '*';
  }
  return '*';
}

async function parseJsonBody(req: any): Promise<any> {
  let body = req.body;
  if (!body && req.readable) {
    try {
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      body = Buffer.concat(chunks).toString('utf8');
    } catch {
      body = {};
    }
  }
  if (Buffer.isBuffer(body)) body = body.toString('utf8');
  if (typeof body === 'string') {
    try {
      return JSON.parse(body || '{}');
    } catch {
      return {};
    }
  }
  return body || {};
}

function validateCatalogAmount(productId: string, piAmount: unknown): { valid: boolean; expected: number | null; error?: string } {
  if (!Object.prototype.hasOwnProperty.call(SERVER_CATALOG, productId)) {
    return { valid: false, expected: null, error: `Unknown product "${productId}"` };
  }
  const expected = SERVER_CATALOG[productId];
  const actual = Number(piAmount);
  if (!Number.isFinite(actual) || Math.abs(actual - expected) > 0.00001) {
    return { valid: false, expected, error: `Amount mismatch: expected ${expected} Pi, got ${actual}` };
  }
  return { valid: true, expected };
}

function resolvePdfFile(productId: string): { filename: string; fullPath: string } | null {
  if (!Object.prototype.hasOwnProperty.call(SERVER_CATALOG, productId)) return null;
  const safeId = productId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeId || safeId !== productId) return null;
  const downloadsDir = path.resolve(process.cwd(), 'public', 'downloads');
  const candidate = path.resolve(downloadsDir, `${safeId}.pdf`);
  if (!candidate.startsWith(downloadsDir + path.sep) || !fs.existsSync(candidate)) {
    return null;
  }
  return { filename: `${safeId}.pdf`, fullPath: candidate };
}

async function verifyPaymentWithPi(paymentId: string, apiKey: string): Promise<{ ok: boolean; status: number; data: any }> {
  const res = await fetch(`https://api.minepi.com/v2/payments/${encodeURIComponent(paymentId)}`, {
    method: 'GET',
    headers: { Authorization: `Key ${apiKey}` },
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export default async function handler(req: any, res: any) {
  const allowOrigin = resolveCorsOrigin(String(req.headers?.origin || ''));
  res.setHeader('Access-Control-Allow-Origin', allowOrigin);
  if (allowOrigin !== '*') {
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const apiKey = (process.env.PI_API_KEY || '').trim().replace(/^['"]|['"]$/g, '');
  const appId = (process.env.PI_APP_ID || DEFAULT_PI_APP_ID).trim();

  const url = new URL(req.url || '/', 'https://gasv.store');
  const body = req.method === 'GET' ? {} : await parseJsonBody(req);
  const action = String(url.searchParams.get('action') || body?.action || 'health').toLowerCase();

  if (action === 'forbidden') {
    return res
      .status(403)
      .setHeader('Content-Type', 'text/plain; charset=utf-8')
      .send('Forbidden: Verified Pi receipt required via /api/pi?action=download');
  }

  if (req.method === 'GET' && action === 'health') {
    return res.status(200).json({
      ok: true,
      success: true,
      hasKey: Boolean(apiKey),
      keyPrefix: apiKey ? apiKey.slice(0, 8) : '',
      piServerKeyConfigured: Boolean(apiKey),
      appId,
      sandbox: true,
      environment: 'testnet',
      functions: 1,
    });
  }

  if (!apiKey) {
    return res.status(500).json({ ok: false, error: 'PI_API_KEY MISSING IN VERCEL' });
  }

  if (action === 'download' && (req.method === 'GET' || req.method === 'POST')) {
    const paymentId = String(url.searchParams.get('paymentId') || body?.paymentId || '').trim();
    const productId = String(url.searchParams.get('productId') || body?.productId || '').trim();

    if (!paymentId || !productId) {
      return res.status(403).json({ ok: false, error: 'Forbidden: paymentId and productId required' });
    }

    const pdfTarget = resolvePdfFile(productId);
    if (!pdfTarget) {
      return res.status(404).json({ ok: false, error: 'Deliverable not found' });
    }

    try {
      const check = await verifyPaymentWithPi(paymentId, apiKey);
      if (!check.ok) {
        return res.status(403).json({ ok: false, piStatus: check.status, error: 'Forbidden: Pi receipt verification failed' });
      }

      const pData = check.data || {};
      const isCompleted = pData?.status?.developer_completed === true;
      const isCancelled = pData?.status?.cancelled === true;
      const hasTx = Boolean(pData?.transaction?.txid) && pData?.transaction?.verified !== false;
      const receiptProductId = String(pData?.metadata?.productId || '').trim();
      const amountCheck = validateCatalogAmount(productId, pData?.amount);

      if (!isCompleted || isCancelled || !hasTx || receiptProductId !== productId || !amountCheck.valid) {
        return res.status(403).json({
          ok: false,
          error: 'Forbidden: Receipt incomplete, cancelled, or product/amount mismatch',
        });
      }

      const pdfBuffer = fs.readFileSync(pdfTarget.fullPath);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${pdfTarget.filename}"`);
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).send(pdfBuffer);
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Download verification error' });
    }
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const paymentId = String(body?.paymentId || body?.payment_id || '').trim();
  if (!paymentId) {
    return res.status(400).json({ ok: false, error: 'paymentId missing' });
  }

  if (!['approve', 'complete', 'cancel'].includes(action)) {
    return res.status(400).json({ ok: false, error: 'invalid action' });
  }

  const txid = String(body?.txid || body?.txId || '').trim();
  if (action === 'complete' && !txid) {
    return res.status(400).json({ ok: false, error: 'txid missing' });
  }

  const requestedProductId = String(body?.productId || body?.metadata?.productId || '').trim();
  if (action === 'approve' && requestedProductId && !Object.prototype.hasOwnProperty.call(SERVER_CATALOG, requestedProductId)) {
    return res.status(400).json({ ok: false, error: `Unknown product "${requestedProductId}"` });
  }

  console.log('PI', action, paymentId, 'keyExists', Boolean(apiKey), 'origin', req.headers?.origin || 'none');

  try {
    const controller = action === 'approve' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), APPROVE_TIMEOUT_MS) : null;

    let r: Response;
    try {
      r = await fetch(`https://api.minepi.com/v2/payments/${encodeURIComponent(paymentId)}/${action}`, {
        method: 'POST',
        headers: {
          Authorization: `Key ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(action === 'complete' ? { txid } : {}),
        ...(controller ? { signal: controller.signal } : {}),
      });
    } finally {
      if (timer) clearTimeout(timer);
    }

    const data: any = await r.json().catch(() => ({}));
    const alreadyDone =
      (action === 'approve' && (data?.error === 'already_approved' || data?.status?.developer_approved === true)) ||
      (action === 'complete' && (data?.error === 'already_completed' || data?.status?.developer_completed === true)) ||
      (action === 'cancel' && (data?.error === 'already_cancelled' || data?.status?.cancelled === true));

    if (!r.ok && !alreadyDone) {
      return res.status(r.status).json({
        ok: false,
        piStatus: r.status,
        error: data?.error_message || data?.error?.message || data?.error || `Pi ${action} failed`,
      });
    }

    if (action === 'complete') {
      const verification = await verifyPaymentWithPi(paymentId, apiKey);
      if (!verification.ok) {
        return res.status(403).json({
          ok: false,
          piStatus: verification.status,
          error: 'Payment completion could not be verified with Pi Network API',
        });
      }

      const vData = verification.data || {};
      const isCompleted = vData?.status?.developer_completed === true;
      const isCancelled = vData?.status?.cancelled === true;
      const verifiedTxid = String(vData?.transaction?.txid || '').trim();
      const verifiedProductId = String(vData?.metadata?.productId || requestedProductId).trim();
      const amountCheck = validateCatalogAmount(verifiedProductId, vData?.amount);

      if (!isCompleted || isCancelled || !verifiedTxid || verifiedTxid !== txid || !amountCheck.valid) {
        return res.status(403).json({
          ok: false,
          error: amountCheck.error || 'Payment verification mismatch (status, txid, or amount)',
        });
      }

      return res.status(200).json({
        ok: true,
        success: true,
        verified: true,
        action: 'complete',
        paymentId,
        txid: verifiedTxid,
        productId: verifiedProductId,
        amount: vData?.amount,
      });
    }

    return res.status(200).json({
      ok: true,
      success: true,
      action,
      paymentId,
    });
  } catch (err: any) {
    const isAbort = err?.name === 'AbortError';
    return res.status(isAbort ? 504 : 500).json({
      ok: false,
      error: isAbort ? 'Pi approve timed out (<4.2s)' : err?.message || `Pi ${action} failed`,
    });
  }
}
