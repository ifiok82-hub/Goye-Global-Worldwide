import {
  PI_APP_ID,
  authenticatePiWithTimeout,
  ensurePiInit,
  getPiApiUrl,
  waitForIncompletePayments,
} from './piAuth';
import { getServerCatalogPrice } from '../../api/pi/_catalog';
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

function clearStalePaymentIds() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('pi_payment_id');
    localStorage.removeItem('paymentId');
    localStorage.removeItem('last_payment_id');
    localStorage.removeItem('pi_active_payment_id');
    sessionStorage.removeItem('pi_payment_id');
    sessionStorage.removeItem('paymentId');
    sessionStorage.removeItem('last_payment_id');
    sessionStorage.removeItem('pi_active_payment_id');
  } catch {}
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
  product: PiPaymentProduct,
  onCompleted?: (txid?: string) => void,
  options?: PiPaymentLifecycleOptions
): Promise<boolean> {
  clearStalePaymentIds();

  // Rule 1: Payment checks ONLY window.Pi + Pi.init + Pi.authenticate
  if (typeof window === 'undefined' || !window.Pi) {
    console.log('Pi SDK unavailable - open https://gasv.store or https://goyestoreuwg6251.pinet.com inside Pi Browser (Testnet)');
    if (typeof (window as any).showToast === 'function') {
      (window as any).showToast('Open inside Pi Browser (Testnet) to pay with Pi.', 'info');
    }
    return false;
  }

  try {
    // Rule 2: Pi.init once
    await ensurePiInit();

    // Rule 2: Pi.authenticate(["username", "payments"]) with 60s timeout
    const auth = await authenticatePiWithTimeout(['username', 'payments'], 60000);
    const username = auth?.user?.username || '';

    if (!username) {
      console.log('Pi authenticate did not return username');
      return false;
    }

    await waitForIncompletePayments();

    try {
      if (auth.accessToken) localStorage.setItem('pi_access_token', auth.accessToken);
      localStorage.setItem('pi_username', username);
      localStorage.setItem('pi_username_trusted', username);
      localStorage.setItem('pi_uid_trusted', auth.user?.uid || '');
      sessionStorage.setItem('pi_has_session', '1');
      window.dispatchEvent(new Event('piAuthChanged'));
    } catch {}

    const productId = product.id || 'product';
    const amount = resolveCatalogAmount(productId, product.piPrice);
    const memo = sanitizePiMemo(product.title);

    await window.Pi.createPayment(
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
          // Rule 3: approve deduplication once per paymentId
          if (!paymentId || approvedPaymentIds.has(paymentId)) {
            return;
          }
          approvedPaymentIds.add(paymentId);

          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), APPROVE_CLIENT_TIMEOUT_MS);
          try {
            // Rule 2: /api/pi/approve { paymentId } first await <4.2s (no Bearer, no create-order, no pre-GET)
            const res = await fetch(getPiApiUrl('/api/pi/approve'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ paymentId, productId }),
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
          if (!paymentId || !txid) {
            throw new Error('Missing paymentId or real Pi txid');
          }
          if (completedPaymentIds.has(paymentId)) {
            return;
          }
          completedPaymentIds.add(paymentId);

          const res = await fetch(getPiApiUrl('/api/pi/complete'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paymentId, txid, productId }),
          });
          const data = await res.json().catch(() => ({}));

          // Rule 3: complete check if (!res.ok || data.ok === false)
          if (!res.ok || data?.ok === false) {
            completedPaymentIds.delete(paymentId);
            throw new Error(data?.error || `Complete HTTP ${res.status}`);
          }

          try {
            localStorage.setItem(`unlocked_${productId}`, 'true');
            localStorage.setItem(`paid_${productId}`, 'true');
            localStorage.setItem(`paid_service_${productId}`, 'true');

            if (
              productId === 'sirwise-academy-full' ||
              productId === 'academy_bundle' ||
              productId === 'sirwise-certification-programs'
            ) {
              localStorage.setItem('sirwise_paid', 'true');
              localStorage.setItem('payment_verified', 'true');
              localStorage.setItem('paid_academy_bundle', 'true');
              window.dispatchEvent(new Event('academyPaidAccess'));
            }

            const existingOrders = JSON.parse(localStorage.getItem('live_orders') || '[]');
            existingOrders.unshift({
              orderId: txid,
              paymentId,
              productId,
              productName: memo,
              amount,
              method: 'Pi Network (Testnet)',
              username,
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
          }
        },
        onCancel: (paymentId: string) => {
          approvedPaymentIds.delete(paymentId);
          fetch(getPiApiUrl('/api/pi/cancel'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paymentId }),
          }).catch(() => {});
          if (options?.onCancel) options.onCancel(paymentId);
        },
        onError: (error: any) => {
          console.log('Pi SDK payment error:', error);
          if (typeof (window as any).showToast === 'function') {
            (window as any).showToast(
              `Pi payment cancelled or failed: ${error?.message || 'Tap LOCK to try again.'}`,
              'info'
            );
          }
          if (options?.onError) options.onError(error);
        },
      }
    );

    return true;
  } catch (err: any) {
    console.log('executePiPayment error:', err);
    if (typeof (window as any).showToast === 'function') {
      (window as any).showToast(
        `Pi payment not completed: ${err?.message || 'Tap LOCK to retry.'}`,
        'info'
      );
    }
    if (options?.onError) options.onError(err);
    return false;
  }
}

export const startPiPayment = executePiPayment;

export async function payWithPi(piPrice: number, productName: string, productId: string): Promise<boolean> {
  return executePiPayment({ id: productId, title: productName, piPrice });
}
