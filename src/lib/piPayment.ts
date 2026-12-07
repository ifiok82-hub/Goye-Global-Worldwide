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

let isSessionAuthenticated = false;

export function resetPiSession() {
  isSessionAuthenticated = false;
  try {
    localStorage.removeItem('gasv_verified');
  } catch {}
}

async function handleIncompletePayment(pay: any) {
  const paymentId = pay?.identifier || pay?.paymentId;
  if (!paymentId) return;
  try {
    if (pay?.transaction?.txid) {
      await fetch(`${API}?action=complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentId,
          txid: pay.transaction.txid,
          productId: pay?.metadata?.productId,
        }),
      });
    } else {
      await fetch(`${API}?action=cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentId }),
      });
    }
  } catch {
    // non-fatal cleanup
  }
}

export function initPiSdk() {
  // Warm Vercel serverless function on page load so approve never hits cold start
  fetch(`${API}?action=health`).catch(() => {});

  const Pi = (window as any).Pi;
  if (!Pi) return false;
  try {
    console.log('PI INIT ON', window.location.hostname);
    Pi.init({ version: '2.0', sandbox: true });
    return true;
  } catch {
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

  const authTimer = setTimeout(() => {
    setBusy(false);
    setMsg('Pi did not respond in 8s. Tap LOCK again.');
  }, 8000);

  try {
    const Pi = (window as any).Pi;
    if (!Pi) {
      setMsg('Open https://gasv.store inside Pi Browser, not Chrome.');
      return;
    }
    try {
      Pi.init({ version: '2.0', sandbox: true });
    } catch {}

    const auth: any = await Promise.race([
      Pi.authenticate(['username', 'payments'], handleIncompletePayment),
      new Promise((_, rej) =>
        setTimeout(() => rej(new Error('Auth timed out - Pi did not show Allow popup. Tap again.')), 5000)
      ),
    ]);

    if (!auth?.accessToken) {
      setMsg('Login cancelled. Tap again.');
      return;
    }
    isSessionAuthenticated = true;
    try {
      localStorage.setItem('gasv_verified', 'true');
    } catch {}
    onVerified();
    setMsg('✅ Pi Verified Testnet session ready.');
  } catch (e: any) {
    setMsg(e?.message || 'Auth timed out. Tap again.');
  } finally {
    clearTimeout(authTimer);
    setBusy(false);
  }
}

export async function verifyAdminWithPi(setMsg: (v: string) => void): Promise<boolean> {
  const Pi = (window as any).Pi;
  if (!Pi) {
    setMsg('Open in Pi Browser to verify admin session.');
    return false;
  }
  try {
    try {
      Pi.init({ version: '2.0', sandbox: true });
    } catch {}
    const auth: any = await Promise.race([
      Pi.authenticate(['username', 'payments'], handleIncompletePayment),
      new Promise((_, rej) => setTimeout(() => rej(new Error('Admin verification timed out.')), 8000)),
    ]);
    const normalized = String(auth?.user?.username || '').replace(/^@/, '').trim().toLowerCase();
    if (normalized === 'ifiok1967') {
      isSessionAuthenticated = true;
      try {
        localStorage.setItem('gasv_verified', 'true');
      } catch {}
      setMsg('Admin Testnet verification unlocked.');
      return true;
    }
    setMsg('Authorized Pi admin account required.');
    return false;
  } catch (e: any) {
    setMsg(e?.message || 'Admin verification cancelled.');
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

  // Only guards against Pi.authenticate / wallet opening hang — cleared as soon as Wallet opens
  let preWalletTimer: ReturnType<typeof setTimeout> | null = setTimeout(() => {
    setBusy(false);
    setMsg('Pi did not respond in 8s. Tap LOCK again.');
  }, 8000);

  let walletSafetyTimer: ReturnType<typeof setTimeout> | null = null;

  const clearTimers = () => {
    if (preWalletTimer) {
      clearTimeout(preWalletTimer);
      preWalletTimer = null;
    }
    if (walletSafetyTimer) {
      clearTimeout(walletSafetyTimer);
      walletSafetyTimer = null;
    }
  };

  try {
    const Pi = (window as any).Pi;
    if (!Pi) {
      setMsg('Open https://gasv.store inside Pi Browser, not Chrome.');
      clearTimers();
      setBusy(false);
      return;
    }

    try {
      Pi.init({ version: '2.0', sandbox: true });
    } catch {}

    // POPUP 1 - AUTH: Skip immediately if already authenticated in this session
    if (!isSessionAuthenticated) {
      let auth: any = null;
      try {
        auth = await Promise.race([
          Pi.authenticate(['username', 'payments'], handleIncompletePayment),
          new Promise((_, rej) =>
            setTimeout(() => rej(new Error('Auth timed out - Pi did not show Allow popup. Tap again.')), 5000)
          ),
        ]);
      } catch (e: any) {
        setMsg(e?.message || 'Auth timed out. Tap again.');
        clearTimers();
        setBusy(false);
        return;
      }

      if (!auth?.accessToken) {
        setMsg('Login cancelled. Tap again.');
        clearTimers();
        setBusy(false);
        return;
      }
      isSessionAuthenticated = true;
    }

    // POPUP 2 - PAYMENT: Call Pi.createPayment immediately with ZERO delays between auth and payment
    await Pi.createPayment(
      {
        amount: Number(product.piPrice),
        memo: product.title,
        metadata: { productId: product.id },
      },
      {
        onReadyForServerApproval: async (paymentId: string) => {
          // Wallet opened! Cancel 8s pre-wallet timer so approve/payment is never killed
          if (preWalletTimer) {
            clearTimeout(preWalletTimer);
            preWalletTimer = null;
          }
          if (!walletSafetyTimer) {
            walletSafetyTimer = setTimeout(() => {
              setBusy(false);
            }, 60000);
          }
          const r = await fetch(`${API}?action=approve`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paymentId }),
          });
          if (!r.ok) throw new Error('Approve failed ' + r.status);
        },
        onReadyForServerCompletion: async (paymentId: string, txid: string) => {
          try {
            const r = await fetch(`${API}?action=complete`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ paymentId, txid, productId: product.id }),
            });
            const data = await r.json().catch(() => ({}));
            if (!r.ok || !data?.verified) {
              throw new Error(data?.error || 'Complete failed ' + r.status);
            }
            const receipt: PiReceipt = {
              paymentId,
              txid,
              verifiedAt: new Date().toISOString(),
            };
            try {
              localStorage.setItem('gasv_verified', 'true');
              const u = JSON.parse(localStorage.getItem('gasv_unlocked') || '{}');
              u[product.id] = true;
              localStorage.setItem('gasv_unlocked', JSON.stringify(u));
              const rMap = JSON.parse(localStorage.getItem('gasv_receipts') || '{}');
              rMap[product.id] = receipt;
              localStorage.setItem('gasv_receipts', JSON.stringify(rMap));
            } catch {}
            if (onUnlocked) {
              onUnlocked(product.id, receipt);
            }
            setMsg(`✅ Unlocked: ${product.title}`);
          } finally {
            clearTimers();
            setBusy(false);
          }
        },
        onCancel: async (paymentId: string) => {
          clearTimers();
          setBusy(false);
          setMsg('Payment cancelled. Tap again.');
          fetch(`${API}?action=cancel`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paymentId }),
          }).catch(() => {});
        },
        onError: (e: any) => {
          clearTimers();
          setBusy(false);
          const msgText = e?.message || JSON.stringify(e);
          if (String(msgText).toLowerCase().includes('authenticate')) {
            isSessionAuthenticated = false;
          }
          setMsg('Payment error: ' + msgText + ' - Tap again.');
        },
      }
    );
  } catch (e: any) {
    clearTimers();
    setBusy(false);
    setMsg('Error: ' + (e?.message || String(e)) + ' - Tap again.');
  }
}

export async function downloadVerifiedGuide(
  productId: string,
  paymentId: string,
  setDownloading: (v: boolean) => void,
  setMsg: (msg: string) => void
) {
  if (!paymentId) {
    setMsg('Verified Pi receipt required before downloading.');
    return;
  }
  setDownloading(true);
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
    setDownloading(false);
  }
}
