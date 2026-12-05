import {
  PI_APP_ID,
  authenticatePiWithTimeout,
  ensurePiInit,
  getPiApiUrl,
  handleIncompletePiPayment,
  hasLivePiPaymentsSession,
  isEmbeddedInPiHost,
  waitForIncompletePayments,
  waitForPiSdk,
} from './piAuth';
import { getServerCatalogPrice } from './piCatalog';
import { recordPurchase } from './purchases';

export const API_BASE = 'https://gasv.store';

export interface PiPaymentProduct {
  id: string;
  title: string;
  piPrice: number;
}

export interface PiPaymentLifecycleOptions {
  onCancel?: (paymentId: string) => void;
  onError?: (error: any) => void;
}

const approvedPaymentIds = new Set<string>();
const completedPaymentIds = new Set<string>();
const APPROVE_CLIENT_TIMEOUT_MS = 4150; // Strictly < 4.2s
const CLIENT_ACTION_TIMEOUT_MS = 15000;

async function fetchWithTimeout(input: string, init: RequestInit, timeoutMs = CLIENT_ACTION_TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function clearStalePaymentIds() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('pi_payment_id');
    localStorage.removeItem('paymentId');
    localStorage.removeItem('last_payment_id');
    localStorage.removeItem('pi_active_payment_id');
    localStorage.removeItem('pi_payment_in_progress');
    sessionStorage.removeItem('pi_payment_id');
    sessionStorage.removeItem('paymentId');
    sessionStorage.removeItem('last_payment_id');
    sessionStorage.removeItem('pi_active_payment_id');
    sessionStorage.removeItem('pi_payment_in_progress');
  } catch {}
}

function captureTappedButtons(productId: string, amount: number): Map<HTMLButtonElement, string> {
  const snapshot = new Map<HTMLButtonElement, string>();
  if (typeof document === 'undefined') return snapshot;

  document.querySelectorAll('button').forEach((btn) => {
    const text = (btn.textContent || '').trim();
    const isTapped =
      text === 'TAPPED - OPENING...' ||
      btn.style.background === 'rgb(0, 255, 0)' ||
      btn.style.background === '#00ff00';

    if (isTapped) {
      const savedOrig =
        btn.dataset.origLabel ||
        (productId === 'pi-testnet-test'
          ? '🔒 Run 0.01 Pi Testnet Verification'
          : `🔒 LOCK - ${amount} Pi`);
      snapshot.set(btn, savedOrig);
    }
  });
  return snapshot;
}

function restoreTappedButtons(labelMap: Map<HTMLButtonElement, string>) {
  if (typeof document === 'undefined') return;
  labelMap.forEach((origLabel, btn) => {
    try {
      if (btn && btn.isConnected) {
        btn.style.background = '';
        btn.textContent = origLabel;
      }
    } catch {}
  });
}

function sanitizePiMemo(rawTitle: string): string {
  const cleaned = (rawTitle || '')
    .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const safe = cleaned || 'GOYE Digital Product';
  return safe.length > 100 ? safe.slice(0, 100).trim() : safe;
}

function resolveCatalogAmount(productId: string, fallbackPrice: unknown): number {
  const catalogPrice = getServerCatalogPrice(productId);
  if (catalogPrice !== null) return catalogPrice;
  const parsed = Number(fallbackPrice);
  if (Number.isFinite(parsed) && parsed > 0) {
    return Number(parsed.toFixed(7));
  }
  return 1;
}

export async function executePiPayment(
  product: PiPaymentProduct | any,
  onCompleted?: (txid?: string) => void,
  options?: PiPaymentLifecycleOptions
): Promise<boolean> {
  const productId = product?.id || 'product';
  const rawTitle = product?.title || product?.name || 'GOYE Digital Product';
  const amount = resolveCatalogAmount(productId, product?.piPrice);
  const memo = sanitizePiMemo(rawTitle);

  const tappedSnapshot = captureTappedButtons(productId, amount);
  let hintTimer: ReturnType<typeof setTimeout> | null = null;

  const clearHintTimer = () => {
    if (hintTimer) {
      clearTimeout(hintTimer);
      hintTimer = null;
    }
  };

  try {
    clearStalePaymentIds();

    const sdkReady = await waitForPiSdk(1500);
    if (typeof window === 'undefined' || !sdkReady || !window.Pi) {
      restoreTappedButtons(tappedSnapshot);
      alert('Open https://gasv.store inside Pi Browser, not Chrome');
      return false;
    }

    // Rule 2: Pi.init Testnet once (ensure window.Pi.initialized is true before authenticate/createPayment)
    const inited = await ensurePiInit().catch(() => false);
    if (!inited && !window.Pi.initialized) {
      await window.Pi.init({ version: '2.0', sandbox: true });
    }

    // Rule 2: Pi.authenticate(['username', 'payments']) if live session doesn't already have payments scope
    let username = localStorage.getItem('pi_username') || 'Pi Verified Testnet';
    if (!hasLivePiPaymentsSession()) {
      const embedded = isEmbeddedInPiHost();
      if (!embedded) {
        hintTimer = setTimeout(() => {
          if (typeof (window as any).showToast === 'function') {
            (window as any).showToast(
              'Waiting for Pi Browser... Open via Pi Browser App if no popup opens',
              'info'
            );
          }
        }, 4000);
      }

      const authTimeoutMs = embedded ? 60000 : 15000;
      const auth = await authenticatePiWithTimeout(['username', 'payments'], authTimeoutMs);
      clearHintTimer();

      if (!auth?.accessToken && !auth?.user?.username) {
        restoreTappedButtons(tappedSnapshot);
        if (typeof (window as any).showToast === 'function') {
          (window as any).showToast('Pi login required — tap LOCK again inside Pi Browser', 'error');
        }
        return false;
      }

      username = auth?.user?.username || username;
      await waitForIncompletePayments();

      try {
        if (auth?.accessToken) localStorage.setItem('pi_access_token', auth.accessToken);
        localStorage.setItem('pi_username', username);
        localStorage.setItem('pi_username_trusted', username);
        localStorage.setItem('pi_uid_trusted', auth?.user?.uid || '');
        sessionStorage.setItem('pi_has_session', '1');
        window.dispatchEvent(new Event('piAuthChanged'));
      } catch {}
    }

    console.log('[PI] 4. Calling Pi.createPayment', { productId, amount, memo });

    // If Pi Payment sheet takes > 12s outside host frame to hit onReadyForServerApproval, don't trap button green
    const embeddedNow = isEmbeddedInPiHost();
    if (!embeddedNow) {
      hintTimer = setTimeout(() => {
        restoreTappedButtons(tappedSnapshot);
        if (typeof (window as any).showToast === 'function') {
          (window as any).showToast(
            'Open https://gasv.store inside Pi Browser App / sandbox.minepi.com for Pi Wallet popup',
            'info'
          );
        }
      }, 10000);
    }

    window.Pi.createPayment(
      {
        amount,
        memo,
        metadata: {
          productId,
          appId: PI_APP_ID,
        },
      },
      {
        onReadyForServerApproval: async (paymentId: string) => {
          clearHintTimer();
          restoreTappedButtons(tappedSnapshot);
          console.log('[PI] 5. onReadyForServerApproval', paymentId);
          if (!paymentId || approvedPaymentIds.has(paymentId)) {
            return;
          }
          approvedPaymentIds.add(paymentId);

          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), APPROVE_CLIENT_TIMEOUT_MS);
          try {
            const res = await fetch(getPiApiUrl('/api/pi?action=approve'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'approve', paymentId, productId }),
              signal: controller.signal,
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || data?.ok === false) {
              approvedPaymentIds.delete(paymentId);
              throw new Error(data?.error || `Approve HTTP ${res.status}`);
            }
          } catch (err) {
            approvedPaymentIds.delete(paymentId);
            throw err;
          } finally {
            clearTimeout(timer);
          }
        },
        onReadyForServerCompletion: async (paymentId: string, txid: string) => {
          clearHintTimer();
          restoreTappedButtons(tappedSnapshot);
          console.log('[PI] 6. onReadyForServerCompletion', paymentId, txid);
          if (!paymentId || !txid) {
            throw new Error('Missing paymentId or real Pi txid');
          }
          if (completedPaymentIds.has(paymentId)) {
            return;
          }
          completedPaymentIds.add(paymentId);

          const res = await fetchWithTimeout(
            getPiApiUrl('/api/pi?action=complete'),
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'complete', paymentId, txid, productId }),
            },
            CLIENT_ACTION_TIMEOUT_MS
          );
          const data = await res.json().catch(() => ({}));

          if (!res.ok || data?.ok === false) {
            completedPaymentIds.delete(paymentId);
            throw new Error(data?.error || `Complete HTTP ${res.status}`);
          }

          try {
            localStorage.setItem(`unlocked_${productId}`, 'true');
            localStorage.setItem(`paid_${productId}`, 'true');
            localStorage.setItem(`paid_service_${productId}`, 'true');
            localStorage.setItem(`pi_payment_${productId}`, paymentId);
            localStorage.setItem(`pi_txid_${productId}`, txid);

            if (
              productId === 'sirwise-academy-full' ||
              productId === 'academy_bundle' ||
              productId === 'sirwise-certification-programs'
            ) {
              localStorage.setItem('sirwise_paid', 'true');
              localStorage.setItem('payment_verified', 'true');
              localStorage.setItem('paid_academy_bundle', 'true');
              localStorage.setItem('pi_payment_academy_bundle', paymentId);
              localStorage.setItem('pi_txid_academy_bundle', txid);
              window.dispatchEvent(new Event('academyPaidAccess'));
            }

            if (productId === 'ai-starter-tripwire' || productId === 'ai-starter-tripwire-pass') {
              localStorage.setItem('pi_payment_ai-starter-tripwire', paymentId);
              localStorage.setItem('pi_payment_ai-starter-tripwire-pass', paymentId);
            }

            const existingOrders = JSON.parse(localStorage.getItem('live_orders') || '[]');
            existingOrders.unshift({
              orderId: txid,
              paymentId,
              productId,
              productName: memo,
              amount,
              method: 'Pi Network (Testnet)',
              username: 'Pi Verified Testnet',
              status: 'VERIFIED',
              date: new Date().toISOString(),
            });
            localStorage.setItem('live_orders', JSON.stringify(existingOrders));

            recordPurchase({
              productId,
              productName: memo,
              purchasedAt: new Date().toISOString(),
              paymentMethod: 'Pi Network',
              txHash: txid,
              amountUsd: amount,
            });

            window.dispatchEvent(
              new CustomEvent('piProductUnlocked', {
                detail: { productId, txid, paymentId },
              })
            );
          } catch {}

          if (typeof (window as any).showToast === 'function') {
            (window as any).showToast('✅ Payment Successful! Access unlocked.', 'success');
          }

          if (onCompleted) {
            onCompleted(txid);
          } else {
            window.location.reload();
          }
        },
        onCancel: async (paymentId: string) => {
          clearHintTimer();
          restoreTappedButtons(tappedSnapshot);
          approvedPaymentIds.delete(paymentId);
          await fetchWithTimeout(
            getPiApiUrl('/api/pi?action=cancel'),
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'cancel', paymentId }),
            },
            CLIENT_ACTION_TIMEOUT_MS
          ).catch(() => {});
          if (typeof (window as any).showToast === 'function') {
            (window as any).showToast('Payment cancelled — tap to try again', 'info');
          }
          if (options?.onCancel) options.onCancel(paymentId);
        },
        onError: async (e: any, incompletePayment?: any) => {
          clearHintTimer();
          restoreTappedButtons(tappedSnapshot);
          console.error('Pi SDK payment error:', e);
          if (incompletePayment) {
            await handleIncompletePiPayment(incompletePayment).catch(() => {});
          }
          const msg = e?.message || (typeof e === 'string' ? e : 'Pi Wallet error — tap to try again');
          if (typeof (window as any).showToast === 'function') {
            (window as any).showToast(`Pi payment failed: ${msg}. Tap to try again.`, 'error');
          }
          if (options?.onError) options.onError(e);
        },
      }
    );

    return true;
  } catch (err: any) {
    clearHintTimer();
    restoreTappedButtons(tappedSnapshot);
    console.error('Pi payment exception:', err);
    if (typeof (window as any).showToast === 'function') {
      (window as any).showToast(`${err?.message || err} — Tap to try again`, 'error');
    }
    if (options?.onError) options.onError(err);
    return false;
  }
}

export function getStoredPaymentReceipt(productId: string): string | null {
  if (typeof window === 'undefined') return null;
  const direct = localStorage.getItem(`pi_payment_${productId}`);
  if (direct) return direct;
  if (
    [
      'academy_bundle',
      'sirwise-academy-full',
      'sirwise-certification-programs',
      'academy-mod-1',
      'academy-mod-2',
      'academy-mod-4',
    ].includes(productId)
  ) {
    return (
      localStorage.getItem('pi_payment_academy_bundle') ||
      localStorage.getItem('pi_payment_sirwise-academy-full') ||
      localStorage.getItem('pi_payment_sirwise-certification-programs')
    );
  }
  if (productId === 'ai-starter-tripwire' || productId === 'ai-starter-tripwire-pass') {
    return (
      localStorage.getItem('pi_payment_ai-starter-tripwire') ||
      localStorage.getItem('pi_payment_ai-starter-tripwire-pass')
    );
  }
  return null;
}

export async function downloadVerifiedProduct(
  productId: string,
  title?: string,
  explicitPaymentId?: string
): Promise<boolean> {
  const paymentId = (explicitPaymentId || getStoredPaymentReceipt(productId) || '').trim();
  const showToast = (msg: string, type = 'info') => {
    if (typeof (window as any).showToast === 'function') {
      (window as any).showToast(msg, type);
    }
  };

  if (!paymentId) {
    showToast('Complete Pi Testnet payment first to unlock your verified PDF deliverable.', 'error');
    return false;
  }

  try {
    const endpoint = `${getPiApiUrl('/api/pi?action=download')}&paymentId=${encodeURIComponent(paymentId)}&productId=${encodeURIComponent(productId)}`;
    const res = await fetchWithTimeout(endpoint, { method: 'GET' }, CLIENT_ACTION_TIMEOUT_MS);

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      showToast(errData?.error || 'Payment receipt could not be verified on Pi Network.', 'error');
      return false;
    }

    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${productId}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    showToast(`📥 Downloading ${title || productId}.pdf`, 'success');
    return true;
  } catch (err: any) {
    showToast(err?.message || 'Unable to download deliverable right now. Tap to try again.', 'error');
    return false;
  }
}

export const startPiPayment = executePiPayment;

export async function payWithPi(piPrice: number, productName: string, productId: string): Promise<boolean> {
  return executePiPayment({ id: productId, title: productName, piPrice });
}
