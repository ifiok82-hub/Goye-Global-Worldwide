const API = 'https://gasv.store/api/pi';

export interface PiProduct {
  id: string;
  title: string;
  piPrice: number;
}

export interface PiReceipt {
  paymentId: string;
  txid: string;
  verifiedAt: string;
}

async function postJsonWithTimeout(
  url: string,
  payload: unknown,
  timeoutMs = 15000
): Promise<{ ok: boolean; status: number; data: any }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && data?.ok !== false, status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

async function handleIncompletePayment(pay: any) {
  const paymentId = pay?.identifier || pay?.paymentId;
  if (!paymentId) return;
  try {
    if (pay?.transaction?.txid) {
      await postJsonWithTimeout(`${API}?action=complete`, {
        paymentId,
        txid: pay.transaction.txid,
        productId: pay?.metadata?.productId,
      });
    } else {
      await postJsonWithTimeout(`${API}?action=cancel`, { paymentId });
    }
  } catch (err) {
    console.warn('Incomplete payment cleanup error:', err);
  }
}

export function initPiSdk() {
  const Pi = (window as any).Pi;
  if (!Pi) return false;
  try {
    console.log('PI INIT ON', window.location.hostname);
    Pi.init({ version: '2.0', sandbox: true });
    return true;
  } catch (err) {
    console.warn('PI INIT WARNING', err);
    return false;
  }
}

export async function signInWithPi(
  setBusy: (v: boolean) => void,
  setMsg: (v: string) => void,
  onVerified: () => void
) {
  setMsg('');
  setBusy(true);
  let settled = false;
  const timer = setTimeout(() => {
    if (!settled) {
      settled = true;
      setBusy(false);
      setMsg('Timed out after 20s. Tap again.');
    }
  }, 20000);

  try {
    const Pi = (window as any).Pi;
    if (!Pi) {
      setMsg('Open https://gasv.store inside Pi Browser, not Chrome.');
      return;
    }
    console.log('PI INIT ON', window.location.hostname);
    Pi.init({ version: '2.0', sandbox: true });

    const auth = await Pi.authenticate(['username', 'payments'], handleIncompletePayment);
    if (!auth?.accessToken) {
      setMsg('Login cancelled. Tap again.');
      return;
    }
    try {
      localStorage.setItem('gasv_verified', 'true');
    } catch {
      // ignore storage errors
    }
    onVerified();
    setMsg('✅ Pi Verified Testnet session ready.');
  } catch (e: any) {
    setMsg('Error: ' + (e?.message || String(e)) + ' - Tap again.');
  } finally {
    settled = true;
    clearTimeout(timer);
    setBusy(false);
  }
}

export async function verifyAdminWithPi(
  setMsg: (v: string) => void
): Promise<boolean> {
  const Pi = (window as any).Pi;
  if (!Pi) {
    setMsg('Open in Pi Browser to verify admin session.');
    return false;
  }
  try {
    console.log('PI INIT ON', window.location.hostname);
    Pi.init({ version: '2.0', sandbox: true });
    const auth = await Pi.authenticate(['username', 'payments'], handleIncompletePayment);
    const normalized = String(auth?.user?.username || '').replace(/^@/, '').trim().toLowerCase();
    if (normalized === 'ifiok1967') {
      try {
        localStorage.setItem('gasv_verified', 'true');
      } catch {
        // ignore
      }
      setMsg('Admin Testnet verification unlocked.');
      return true;
    }
    setMsg('Authorized Pi admin account required.');
    return false;
  } catch {
    setMsg('Admin verification cancelled.');
    return false;
  }
}

export async function startPiPayment(
  product: PiProduct,
  setBusy: (v: boolean) => void,
  setMsg: (v: string) => void,
  onUnlocked?: (productId: string, receipt: PiReceipt) => void
) {
  setMsg('');
  setBusy(true);
  let settled = false;

  const timer = setTimeout(() => {
    if (!settled) {
      settled = true;
      setBusy(false);
      setMsg('Timed out after 20s. Tap again.');
    }
  }, 20000);

  try {
    const Pi = (window as any).Pi;
    if (!Pi) {
      setMsg('Open https://gasv.store inside Pi Browser, not Chrome.');
      return;
    }

    console.log('PI INIT ON', window.location.hostname);
    Pi.init({ version: '2.0', sandbox: true });

    // POPUP 1 - PI AUTH
    const auth = await Pi.authenticate(['username', 'payments'], handleIncompletePayment);
    if (!auth?.accessToken) {
      setMsg('Login cancelled. Tap again.');
      return;
    }
    try {
      localStorage.setItem('gasv_verified', 'true');
    } catch {
      // ignore storage errors
    }

    // POPUP 2 - PI PAYMENT
    await new Promise<void>((resolve, reject) => {
      let done = false;
      const finishResolve = () => {
        if (!done) {
          done = true;
          resolve();
        }
      };
      const finishReject = (err: unknown) => {
        if (!done) {
          done = true;
          reject(err);
        }
      };

      try {
        Pi.createPayment(
          {
            amount: Number(product.piPrice),
            memo: product.title,
            metadata: { productId: product.id },
          },
          {
            onReadyForServerApproval: async (paymentId: string) => {
              const res = await postJsonWithTimeout(`${API}?action=approve`, {
                paymentId,
                productId: product.id,
              });
              if (!res.ok) {
                throw new Error(res.data?.error || `Approve failed ${res.status}`);
              }
            },
            onReadyForServerCompletion: async (paymentId: string, txid: string) => {
              try {
                const res = await postJsonWithTimeout(`${API}?action=complete`, {
                  paymentId,
                  txid,
                  productId: product.id,
                });
                if (!res.ok || !res.data?.verified) {
                  throw new Error(res.data?.error || `Complete failed ${res.status}`);
                }
                const receipt: PiReceipt = {
                  paymentId,
                  txid,
                  verifiedAt: new Date().toISOString(),
                };
                try {
                  const u = JSON.parse(localStorage.getItem('gasv_unlocked') || '{}');
                  u[product.id] = true;
                  localStorage.setItem('gasv_unlocked', JSON.stringify(u));
                  const rMap = JSON.parse(localStorage.getItem('gasv_receipts') || '{}');
                  rMap[product.id] = receipt;
                  localStorage.setItem('gasv_receipts', JSON.stringify(rMap));
                } catch {
                  // ignore storage errors
                }
                if (onUnlocked) {
                  onUnlocked(product.id, receipt);
                }
                setMsg(`✅ Unlocked: ${product.title}`);
                finishResolve();
              } catch (err) {
                finishReject(err);
                throw err;
              }
            },
            onCancel: async (paymentId: string) => {
              await postJsonWithTimeout(`${API}?action=cancel`, { paymentId }).catch(() => {});
              setMsg('Payment cancelled. Tap again.');
              finishResolve();
            },
            onError: (e: any) => {
              const reason = e?.message || (typeof e === 'string' ? e : 'Pi payment failed');
              setMsg(`Payment error: ${reason} - Tap again.`);
              finishReject(e);
            },
          }
        );
      } catch (syncErr) {
        finishReject(syncErr);
      }
    });
  } catch (e: any) {
    setMsg('Error: ' + (e?.message || String(e)) + ' - Tap again.');
  } finally {
    settled = true;
    clearTimeout(timer);
    setBusy(false);
  }
}

export async function downloadVerifiedGuide(
  productId: string,
  paymentId: string,
  setDownloadingId: (id: string) => void,
  setMsg: (msg: string) => void
) {
  if (!paymentId) {
    setMsg('Verified Pi receipt required before downloading.');
    return;
  }
  setDownloadingId(productId);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(`${API}?action=download`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentId, productId }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData?.error || `Download rejected (${res.status})`);
    }
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = `${productId}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 3000);
  } catch (err: any) {
    setMsg(`Download error: ${err?.message || 'Verification failed'} - Tap again.`);
  } finally {
    clearTimeout(timer);
    setDownloadingId('');
  }
}
