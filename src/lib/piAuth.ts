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
let piInitPromise: Promise<void> | null = null;
let inFlightAuthPromise: Promise<{ uid: string; username: string } | null> | null = null;
let inFlightIncompletePromise: Promise<void> | null = null;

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
  if (!window.Pi) return false;
  if (!piInitPromise) {
    piInitPromise = Promise.resolve()
      .then(() => window.Pi.init({ version: '2.0', sandbox: true }))
      .catch((err) => {
        piInitPromise = null;
        throw err;
      });
  }
  await piInitPromise;
  return true;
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
  try {
    return await Promise.race([
      window.Pi.authenticate(scopes, handleIncompletePiPayment),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Pi authenticate timed out after 60s')), timeoutMs);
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

export async function loginWithPi(options?: { silent?: boolean; scopes?: string[] }): Promise<{ uid: string; username: string } | null> {
  if (inFlightAuthPromise) return inFlightAuthPromise;

  const silent = options?.silent === true;
  const scopes = options?.scopes || ['username', 'payments'];

  inFlightAuthPromise = (async () => {
    try {
      if (typeof window === 'undefined' || !window.Pi) {
        if (!silent) {
          console.log('Pi SDK unavailable - open https://gasv.store or https://goyestoreuwg6251.pinet.com in Pi Browser');
        }
        return null;
      }

      await ensurePiInit();

      let auth: any = null;
      try {
        auth = await authenticatePiWithTimeout(scopes, 60000);
      } catch (e: any) {
        console.log('Pi authenticate non-blocking error:', e?.message || e);
        return null;
      }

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
    } catch (err) {
      console.log('loginWithPi non-blocking error:', err);
      return null;
    } finally {
      inFlightAuthPromise = null;
    }
  })();

  return inFlightAuthPromise;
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

export function autoLoginWithPi() {
  if (typeof window === 'undefined') return;
  if (!window.Pi) return;
  if (!isPiEnvironment()) return;

  setTimeout(() => {
    loginWithPi({ silent: true, scopes: ['username'] });
  }, 400);
}
