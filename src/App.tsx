import { useEffect, useRef, useState } from 'react';

const API = 'https://gasv.store/api/pi';

interface Product {
  id: string;
  title: string;
  piPrice: number;
  image: string;
  desc: string;
}

interface Receipt {
  paymentId: string;
  txid: string;
  verifiedAt: string;
}

const STARTER_PASS_PRODUCT: Product = {
  id: 'ai-starter-tripwire',
  title: 'AI Starter & Global Travel Pass',
  piPrice: 1,
  image: '/images/specializations/ai_training_solutions_1791357439223.jpg',
  desc: 'Essential AI tools and global digital travel readiness guide.',
};

const PRODUCTS: Product[] = [
  {
    id: 'ai-training',
    title: 'AI TRAINING & SOLUTIONS',
    piPrice: 2,
    image: '/images/specializations/ai_training_solutions_1791357439223.jpg',
    desc: 'Learn AI tools, prompts, and automation. Real guide.',
  },
  {
    id: 'defi-yield',
    title: 'DEFI YIELD FARMING',
    piPrice: 2,
    image: '/images/specializations/defi_yield_farming_1791357364300.jpg',
    desc: 'Learn DeFi basics, risks, and yield strategies. Real guide.',
  },
  {
    id: 'smart-contract-development',
    title: 'SMART CONTRACT DEVELOPMENT',
    piPrice: 2,
    image: '/images/specializations/smart_contract_solidity_1791357396617.jpg',
    desc: 'Learn smart contracts, Solidity basics, and safe deployment. Real guide.',
  },
  {
    id: 'digital-recharge-voucher',
    title: 'DIGITAL RECHARGE & VOUCHER SYSTEMS',
    piPrice: 0.5,
    image: '/images/specializations/digital_recharge_voucher_1791357335034.jpg',
    desc: 'Learn digital recharge and voucher systems. Real guide.',
  },
  {
    id: 'digital-documentation-archiving',
    title: 'DIGITAL DOCUMENTATION & ARCHIVING',
    piPrice: 0.5,
    image: '/images/specializations/documentation_archiving_scanner_1791357344446.jpg',
    desc: 'Learn documentation and archiving to a global standard. Real guide.',
  },
  {
    id: 'sirwise-academy-8-modules',
    title: 'Sirwise AI Web3 Academy - 8 Global Modules - Lifetime Access',
    piPrice: 2,
    image: '/images/specializations/sirwise_certification_credential_1791357353279.jpg',
    desc: 'All 8 global modules with lifetime access. Real guide.',
  },
  {
    id: 'defi-yield-academy-module',
    title: 'DEFI YIELD FARMING (Academy Module)',
    piPrice: 1,
    image: '/images/specializations/defi_yield_farming_1791357364300.jpg',
    desc: 'Academy module: DeFi basics, risks, and yield strategies. Real guide.',
  },
  {
    id: 'risk-management-cold-storage',
    title: 'RISK MANAGEMENT & COLD STORAGE',
    piPrice: 1,
    image: '/images/specializations/cold_storage_vault_1791357375533.jpg',
    desc: 'Learn risk management and cold storage custody. Real guide.',
  },
  {
    id: 'web3-blockchain-training',
    title: 'WEB3 & BLOCKCHAIN TECHNOLOGY TRAINING',
    piPrice: 1,
    image: '/images/specializations/web3_blockchain_training_1791357430235.jpg',
    desc: 'Learn Web3, Pi, wallets, and blockchain building. Real guide.',
  },
  {
    id: 'ai-training-academy-module',
    title: 'ARTIFICIAL INTELLIGENCE (AI) TRAINING & SOLUTIONS',
    piPrice: 1,
    image: '/images/specializations/ai_training_solutions_1791357439223.jpg',
    desc: 'Academy module: AI tools, prompts, and automation. Real guide.',
  },
  {
    id: 'smart-contract-academy-module',
    title: 'SMART CONTRACT DEVELOPMENT (Academy Module)',
    piPrice: 1,
    image: '/images/specializations/smart_contract_solidity_1791357396617.jpg',
    desc: 'Academy module: smart contracts and Solidity basics. Real guide.',
  },
  {
    id: 'crypto-digital-marketing',
    title: 'CRYPTO & DIGITAL MARKETING',
    piPrice: 1,
    image: '/images/specializations/crypto_digital_marketing_1791357405791.jpg',
    desc: 'Learn crypto and digital marketing. Real guide.',
  },
  {
    id: 'ai-prompt-engineering-module-1',
    title: 'AI & PROMPT ENGINEERING MASTERY (MODULE 1)',
    piPrice: 1,
    image: '/images/specializations/sirwise_certification_credential_1791357353279.jpg',
    desc: 'Module 1: AI and prompt engineering mastery. Real guide.',
  },
  {
    id: 'generative-ai-business-module-2',
    title: 'GENERATIVE AI FOR BUSINESS & CONTENT CREATION (MODULE 2)',
    piPrice: 1,
    image: '/images/specializations/sirwise_certification_credential_1791357353279.jpg',
    desc: 'Module 2: Generative AI for business and content creation. Real guide.',
  },
  {
    id: 'usa-canada-study-sop-samples',
    title: 'USA & CANADA STUDY SOP SAMPLES (10 WINNING SOPS)',
    piPrice: 1.5,
    image: '/images/specializations/sirwise_certification_credential_1791357353279.jpg',
    desc: '10 winning SOP samples for USA and Canada study. Real guide.',
  },
  {
    id: 'pi-network-crash-course',
    title: 'PI NETWORK CRASH COURSE',
    piPrice: 1.5,
    image: '/images/old/pi-network.jpg',
    desc: 'Learn Pi Network, Web3, and Pi blockchain analytics. Real guide.',
  },
];

const ADMIN_TEST_PRODUCT: Product = {
  id: 'pi-testnet-test',
  title: 'GASV PI TESTNET DIAGNOSTIC PASS',
  piPrice: 0.01,
  image: '',
  desc: 'Admin-only 0.01 Pi Testnet end-to-end verification pass.',
};

const ACADEMY_BADGES = [
  '190+ Countries',
  'Trusted Worldwide',
  'Blockchain Verified',
  'RC BN3583878',
  'Job Ready Skills',
  'Pi Network Native',
];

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

export default function App() {
  const [verified, setVerified] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [busy, setBusy] = useState('');
  const [downloadingId, setDownloadingId] = useState('');
  const [msg, setMsg] = useState('');
  const [receipts, setReceipts] = useState<Record<string, Receipt>>({});
  const footerTapCountRef = useRef(0);
  const footerTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('gasv_receipts') || '{}');
      if (saved && typeof saved === 'object') {
        setReceipts(saved);
      }
      if (localStorage.getItem('gasv_verified') === 'true') {
        setVerified(true);
      }
    } catch {
      // ignore invalid storage
    }

    const Pi = (window as any).Pi;
    if (Pi) {
      try {
        console.log('PI INIT ON', window.location.hostname);
        Pi.init({ version: '2.0', sandbox: true });
      } catch (err) {
        console.warn('PI INIT WARNING', err);
      }
    }
  }, []);

  function saveReceipt(productId: string, paymentId: string, txid: string) {
    setReceipts((prev) => {
      const next: Record<string, Receipt> = {
        ...prev,
        [productId]: {
          paymentId,
          txid,
          verifiedAt: new Date().toISOString(),
        },
      };
      try {
        localStorage.setItem('gasv_receipts', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }

  function handleLogout() {
    setVerified(false);
    setAdminUnlocked(false);
    try {
      localStorage.removeItem('gasv_verified');
    } catch {
      // ignore storage errors
    }
    setMsg('Signed out of Pi session.');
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

  async function signInPi() {
    setMsg('');
    setBusy('__auth__');
    let settled = false;
    const safetyTimer = setTimeout(() => {
      if (!settled) {
        settled = true;
        setBusy('');
        setMsg('Timed out after 20s. Tap to try again.');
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
        setMsg('Login cancelled. Tap to try again.');
        return;
      }
      setVerified(true);
      try {
        localStorage.setItem('gasv_verified', 'true');
      } catch {
        // ignore storage errors
      }
      setMsg('✅ Pi Verified Testnet session ready.');
    } catch (err: any) {
      setMsg(`Error: ${err?.message || String(err)} - Tap to try again.`);
    } finally {
      settled = true;
      clearTimeout(safetyTimer);
      setBusy('');
    }
  }

  async function buy(p: Product) {
    setMsg('');
    setBusy(p.id);
    let settled = false;

    const safetyTimer = setTimeout(() => {
      if (!settled) {
        settled = true;
        setBusy('');
        setMsg('Timed out after 20s. Tap to try again.');
      }
    }, 20000);

    try {
      const Pi = (window as any).Pi;
      if (!Pi) {
        setMsg('Open https://gasv.store inside Pi Browser, not a standard browser.');
        return;
      }

      console.log('PI INIT ON', window.location.hostname);
      Pi.init({ version: '2.0', sandbox: true });

      const auth = await Pi.authenticate(['username', 'payments'], handleIncompletePayment);
      if (!auth?.accessToken) {
        setMsg('Login cancelled. Tap to try again.');
        return;
      }
      setVerified(true);
      try {
        localStorage.setItem('gasv_verified', 'true');
      } catch {
        // ignore storage errors
      }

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
              amount: Number(p.piPrice),
              memo: p.title,
              metadata: { productId: p.id },
            },
            {
              onReadyForServerApproval: async (paymentId: string) => {
                const res = await postJsonWithTimeout(`${API}?action=approve`, {
                  paymentId,
                  productId: p.id,
                });
                if (!res.ok) {
                  throw new Error(res.data?.error || `Approve failed (${res.status})`);
                }
              },
              onReadyForServerCompletion: async (paymentId: string, txid: string) => {
                try {
                  const res = await postJsonWithTimeout(`${API}?action=complete`, {
                    paymentId,
                    txid,
                    productId: p.id,
                  });
                  if (!res.ok || !res.data?.verified) {
                    throw new Error(res.data?.error || `Complete failed (${res.status})`);
                  }
                  saveReceipt(p.id, paymentId, txid);
                  setMsg(`✅ Unlocked: ${p.title}`);
                  finishResolve();
                } catch (err) {
                  finishReject(err);
                  throw err;
                }
              },
              onCancel: async (paymentId: string) => {
                await postJsonWithTimeout(`${API}?action=cancel`, { paymentId }).catch(() => {});
                setMsg('Payment cancelled. Tap to try again.');
                finishResolve();
              },
              onError: (err: any) => {
                const reason = err?.message || (typeof err === 'string' ? err : 'Pi payment error');
                setMsg(`Payment error: ${reason} - Tap to try again.`);
                finishReject(err);
              },
            }
          );
        } catch (syncErr) {
          finishReject(syncErr);
        }
      });
    } catch (err: any) {
      const reason = err?.message || String(err || 'Unexpected error');
      setMsg(`Error: ${reason} - Tap to try again.`);
    } finally {
      settled = true;
      clearTimeout(safetyTimer);
      setBusy('');
    }
  }

  async function downloadGuide(productId: string) {
    const receipt = receipts[productId];
    if (!receipt?.paymentId) {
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
        body: JSON.stringify({ paymentId: receipt.paymentId, productId }),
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
      setMsg(`Download error: ${err?.message || 'Verification failed'} - Tap to try again.`);
    } finally {
      clearTimeout(timer);
      setDownloadingId('');
    }
  }

  async function handleFooterLogoTap() {
    footerTapCountRef.current += 1;
    if (footerTapTimerRef.current) {
      clearTimeout(footerTapTimerRef.current);
    }
    footerTapTimerRef.current = setTimeout(() => {
      footerTapCountRef.current = 0;
    }, 3500);

    if (footerTapCountRef.current < 7) return;
    footerTapCountRef.current = 0;

    const Pi = (window as any).Pi;
    if (!Pi) {
      setMsg('Open in Pi Browser to verify admin session.');
      return;
    }

    try {
      Pi.init({ version: '2.0', sandbox: true });
      const auth = await Pi.authenticate(['username', 'payments'], handleIncompletePayment);
      const normalized = String(auth?.user?.username || '').replace(/^@/, '').trim().toLowerCase();
      if (normalized === 'ifiok1967') {
        setVerified(true);
        setAdminUnlocked(true);
        setMsg('Admin Testnet verification unlocked.');
      } else {
        setAdminUnlocked(false);
        setMsg('Authorized Pi admin account required.');
      }
    } catch {
      setMsg('Admin verification cancelled.');
    }
  }

  const academyBundle = PRODUCTS[5];
  const academyBundleUnlocked = Boolean(receipts[academyBundle.id]?.paymentId);
  const starterUnlocked = Boolean(receipts[STARTER_PASS_PRODUCT.id]?.paymentId);

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', position: 'relative', zIndex: 1, pointerEvents: 'auto' }}>
      {/* Top yellow bar */}
      <div
        style={{
          background: '#FFD700',
          color: '#000',
          borderRadius: 10,
          padding: '8px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontWeight: 800,
          fontSize: 13,
          marginBottom: 12,
        }}
      >
        <span>{verified ? '✅ Pi Verified Testnet' : 'Testnet • Tap to verify Pi session'}</span>
        {verified ? (
          <button
            type="button"
            onClick={handleLogout}
            style={{
              background: '#000',
              color: '#FFD700',
              border: 'none',
              borderRadius: 8,
              padding: '5px 10px',
              fontWeight: 800,
              fontSize: 12,
              cursor: 'pointer',
              position: 'relative',
              zIndex: 10,
              pointerEvents: 'auto',
            }}
          >
            Logout
          </button>
        ) : (
          <button
            type="button"
            onClick={signInPi}
            disabled={busy === '__auth__'}
            style={{
              background: '#000',
              color: '#FFD700',
              border: 'none',
              borderRadius: 8,
              padding: '5px 10px',
              fontWeight: 800,
              fontSize: 12,
              cursor: 'pointer',
              position: 'relative',
              zIndex: 10,
              pointerEvents: 'auto',
            }}
          >
            {busy === '__auth__' ? 'OPENING PI WALLET...' : 'Sign In with Pi'}
          </button>
        )}
      </div>

      {/* Header row */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '10px 0 14px 0',
          borderBottom: '1px solid #222',
          marginBottom: 14,
          position: 'relative',
          zIndex: 1,
          pointerEvents: 'auto',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img
            src="/goye-official-pink-logo.svg"
            alt="GOYE STORE"
            style={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              objectFit: 'cover',
              background: '#ec4899',
              flexShrink: 0,
            }}
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <div>
            <div style={{ fontWeight: 900, fontSize: 18, letterSpacing: '0.03em', color: '#fff' }}>
              GOYE STORE
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#FFD700', letterSpacing: '0.06em' }}>
              SIRWISE AI • WEB3 • ACADEMY
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={verified ? undefined : signInPi}
            style={{
              background: '#111',
              color: '#FFD700',
              border: '1px solid #FFD700',
              borderRadius: 999,
              padding: '6px 12px',
              fontSize: 12,
              fontWeight: 800,
              cursor: verified ? 'default' : 'pointer',
              position: 'relative',
              zIndex: 10,
              pointerEvents: 'auto',
            }}
          >
            {verified ? '✅ Pi Verified Testnet' : 'Pi Testnet'}
          </button>
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMenuOpen((prev) => !prev)}
            style={{
              background: '#111',
              color: '#fff',
              border: '1px solid #444',
              borderRadius: 10,
              padding: '6px 12px',
              fontSize: 18,
              fontWeight: 800,
              cursor: 'pointer',
              position: 'relative',
              zIndex: 10,
              pointerEvents: 'auto',
            }}
          >
            ☰
          </button>
        </div>
      </header>

      {menuOpen && (
        <nav
          style={{
            background: '#111',
            border: '1px solid #333',
            borderRadius: 12,
            padding: 12,
            marginBottom: 14,
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            position: 'relative',
            zIndex: 1,
            pointerEvents: 'auto',
          }}
        >
          <a href="#classroom" onClick={() => setMenuOpen(false)}>
            Classroom
          </a>
          <a href="#modules" onClick={() => setMenuOpen(false)}>
            All Modules (16)
          </a>
          <a href="#contact" onClick={() => setMenuOpen(false)}>
            Support & Contact
          </a>
        </nav>
      )}

      {/* Yellow banner button */}
      <div style={{ marginBottom: 18, position: 'relative', zIndex: 1, pointerEvents: 'auto' }}>
        {starterUnlocked ? (
          <button
            type="button"
            className="lock"
            disabled={downloadingId === STARTER_PASS_PRODUCT.id}
            onClick={() => downloadGuide(STARTER_PASS_PRODUCT.id)}
            style={{ background: '#16a34a', color: '#fff', fontSize: 15 }}
          >
            {downloadingId === STARTER_PASS_PRODUCT.id
              ? 'VERIFYING DOWNLOAD...'
              : '✅ AI Starter & Global Travel Pass Unlocked — Download PDF'}
          </button>
        ) : (
          <button
            type="button"
            className="lock"
            disabled={busy === STARTER_PASS_PRODUCT.id}
            onClick={() => buy(STARTER_PASS_PRODUCT)}
            style={{ fontSize: 15 }}
          >
            {busy === STARTER_PASS_PRODUCT.id
              ? 'OPENING PI WALLET...'
              : 'Get the AI Starter & Global Travel Pass for 1 Pi'}
          </button>
        )}
      </div>

      {msg && (
        <p
          role="status"
          style={{
            background: '#222',
            border: '1px solid #444',
            padding: 12,
            borderRadius: 8,
            margin: '12px 0',
          }}
        >
          {msg}
        </p>
      )}

      {/* Big heading & Classroom section */}
      <section id="classroom" style={{ marginBottom: 24, position: 'relative', zIndex: 1, pointerEvents: 'auto' }}>
        <h1
          style={{
            color: '#FFD700',
            fontSize: 'clamp(28px, 6vw, 52px)',
            fontWeight: 900,
            lineHeight: 1.05,
            margin: '0 0 12px 0',
            textTransform: 'uppercase',
          }}
        >
          SIRWISE AI WEB3 ACADEMY
        </h1>
        <div
          style={{
            fontSize: 12,
            fontWeight: 800,
            color: '#FFD700',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            marginBottom: 4,
          }}
        >
          SIRWISE AI WEB3 CLASSROOM
        </div>
        <h2 style={{ margin: '0 0 8px 0', fontSize: 22, fontWeight: 900 }}>
          CURRICULUM &amp; TRAINING MODULES
        </h2>
        <p style={{ margin: '0 0 18px 0', color: '#ccc', lineHeight: 1.5 }}>
          Access accredited modules in applied AI, Smart Contract development, and Web3 finance.
        </p>

        {/* Academy card */}
        <div className="card" style={{ borderColor: '#FFD700' }}>
          <div style={{ fontWeight: 900, fontSize: 20, color: '#FFD700', marginBottom: 6 }}>
            SIRWISE AI WEB3 ACADEMY
          </div>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#fff', marginBottom: 4 }}>
            GLOBAL VIRTUAL TRAINING PORTAL • 190+ COUNTRIES
          </div>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#aaa', marginBottom: 12 }}>
            OFFICIAL REGISTRATION RC BN3583878
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {ACADEMY_BADGES.map((b) => (
              <span key={b} className="badge">
                {b}
              </span>
            ))}
          </div>
        </div>

        {/* Academy bundle card */}
        <div className="card">
          <h2 style={{ margin: '0 0 6px 0', fontSize: 20 }}>
            Sirwise AI Web3 Academy - 8 Global Modules
          </h2>
          <p style={{ margin: '0 0 12px 0', color: '#FFD700', fontWeight: 700 }}>
            Lifetime Access • 2 Pi
          </p>
          {academyBundleUnlocked ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <p style={{ color: '#00ff00', fontWeight: 800, margin: 0 }}>
                ✅ UNLOCKED - Access granted
              </p>
              <button
                type="button"
                className="lock"
                disabled={downloadingId === academyBundle.id}
                onClick={() => downloadGuide(academyBundle.id)}
              >
                {downloadingId === academyBundle.id ? 'VERIFYING DOWNLOAD...' : 'Download Verified PDF'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="lock"
              disabled={busy === academyBundle.id}
              onClick={() => buy(academyBundle)}
            >
              {busy === academyBundle.id ? 'OPENING PI WALLET...' : '🔒 LOCK - 2 Pi'}
            </button>
          )}
        </div>
      </section>

      {/* Full 16 Products List */}
      <section id="modules" style={{ position: 'relative', zIndex: 1, pointerEvents: 'auto' }}>
        {PRODUCTS.map((p) => {
          const isUnlocked = Boolean(receipts[p.id]?.paymentId);
          const isBusy = busy === p.id;
          return (
            <div key={p.id} className="card">
              <div style={{ position: 'relative' }}>
                <img
                  src={p.image}
                  alt={p.title}
                  style={{
                    width: '100%',
                    height: '220px',
                    objectFit: 'cover',
                    borderRadius: '16px',
                    display: 'block',
                  }}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <span className="badge" style={{ position: 'absolute', top: 12, left: 12 }}>
                  {isUnlocked ? '✅ UNLOCKED' : '🔒 LOCKED ACCESS'}
                </span>
              </div>
              <h2 style={{ margin: '14px 0 8px 0' }}>{p.title}</h2>
              <p style={{ margin: '0 0 8px 0', color: '#ccc' }}>{p.desc}</p>
              <p style={{ margin: '0 0 12px 0', fontWeight: 700 }}>Price: {p.piPrice} Pi</p>
              {isUnlocked ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <p style={{ color: '#00ff00', fontWeight: 800, margin: 0 }}>
                    ✅ UNLOCKED - Access granted
                  </p>
                  <button
                    type="button"
                    className="lock"
                    disabled={downloadingId === p.id}
                    onClick={() => downloadGuide(p.id)}
                  >
                    {downloadingId === p.id ? 'VERIFYING DOWNLOAD...' : 'Download Verified PDF'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="lock"
                  disabled={isBusy}
                  onClick={() => buy(p)}
                >
                  {isBusy ? 'OPENING PI WALLET...' : `🔒 LOCK - ${p.piPrice} Pi`}
                </button>
              )}
            </div>
          );
        })}
      </section>

      {adminUnlocked && (
        <div className="card" style={{ borderColor: '#FFD700' }}>
          <span className="badge">ADMIN TESTNET DIAGNOSTIC</span>
          <h2 style={{ margin: '12px 0 8px 0' }}>{ADMIN_TEST_PRODUCT.title}</h2>
          <p style={{ margin: '0 0 8px 0', color: '#ccc' }}>{ADMIN_TEST_PRODUCT.desc}</p>
          <p style={{ margin: '0 0 12px 0', fontWeight: 700 }}>
            Price: {ADMIN_TEST_PRODUCT.piPrice} Pi
          </p>
          <button
            type="button"
            className="lock"
            disabled={busy === ADMIN_TEST_PRODUCT.id}
            onClick={() => buy(ADMIN_TEST_PRODUCT)}
          >
            {busy === ADMIN_TEST_PRODUCT.id ? 'OPENING PI WALLET...' : '🔒 LOCK - 0.01 Pi'}
          </button>
        </div>
      )}

      <footer
        id="contact"
        style={{ marginTop: 32, fontSize: 13, opacity: 0.9, borderTop: '1px solid #222', paddingTop: 16 }}
      >
        <div
          title="GOYE Store"
          onClick={handleFooterLogoTap}
          style={{ fontWeight: 700, cursor: 'pointer', marginBottom: 6 }}
        >
          GOYE Store · Sirwise AI WEB3 Academy · GOYE SERVICES HUB
        </div>
        <p style={{ margin: '4px 0' }}>Learn. Work. Earn. Care. Together.</p>
        <p style={{ margin: '4px 0' }}>
          WhatsApp: <a href="https://wa.me/2348033584736">+2348033584736</a> | Email:{' '}
          <a href="mailto:ifiok82@gmail.com">ifiok82@gmail.com</a>
        </p>
        <p style={{ margin: '4px 0', color: '#aaa' }}>Build GASV-PINET-LINKED - Pi Testnet Only</p>
      </footer>
    </div>
  );
}
