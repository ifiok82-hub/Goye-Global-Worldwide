// src/lib/piAuth.ts - Pi Network Authentication (GASV Testnet ONLY)

declare global {
  interface Window {
    Pi?: any;
  }
}

export const PI_APP_ID = 'piappstudio-QVT1FNbDcNvVGzNMN-1f2LWG9MHQ5pUr';
const API_BASE = 'https://gasv.store';

let sessionToken: string | null = null;
let currentUser: { uid: string; username: string } | null = null;
let piInitPromise: Promise<boolean> | null = null;
let inFlightAuthPromise: Promise<{ uid: string; username: string } | null> | null = null;
let inFlightAuthStartedAt = 0;
let inFlightIncompletePromise: Promise<void> | null = null;

export function isEmbeddedInPiHost(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.parent !== window) return true;
    if ((window as any).__PI__ || (window as any).ReactNativeWebView) return true;
    const origins = window.location.ancestorOrigins ? Array.from(window.location.ancestorOrigins) : [];
    if (origins.some((o) => /minepi\.com|pinet\.com|pi\.app|piappengine\.com/i.test(o))) return true;
    const ref = document.referrer || '';
    if (/minepi\.com|pinet\.com|pi\.app|piappengine\.com/i.test(ref)) return true;
  } catch {
    return true;
  }
  return false;
}

export function isPiEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  if (/PiBrowser|Pi Browser|Pi\/1/i.test(ua)) return true;

  if ((window as any).__PI__ || (window as any).ReactNativeWebView) return true;

  const piHosts = ['minepi.com', 'pi.app', 'pinet.com', 'gasv.store'];
  try {
    const hostname = window.location.hostname || '';
    if (piHosts.some((host) => hostname.includes(host)) && !!(window as any).Pi) {
      return true;
    }
    const origins = window.location.ancestorOrigins ? Array.from(window.location.ancestorOrigins) : [];
    if (origins.some((origin) => origin.includes('minepi.com') || origin.includes('pi.app') || origin.includes('pinet.com'))) {
      return true;
    }
    const ref = document.referrer || '';
    if (ref.includes('minepi.com') || ref.includes('pi.app') || ref.includes('pinet.com')) {
      return true;
    }
  } catch {
    // Ignore cross-origin ancestor access errors
  }

  return false;
}

export async function waitForPiSdk(maxWaitMs = 2000): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (window.Pi) return true;

  const deadline = Date.now() + maxWaitMs;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 50));
    if (window.Pi) return true;
  }
  return !!window.Pi;
}

export function hasLivePiPaymentsSession(): boolean {
  if (typeof window === 'undefined' || !window.Pi) return false;
  const scopes = window.Pi.consentedScopes;
  return Boolean(
    window.Pi.initialized &&
      window.Pi.authenticated &&
      Array.isArray(scopes) &&
      scopes.includes('payments') &&
      window.Pi.api?.accessToken
  );
}

export async function ensurePiInit(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.removeItem('PI_API_KEY');
    localStorage.removeItem('pi_api_key');
    localStorage.removeItem('pi_payment_id');
    localStorage.removeItem('paymentId');
    localStorage.removeItem('last_payment_id');
    localStorage.removeItem('pi_payment_in_progress');
    sessionStorage.removeItem('pi_payment_id');
    sessionStorage.removeItem('paymentId');
    sessionStorage.removeItem('pi_payment_in_progress');
  } catch {}

  const sdkReady = await waitForPiSdk(2000);
  if (!sdkReady || !window.Pi) return false;

  if (window.Pi.initialized) {
    return true;
  }

  if (!piInitPromise) {
    piInitPromise = (async () => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        console.log('[PI] 1. Initializing Pi SDK (Testnet sandbox: true)');
        await Promise.race([
          Promise.resolve(window.Pi.init({ version: '2.0', sandbox: true })),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => reject(new Error('Pi.init timed out')), 5000);
          }),
        ]);
        return Boolean(window.Pi.initialized);
      } catch (err) {
        piInitPromise = null;
        throw err;
      } finally {
        if (timer) clearTimeout(timer);
      }
    })();
  }

  return await piInitPromise;
}

export function getSessionToken() {
  return sessionToken;
}

export function getCurrentUser() {
  if (currentUser) return currentUser;
  if (typeof window !== 'undefined') {
    const username = localStorage.getItem('pi_username') || localStorage.getItem('pi_username_trusted');
    const uid = localStorage.getItem('pi_uid_trusted') || '';
    if (username) return { uid, username };
  }
  return null;
}

export type PiApiPath =
  | '/api/pi?action=health'
  | '/api/pi?action=approve'
  | '/api/pi?action=complete'
  | '/api/pi?action=cancel'
  | '/api/pi?action=incomplete';

export function getPiApiUrl(path: PiApiPath): string {
  if (typeof window !== 'undefined') {
    const { hostname, origin } = window.location;
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === 'gasv.store' ||
      hostname === 'www.gasv.store' ||
      hostname.endsWith('.pinet.com') ||
      hostname.endsWith('.vercel.app') ||
      hostname.endsWith('.run.app') ||
      origin === API_BASE
    ) {
      return path;
    }
  }
  return `${API_BASE}${path}`;
}

export async function waitForIncompletePayments(): Promise<void> {
  if (inFlightIncompletePromise) {
    try {
      await inFlightIncompletePromise;
    } catch {}
  }
}

export async function authenticatePiWithTimeout(
  scopes: string[] = ['username', 'payments'],
  timeoutMs = 60000
): Promise<any> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  console.log('[PI] 2. Requesting Pi.authenticate scopes:', scopes);
  try {
    return await Promise.race([
      window.Pi.authenticate(scopes, handleIncompletePiPayment),
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          const hint = isEmbeddedInPiHost()
            ? 'Pi Wallet confirmation timed out — tap again inside Pi Browser'
            : 'Pi popup did not respond — open https://gasv.store inside Pi Browser App / sandbox.minepi.com';
          reject(new Error(hint));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function handleIncompletePiPayment(payment: any): Promise<void> {
  const paymentId = payment?.identifier || payment?.paymentId || payment?.id;
  if (!paymentId) return;
  if (payment?.status?.developer_completed || payment?.status?.cancelled) return;

  console.log('[PI] 3. Clearing incomplete payment:', paymentId);
  const task = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      await fetch(getPiApiUrl('/api/pi?action=incomplete'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'incomplete', payment }),
        signal: controller.signal,
      });
    } catch (e) {
      console.log('Incomplete payment handling error:', e);
    } finally {
      clearTimeout(timer);
      if (inFlightIncompletePromise === task) {
        inFlightIncompletePromise = null;
      }
    }
  })();

  inFlightIncompletePromise = task;
  await task;
}

export async function loginWithPi(options?: {
  silent?: boolean;
  scopes?: string[];
  onError?: (message: string) => void;
}): Promise<{ uid: string; username: string } | null> {
  if (inFlightAuthPromise && Date.now() - inFlightAuthStartedAt < 10000) {
    return inFlightAuthPromise;
  }

  const silent = options?.silent === true;
  const scopes = options?.scopes || ['username', 'payments'];

  inFlightAuthStartedAt = Date.now();
  const task = (async () => {
    try {
      const sdkReady = await waitForPiSdk(1500);
      if (!sdkReady || !window.Pi) {
        const msg = 'Open https://gasv.store inside Pi Browser to sign in with Pi.';
        if (!silent) {
          options?.onError?.(msg);
          if (typeof (window as any).showToast === 'function') {
            (window as any).showToast(msg, 'error');
          }
        }
        return null;
      }

      await ensurePiInit();

      const authTimeoutMs = isEmbeddedInPiHost() ? 60000 : 12000;
      const auth = await authenticatePiWithTimeout(scopes, authTimeoutMs);

      if (!auth?.user?.username) {
        return null;
      }

      const verifiedUser = {
        uid: auth.user.uid || '',
        username: auth.user.username,
      };

      if (auth.accessToken) {
        sessionToken = auth.accessToken;
        localStorage.setItem('pi_access_token', auth.accessToken);
      }

      currentUser = verifiedUser;
      localStorage.setItem('pi_username', verifiedUser.username);
      localStorage.setItem('pi_username_trusted', verifiedUser.username);
      localStorage.setItem('pi_uid_trusted', verifiedUser.uid);
      sessionStorage.setItem('pi_has_session', '1');
      window.dispatchEvent(new Event('piAuthChanged'));

      return verifiedUser;
    } catch (err: any) {
      const msg = err?.message || 'Pi sign-in was cancelled or unavailable.';
      console.log('loginWithPi error:', msg);
      if (!silent) {
        options?.onError?.(msg);
        if (typeof (window as any).showToast === 'function') {
          (window as any).showToast(msg, 'error');
        }
      }
      return null;
    } finally {
      if (inFlightAuthPromise === task) {
        inFlightAuthPromise = null;
      }
    }
  })();

  inFlightAuthPromise = task;
  return task;
}

export function logoutPi() {
  sessionToken = null;
  currentUser = null;
  if (typeof window !== 'undefined') {
    localStorage.removeItem('pi_access_token');
    localStorage.removeItem('pi_username');
    localStorage.removeItem('pi_username_trusted');
    localStorage.removeItem('pi_uid_trusted');
    sessionStorage.removeItem('pi_has_session');
    window.dispatchEvent(new Event('piAuthChanged'));
  }
}

// Disabled automatic boot-time Pi.authenticate() to prevent colliding with user-tapped auth & payment popups
export function autoLoginWithPi() {
  return;
}
