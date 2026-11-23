import { PI_APP_ID, getPiApiUrl, handleIncompletePiPayment } from './piAuth';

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

export async function startPiPayment(
  product: PiPaymentProduct,
  onCompleted?: (txid?: string) => void,
  options?: PiPaymentLifecycleOptions
): Promise<boolean> {
  if (typeof window === 'undefined' || !window.Pi) {
    console.warn('Pi SDK not loaded - open https://gasv.store inside Pi Browser (Testnet)');
    return false;
  }

  try {
    await window.Pi.init({ version: '2.0', sandbox: true });

    const auth = await window.Pi.authenticate(['username', 'payments'], handleIncompletePiPayment);
    const username = auth?.user?.username || '';

    if (!username) {
      return false;
    }

    try {
      if (auth.accessToken) localStorage.setItem('pi_access_token', auth.accessToken);
      localStorage.setItem('pi_username', username);
      localStorage.setItem('pi_username_trusted', username);
      localStorage.setItem('pi_uid_trusted', auth.user?.uid || '');
      sessionStorage.setItem('pi_has_session', '1');
      window.dispatchEvent(new Event('piAuthChanged'));
    } catch {}

    const amount = Number(product.piPrice) > 0 ? Number(product.piPrice) : 1;

    await window.Pi.createPayment(
      {
        amount,
        memo: product.title,
        metadata: {
          productId: product.id,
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
            localStorage.setItem(`unlocked_${product.id}`, 'true');
            localStorage.setItem(`paid_${product.id}`, 'true');
            localStorage.setItem(`paid_service_${product.id}`, 'true');
            if (product.id === 'sirwise-academy-full' || product.id === 'academy_bundle') {
              localStorage.setItem('sirwise_paid', 'true');
              localStorage.setItem('payment_verified', 'true');
              localStorage.setItem('paid_academy_bundle', 'true');
              window.dispatchEvent(new Event('academyPaidAccess'));
            }
          } catch {}

          alert('✅ Payment Successful! Access unlocked.');
          if (onCompleted) {
            onCompleted(txid);
          } else {
            window.location.reload();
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
          if (options?.onError) options.onError(error);
        },
      }
    );

    return true;
  } catch (err: any) {
    console.error('Pi error', err);
    if (options?.onError) options.onError(err);
    return false;
  }
}

export async function payWithPi(piPrice: number, productName: string, productId: string): Promise<boolean> {
  return startPiPayment({ id: productId, title: productName, piPrice });
}
