import fs from 'fs';
import path from 'path';

// Single Vercel Serverless Function (/api/pi.ts) handling all Pi Testnet actions via ?action=

const DEFAULT_PI_APP_ID = 'piappstudio-QVT1FNbDcNvVGzNMN-1f2LWG9MHQ5pUr';
const APPROVE_TIMEOUT_MS = 4000; // Strictly < 4.2s
const GIG_ESCROW_RATE = 0.08;

function applyGigEscrow(basePi: number): number {
  const safeBase = Number(basePi);
  if (!Number.isFinite(safeBase) || safeBase <= 0) return 1.08;
  return Number((safeBase * (1 + GIG_ESCROW_RATE)).toFixed(7));
}

const SERVER_PRODUCT_CATALOG: Record<string, number> = {
  test: 1.0,
  'pi-test': 1.0,
  'footer-pi-test': 1.0,
  'pi-testnet-test': 0.01,
  'goye-digital-product': 2,
  product: 2,
  certificate: 0.3,
  boost: 0.2,
  circle: 0.5,
  care: 0.5,
  card: 0.2,
  gig: applyGigEscrow(1.0),
  'gig-basic': applyGigEscrow(1.0),
  'gig-standard': applyGigEscrow(2.0),
  'gig-pro': applyGigEscrow(5.0),
  'gig-enterprise': applyGigEscrow(10.0),
  'ai-starter-tripwire': 1,
  'ai-starter-tripwire-pass': 1,
  academy_bundle: 2,
  'sirwise-academy-full': 2,
  'academy-mod-1': 1,
  'academy-mod-2': 1,
  'academy-mod-4': 1,
  'digital-documentation-archiving': 0.5,
  'dubai-esim-1gb': 0.5,
  'dubai-esim-unlimited': 1.5,
  'esim-global': 0.5,
  'esim-global-5gb': 1,
  'esim-usa-5gb': 1,
  'esim-uk-5gb': 1,
  'esim-canada-5gb': 1,
  'esim-europe-10gb': 1.5,
  'esim-asia-5gb': 1,
  'esim-france-10gb': 1,
  'esim-germany-10gb': 1,
  'esim-japan-1gb': 0.5,
  'esim-turkey-1gb': 0.5,
  'esim-saudi-3gb': 1,
  'esim-south-africa-5gb': 1,
  'web3-starter-toolkit': 1,
  '1000-prompts': 1,
  'gpt-master-pack': 1,
  '5min-ai-prompt-blueprint': 1,
  'canva-church-flyers': 1,
  'canva-luxury-logos': 1,
  'digital-nomad-kit': 1.5,
  'canada-lmia': 2,
  'uk-care-pathway': 3,
  'japa-relocation-package': 3,
  'uk-cv-pack-pro': 1.5,
  'usa-canada-sop-samples': 1.5,
  'pi-network': 1.5,
  'uiux-web-dev-training': 1,
  'digital-recharge-voucher-systems': 0.5,
  'sirwise-certification-programs': 2,
  'defi-yield-farming': 1,
  'risk-management-cold-storage': 1,
  'digital-branding-epassport': 0.5,
  'smart-contract-development': 1,
  'crypto-digital-marketing': 1,
  'web3-blockchain-training': 1,
  'ai-training-solutions': 1,
  'graphic-design-creativity': 0.5,
  'digital-id-card-design': 0.5,
  websites: 2,
  'web-apps': 2,
  'ai-assistants': 2,
  automation: 2,
  whatsapp: 2,
  'digital-marketing': 2,
  seo: 2,
  branding: 2,
};

function isAllowedOrigin(origin: string): boolean {
  if (!origin) return false;
  try {
    const u = new URL(origin);
    const host = u.hostname.toLowerCase();
    return (
      origin === 'https://goyestoreuwg6251.pinet.com' ||
      origin === 'https://gasv.store' ||
      origin === 'https://www.gasv.store' ||
      host.endsWith('.pinet.com') ||
      host.endsWith('.vercel.app') ||
      host.endsWith('.run.app') ||
      host.endsWith('.cloudworkstations.dev') ||
      host === 'localhost' ||
      host === '127.0.0.1'
    );
  } catch {
    return false;
  }
}

function applyCorsHeaders(req: any, res: any) {
  const origin = String(req.headers?.origin || '').trim();
  if (isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else {
    res.setHeader('Access-Control-Allow-Origin', 'https://gasv.store');
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

function getCatalogPrice(productId?: string | null): number | null {
  if (!productId || typeof productId !== 'string') return null;
  const key = productId.trim();
  if (Object.prototype.hasOwnProperty.call(SERVER_PRODUCT_CATALOG, key)) {
    return SERVER_PRODUCT_CATALOG[key];
  }
  if (key.startsWith('gig:')) {
    const baseId = key.slice(4);
    if (Object.prototype.hasOwnProperty.call(SERVER_PRODUCT_CATALOG, baseId)) {
      return applyGigEscrow(SERVER_PRODUCT_CATALOG[baseId]);
    }
  }
  return null;
}

function validateAmount(productId: string | undefined | null, piAmount: unknown) {
  const expected = getCatalogPrice(productId);
  if (expected === null) {
    return {
      valid: false,
      expected: null,
      actual: Number.isFinite(Number(piAmount)) ? Number(piAmount) : null,
      error: `Unknown product "${productId || ''}" in server catalog`,
    };
  }
  const actual = Number(piAmount);
  if (!Number.isFinite(actual) || actual <= 0) {
    return { valid: false, expected, actual: null, error: 'Invalid payment amount returned from Pi API' };
  }
  if (Math.abs(actual - expected) > 0.00001) {
    return {
      valid: false,
      expected,
      actual,
      error: `Amount mismatch for ${productId}: expected ${expected} Pi, got ${actual} Pi`,
    };
  }
  return { valid: true, expected, actual, error: null };
}

const ACADEMY_BUNDLE_IDS = new Set([
  'academy_bundle',
  'sirwise-academy-full',
  'sirwise-certification-programs',
  'academy-mod-1',
  'academy-mod-2',
  'academy-mod-4',
]);

const STARTER_ALIAS_IDS = new Set(['ai-starter-tripwire', 'ai-starter-tripwire-pass']);

function isAuthorizedProductMatch(receiptProductId: string | undefined, requestedProductId: string): boolean {
  if (!receiptProductId) return true;
  if (receiptProductId === requestedProductId) return true;
  if (STARTER_ALIAS_IDS.has(receiptProductId) && STARTER_ALIAS_IDS.has(requestedProductId)) return true;
  if (
    ['academy_bundle', 'sirwise-academy-full', 'sirwise-certification-programs'].includes(receiptProductId) &&
    ACADEMY_BUNDLE_IDS.has(requestedProductId)
  ) {
    return true;
  }
  return false;
}

function resolveProtectedPdfPath(productId: string): { filename: string; fullPath: string } | null {
  const cleanId = productId.startsWith('gig:') ? productId.slice(4) : productId;
  if (getCatalogPrice(productId) === null && getCatalogPrice(cleanId) === null) {
    return null;
  }
  const safeId = cleanId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeId || safeId !== cleanId) return null;

  const baseDir = path.resolve(process.cwd(), 'public', 'downloads');
  const candidate = path.resolve(baseDir, `${safeId}.pdf`);
  if (!candidate.startsWith(baseDir + path.sep)) {
    return null;
  }
  if (!fs.existsSync(candidate)) {
    return null;
  }
  return { filename: `${safeId}.pdf`, fullPath: candidate };
}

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

export default async function handler(req: any, res: any) {
  applyCorsHeaders(req, res);
  if (req.method === 'OPTIONS') return res.status(200).end();

  const apiKey = (process.env.PI_API_KEY || process.env.PI_NETWORK_API_KEY || '')
    .trim()
    .replace(/^['"]|['"]$/g, '');
  const appId = (process.env.PI_APP_ID || DEFAULT_PI_APP_ID).trim();

  const url = new URL(req.url || '/', 'https://gasv.store');
  const body = req.method === 'GET' ? {} : await parseBody(req);
  const action = (url.searchParams.get('action') || body?.action || 'health').toLowerCase();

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
      hasKey: !!apiKey,
      piServerKeyConfigured: !!apiKey,
      environment: 'testnet',
      appId,
      sandbox: true,
      functions: 1,
    });
  }

  if (!apiKey) {
    return res.status(500).json({
      ok: false,
      piStatus: 500,
      error: 'PI_API_KEY MISSING IN VERCEL',
      details: null,
    });
  }

  if (action === 'download' && (req.method === 'GET' || req.method === 'POST')) {
    const paymentId = String(url.searchParams.get('paymentId') || body?.paymentId || body?.payment_id || '').trim();
    const productId = String(url.searchParams.get('productId') || body?.productId || '').trim();

    if (!paymentId || !productId) {
      return res.status(403).json({
        ok: false,
        piStatus: 403,
        error: 'Forbidden: paymentId and productId are required for download verification',
      });
    }

    const pdfTarget = resolveProtectedPdfPath(productId);
    if (!pdfTarget) {
      return res.status(404).json({ ok: false, piStatus: 404, error: 'Deliverable not found in protected catalog' });
    }

    try {
      const piRes = await fetch(`https://api.minepi.com/v2/payments/${encodeURIComponent(paymentId)}`, {
        method: 'GET',
        headers: { Authorization: `Key ${apiKey}` },
      });
      const paymentData: any = await piRes.json().catch(() => ({}));

      if (!piRes.ok) {
        return res.status(403).json({
          ok: false,
          piStatus: piRes.status,
          error: 'Forbidden: Unable to verify Pi receipt with Pi Network API',
        });
      }

      const isCompleted = paymentData?.status?.developer_completed === true;
      const isCancelled = paymentData?.status?.cancelled === true;
      const hasTx = Boolean(paymentData?.transaction?.txid) && paymentData?.transaction?.verified !== false;
      const receiptProductId = paymentData?.metadata?.productId ? String(paymentData.metadata.productId) : undefined;
      const productMatches = isAuthorizedProductMatch(receiptProductId, productId);
      const amountCheck = validateAmount(receiptProductId || productId, paymentData?.amount);

      if (!isCompleted || isCancelled || !hasTx || !productMatches || !amountCheck.valid) {
        return res.status(403).json({
          ok: false,
          piStatus: 403,
          error: 'Forbidden: Pi receipt not completed, cancelled, or product mismatch',
        });
      }

      const pdfBuffer = fs.readFileSync(pdfTarget.fullPath);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${pdfTarget.filename}"`);
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).send(pdfBuffer);
    } catch (err: any) {
      return res.status(500).json({
        ok: false,
        piStatus: 500,
        error: err?.message || 'Failed to verify Pi download receipt',
      });
    }
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, piStatus: 405, error: 'Method not allowed', details: null });
  }

  if (action === 'incomplete') {
    const payment = body.payment || body;
    const paymentId = payment?.identifier || payment?.paymentId || payment?.id;
    const txid = payment?.transaction?.txid || body.txid;

    if (!paymentId || typeof paymentId !== 'string') {
      return res.status(200).json({ ok: true, handled: false, action: 'incomplete', piStatus: 200, error: null, details: null });
    }

    try {
      const piPath = txid ? 'complete' : 'cancel';
      const r = await fetch(`https://api.minepi.com/v2/payments/${encodeURIComponent(paymentId)}/${piPath}`, {
        method: 'POST',
        headers: { Authorization: `Key ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(txid ? { txid } : {}),
      });
      const text = await r.text().catch(() => '');
      let data: any = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { raw: text };
      }
      console.log('INCOMPLETE', piPath.toUpperCase(), paymentId, r.status);
      return res.status(200).json({
        ok: true,
        handled: true,
        action: piPath,
        piStatus: r.status,
        paymentId,
        error: null,
        details: data,
      });
    } catch (e: any) {
      return res.status(200).json({ ok: false, handled: false, action: 'incomplete', piStatus: 500, error: e?.message || 'Incomplete handling error', details: null });
    }
  }

  if (action !== 'approve' && action !== 'complete' && action !== 'cancel') {
    return res.status(400).json({ ok: false, piStatus: 400, error: 'Invalid action', details: null });
  }

  const paymentId = body.paymentId || body.payment_id || body.id;
  if (!paymentId || typeof paymentId !== 'string') {
    return res.status(400).json({ ok: false, piStatus: 400, error: 'Missing paymentId', details: null });
  }

  const requestedProductId = body.productId || body?.metadata?.productId;
  if (action === 'approve' && requestedProductId && getCatalogPrice(requestedProductId) === null) {
    return res.status(400).json({
      ok: false,
      piStatus: 400,
      error: `Unknown product "${requestedProductId}" in server catalog`,
      details: { productId: requestedProductId },
    });
  }

  const txid = body.txid || body.txId || body.transactionId;
  if (action === 'complete' && !txid) {
    return res.status(400).json({ ok: false, piStatus: 400, error: 'Missing txid', details: null });
  }

  if (action === 'approve') {
    console.log('APPROVE START', paymentId, 'KEY EXISTS?', !!apiKey, 'Origin:', req.headers?.origin || 'none');
  }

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

    const text = await r.text().catch(() => '');
    let data: any = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { raw: text };
    }

    console.log(action.toUpperCase(), paymentId, r.status);

    const alreadyDone =
      (action === 'approve' && (data?.error === 'already_approved' || data?.status?.developer_approved === true)) ||
      (action === 'complete' && (data?.error === 'already_completed' || data?.status?.developer_completed === true)) ||
      (action === 'cancel' && (data?.error === 'already_cancelled' || data?.status?.cancelled === true));

    if (!r.ok && !alreadyDone) {
      return res.status(r.status).json({
        ok: false,
        piStatus: r.status,
        error: data?.error_message || data?.error?.message || data?.error || data?.message || `Pi ${action} failed`,
        details: data,
      });
    }

    if (action === 'approve' || action === 'complete') {
      const authoritativeProductId = data?.metadata?.productId || requestedProductId;
      if (authoritativeProductId && data?.amount !== undefined) {
        const check = validateAmount(authoritativeProductId, data?.amount);
        if (!check.valid) {
          if (action === 'approve') {
            fetch(`https://api.minepi.com/v2/payments/${encodeURIComponent(paymentId)}/cancel`, {
              method: 'POST',
              headers: { Authorization: `Key ${apiKey}`, 'Content-Type': 'application/json' },
              body: JSON.stringify({}),
            }).catch(() => {});
          }
          return res.status(400).json({
            ok: false,
            piStatus: r.status,
            error: check.error,
            details: { expected: check.expected, actual: check.actual, productId: authoritativeProductId },
          });
        }
      }
    }

    return res.status(200).json({
      ok: true,
      success: true,
      action,
      piStatus: r.status,
      paymentId,
      ...(txid ? { txid } : {}),
      error: null,
      details: data,
    });
  } catch (e: any) {
    const isAbort = e?.name === 'AbortError';
    console.error(`${action.toUpperCase()} EXCEPTION`, e?.message || e);
    return res.status(isAbort ? 504 : 500).json({
      ok: false,
      piStatus: isAbort ? 504 : 500,
      error: isAbort ? 'Pi approve request timed out (<4.2s)' : e?.message || `Pi ${action} failed`,
      details: null,
    });
  }
}
