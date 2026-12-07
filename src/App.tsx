import { useEffect, useRef, useState } from 'react';
import {
  downloadVerifiedGuide,
  initPiSdk,
  signInWithPi,
  startPiPayment,
  verifyAdminWithPi,
  type PiProduct,
  type PiReceipt,
} from './lib/piPayment';

interface Product extends PiProduct {
  image: string;
  desc: string;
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
  {
    id: 'web3-cyber-safety',
    title: 'WEB3 & CYBER SAFETY',
    piPrice: 1,
    image: '/images/specializations/cold_storage_vault_1791357375533.jpg',
    desc: 'Wallet hygiene, phishing defense, and operational Web3 safety. Real guide.',
  },
  {
    id: 'crypto-defi-pi-economy',
    title: 'CRYPTO, DEFI & PI NETWORK GLOBAL ECONOMY',
    piPrice: 1,
    image: '/images/specializations/defi_yield_farming_1791357364300.jpg',
    desc: 'Decentralized finance and Pi utility ecosystem strategies. Real guide.',
  },
  {
    id: 'digital-marketing-remote-work',
    title: 'DIGITAL MARKETING & REMOTE WORK MASTERY',
    piPrice: 1,
    image: '/images/specializations/crypto_digital_marketing_1791357405791.jpg',
    desc: 'Global digital marketing funnels and remote income workflows. Real guide.',
  },
  {
    id: 'capstone-showcase-certificate',
    title: 'CAPSTONE SHOWCASE & BLOCKCHAIN VERIFIED CERTIFICATE',
    piPrice: 1,
    image: '/images/specializations/sirwise_certification_credential_1791357353279.jpg',
    desc: 'Final Web3 builder capstone project and verification guide. Real guide.',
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

export default function App() {
  const [verified, setVerified] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [downloadingId, setDownloadingId] = useState('');
  const [msg, setMsg] = useState('');
  const [receipts, setReceipts] = useState<Record<string, PiReceipt>>({});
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
    initPiSdk();
  }, []);

  function handleUnlocked(productId: string, receipt: PiReceipt) {
    setVerified(true);
    setReceipts((prev) => ({
      ...prev,
      [productId]: receipt,
    }));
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

  function triggerBuy(product: Product) {
    startPiPayment(
      product,
      (isBusy) => setBusyId(isBusy ? product.id : ''),
      setMsg,
      handleUnlocked
    );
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

    const ok = await verifyAdminWithPi(setMsg);
    if (ok) {
      setVerified(true);
      setAdminUnlocked(true);
    } else {
      setAdminUnlocked(false);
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
            disabled={busyId === '__auth__'}
            onClick={() =>
              signInWithPi(
                (v) => setBusyId(v ? '__auth__' : ''),
                setMsg,
                () => setVerified(true)
              )
            }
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
            {busyId === '__auth__' ? 'OPENING PI WALLET...' : 'Sign In with Pi'}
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
            onClick={
              verified
                ? undefined
                : () =>
                    signInWithPi(
                      (v) => setBusyId(v ? '__auth__' : ''),
                      setMsg,
                      () => setVerified(true)
                    )
            }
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
            All Modules ({PRODUCTS.length})
          </a>
          <a href="#contact" onClick={() => setMenuOpen(false)}>
            Support &amp; Contact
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
            onClick={() =>
              downloadVerifiedGuide(
                STARTER_PASS_PRODUCT.id,
                receipts[STARTER_PASS_PRODUCT.id]?.paymentId || '',
                setDownloadingId,
                setMsg
              )
            }
            style={{
              background: '#16a34a',
              color: '#fff',
              fontSize: 15,
              position: 'relative',
              zIndex: 10,
              pointerEvents: 'auto',
            }}
          >
            {downloadingId === STARTER_PASS_PRODUCT.id
              ? 'VERIFYING DOWNLOAD...'
              : '✅ AI Starter & Global Travel Pass Unlocked — Download PDF'}
          </button>
        ) : (
          <button
            type="button"
            className="lock"
            disabled={busyId === STARTER_PASS_PRODUCT.id}
            onClick={() => triggerBuy(STARTER_PASS_PRODUCT)}
            style={{ fontSize: 15, position: 'relative', zIndex: 10, pointerEvents: 'auto' }}
          >
            {busyId === STARTER_PASS_PRODUCT.id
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
                onClick={() =>
                  downloadVerifiedGuide(
                    academyBundle.id,
                    receipts[academyBundle.id]?.paymentId || '',
                    setDownloadingId,
                    setMsg
                  )
                }
                style={{ pointerEvents: 'auto', position: 'relative', zIndex: 10 }}
              >
                {downloadingId === academyBundle.id ? 'VERIFYING DOWNLOAD...' : 'Download Verified PDF'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="lock"
              disabled={busyId === academyBundle.id}
              onClick={() => triggerBuy(academyBundle)}
              style={{ pointerEvents: 'auto', position: 'relative', zIndex: 10 }}
            >
              {busyId === academyBundle.id ? 'OPENING PI WALLET...' : '🔒 LOCK - 2 Pi'}
            </button>
          )}
        </div>
      </section>

      {/* Full Products List */}
      <section id="modules" style={{ position: 'relative', zIndex: 1, pointerEvents: 'auto' }}>
        {PRODUCTS.map((p) => {
          const isUnlocked = Boolean(receipts[p.id]?.paymentId);
          const isBusy = busyId === p.id;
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
                    onClick={() =>
                      downloadVerifiedGuide(
                        p.id,
                        receipts[p.id]?.paymentId || '',
                        setDownloadingId,
                        setMsg
                      )
                    }
                    style={{ pointerEvents: 'auto', position: 'relative', zIndex: 10 }}
                  >
                    {downloadingId === p.id ? 'VERIFYING DOWNLOAD...' : 'Download Verified PDF'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="lock"
                  disabled={isBusy}
                  onClick={() => triggerBuy(p)}
                  style={{ pointerEvents: 'auto', position: 'relative', zIndex: 10 }}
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
            disabled={busyId === ADMIN_TEST_PRODUCT.id}
            onClick={() => triggerBuy(ADMIN_TEST_PRODUCT)}
            style={{ pointerEvents: 'auto', position: 'relative', zIndex: 10 }}
          >
            {busyId === ADMIN_TEST_PRODUCT.id ? 'OPENING PI WALLET...' : '🔒 LOCK - 0.01 Pi'}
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
