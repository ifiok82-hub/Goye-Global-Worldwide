import {
  PI_APP_ID,
  ensurePiInit,
  getPiApiUrl,
  handleIncompletePiPayment,
  waitForIncompletePayments,
} from './piAuth';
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

function sanitizePiMemo(rawTitle: string): string {
  const cleaned = (rawTitle || '')
    .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const safe = cleaned || 'GOYE Digital Product';
  return safe.length > 100 ? safe.slice(0, 100).trim() : safe;
}

function sanitizePiAmount(rawPrice: unknown): number {
  const parsed = Number(rawPrice);
  if (Number.isFinite(parsed) && parsed > 0) {
    return Number(parsed.toFixed(7));
  }
  return 1;
}

export async function startPiPayment(
  product: PiPaymentProduct,
  onCompleted?: (txid?: string) => void,
  options?: PiPaymentLifecycleOptions
): Promise<boolean> {
  if (typeof window === 'undefined' || !window.Pi) {
    console.warn('Pi SDK not loaded - open https://gasv.store inside Pi Browser (Testnet)');
    if (typeof (window as any).showToast === 'function') {
      (window as any).showToast('Please open https://gasv.store inside Pi Browser (Testnet).', 'info');
    }
    return false;
  }

  try {
    await ensurePiInit();

    const auth = await window.Pi.authenticate(['username', 'payments'], handleIncompletePiPayment);
    const username = auth?.user?.username || '';

    if (!username) {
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

    const amount = sanitizePiAmount(product.piPrice);
    const memo = sanitizePiMemo(product.title);
    const productId = product.id || 'product';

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
          const res = await fetch(getPiApiUrl('/api/pi/approve'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paymentId }),
          });
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data?.error || `HTTP ${res.status}`);
          }
        },
        onReadyForServerCompletion: async (paymentId: string, txid: string) => {
          const res = await fetch(getPiApiUrl('/api/pi/complete'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paymentId, txid }),
          });
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data?.error || `HTTP ${res.status}`);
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
              orderId: txid || paymentId,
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
              txHash: txid || paymentId,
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
          fetch(getPiApiUrl('/api/pi/cancel'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paymentId }),
          }).catch(() => {});
          if (options?.onCancel) options.onCancel(paymentId);
        },
        onError: (error: any) => {
          console.error('Pi error', error);
          if (typeof (window as any).showToast === 'function') {
            (window as any).showToast(
              `Pi payment error: ${error?.message || 'Please tap LOCK again to retry.'}`,
              'error'
            );
          }
          if (options?.onError) options.onError(error);
        },
      }
    );

    return true;
  } catch (err: any) {
    console.error('Pi error', err);
    if (typeof (window as any).showToast === 'function') {
      (window as any).showToast(
        `Pi payment failed: ${err?.message || 'Please tap LOCK again to retry.'}`,
        'error'
      );
    }
    if (options?.onError) options.onError(err);
    return false;
  }
}

export async function payWithPi(piPrice: number, productName: string, productId: string): Promise<boolean> {
  return startPiPayment({ id: productId, title: productName, piPrice });
}
