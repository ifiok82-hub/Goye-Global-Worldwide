import React, { useEffect, useState } from 'react';
import { startPiPayment } from '../lib/piPayment';
import ProductGradientImage from './ProductGradientImage';

interface GoyeHeroProps {
  onOpenTripwire?: () => void;
  onOpenLeadMagnet?: () => void;
  onPurchaseAcademy?: () => void;
}

export const GoyeHero: React.FC<GoyeHeroProps> = () => {
  const [, setUnlockTick] = useState(0);

  useEffect(() => {
    const syncUnlock = () => setUnlockTick((t) => t + 1);
    window.addEventListener('piProductUnlocked', syncUnlock);
    window.addEventListener('academyPaidAccess', syncUnlock);
    window.addEventListener('storage', syncUnlock);
    return () => {
      window.removeEventListener('piProductUnlocked', syncUnlock);
      window.removeEventListener('academyPaidAccess', syncUnlock);
      window.removeEventListener('storage', syncUnlock);
    };
  }, []);

  const isAcademyPaid = typeof window !== 'undefined' && (
    localStorage.getItem('sirwise_paid') === 'true' ||
    localStorage.getItem('payment_verified') === 'true' ||
    localStorage.getItem('paid_academy_bundle') === 'true' ||
    localStorage.getItem('unlocked_academy_bundle') === 'true' ||
    localStorage.getItem('unlocked_sirwise-academy-full') === 'true'
  );

  const handleScrollToAcademy = () => {
    const el = document.getElementById('academy-dashboard') || document.getElementById('specializations');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handlePiPayment = (product: { id: string; title: string; piPrice: number }) => {
    startPiPayment(product, () => {
      if (product.id === 'academy_bundle' || product.id === 'sirwise-academy-full') {
        localStorage.setItem('sirwise_paid', 'true');
        localStorage.setItem('paid_academy_bundle', 'true');
        window.dispatchEvent(new Event('academyPaidAccess'));
      }
      setUnlockTick((t) => t + 1);
    });
  };

  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-black via-zinc-950 to-black text-white pt-8 pb-12">
      {/* Background Accent Gradients */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-b from-yellow-500/10 via-transparent to-transparent blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-4xl mx-auto">
          
          {/* Top Pass Promotion & Micro-offer */}
          <div className="flex flex-col gap-3 mb-8">
            <button 
              type="button"
              style={{ pointerEvents: 'auto', position: 'relative', zIndex: 9999, cursor: 'pointer', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                e.currentTarget.dataset.origLabel = e.currentTarget.dataset.origLabel || e.currentTarget.textContent || '';
                e.currentTarget.style.background = '#00ff00';
                e.currentTarget.textContent = 'TAPPED - OPENING...';
                console.log('LOCK TAPPED', 'ai-starter-tripwire');
                handlePiPayment({ id: 'ai-starter-tripwire', title: 'AI Starter & Global Travel Pass', piPrice: 1 });
              }}
              className="bg-[#FFD700] hover:bg-yellow-400 text-black font-black text-xs sm:text-sm py-4 px-6 sm:px-8 rounded-2xl mx-auto flex items-center justify-center shadow-[0_0_30px_rgba(255,215,0,0.35)] transition active:scale-95 cursor-pointer border-2 border-yellow-200 max-w-full"
            >
              Get the AI Starter & Global Travel Pass for 1 Pi
            </button>
          </div>
          
          {/* Brand Heading */}
          <div className="inline-block w-full mb-8">
            <h1 className="text-[#FFD700] text-3xl sm:text-[56px] md:text-[68px] font-black tracking-tight mb-2 leading-none uppercase select-none">
              SIRWISE AI WEB3<br/>ACADEMY
            </h1>
          </div>
          
          {/* Featured Tracks Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left max-w-6xl mx-auto mt-10">
            
            {/* Track 1: AI Training & Prompt Engineering */}
            <div style={{ pointerEvents: 'auto', position: 'relative', zIndex: 1 }} className="group bg-[#0e0e0e] hover:bg-[#131313] rounded-2xl border border-zinc-800 hover:border-[#FFD700] transition duration-300 flex flex-col justify-between shadow-xl">
              <div>
                <div className="p-3">
                  <div className="relative w-full rounded-[16px] overflow-hidden shadow-lg border border-zinc-800 bg-zinc-950">
                    <ProductGradientImage
                      src="/images/specializations/ai_training_solutions_1791357439223.jpg"
                      alt="AI Training & Solutions"
                      category="AI"
                      title="AI Training & Solutions"
                      height="220px"
                    />
                    <div className="absolute top-2.5 left-2.5 bg-black text-[#FFD700] border border-[#FFD700] text-[10px] font-black uppercase px-2.5 py-1 rounded-md tracking-wider z-10 shadow-md pointer-events-none">
                      {isAcademyPaid ? '✅ ACCESS GRANTED' : '🔒 LOCKED ACCESS'}
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-4">
                  <h3 className="text-white font-black text-base uppercase tracking-tight group-hover:text-[#FFD700] transition-colors">
                    AI Training & Solutions
                  </h3>
                </div>
              </div>

              <div className="p-4 pt-0">
                {isAcademyPaid ? (
                  <button
                    type="button"
                    style={{ pointerEvents: 'auto', position: 'relative', zIndex: 9999, cursor: 'pointer', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleScrollToAcademy();
                    }}
                    className="bg-[#FFD700] text-black hover:bg-yellow-400 text-xs font-black uppercase tracking-wider w-full py-3.5 rounded-xl transition duration-200 active:scale-[0.98] flex items-center justify-center shadow-md shadow-yellow-500/10 border-2 border-yellow-300"
                  >
                    ✅ ACCESS NOW
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      e.currentTarget.dataset.origLabel = e.currentTarget.dataset.origLabel || e.currentTarget.textContent || '';
                      e.currentTarget.style.background = '#00ff00';
                      e.currentTarget.textContent = 'TAPPED - OPENING...';
                      console.log('LOCK TAPPED', 'academy_bundle');
                      handlePiPayment({ id: 'academy_bundle', title: 'AI Training & Solutions (Academy)', piPrice: 2 });
                    }}
                    style={{ pointerEvents: 'auto', position: 'relative', zIndex: 9999, cursor: 'pointer', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
                    className="bg-[#FFD700] text-black hover:bg-yellow-400 text-xs font-black uppercase tracking-wider w-full py-3.5 rounded-xl transition duration-200 active:scale-[0.98] flex items-center justify-center shadow-md shadow-yellow-500/10 border-2 border-yellow-300"
                  >
                    🔒 LOCK - 2 Pi
                  </button>
                )}
              </div>
            </div>

            {/* Track 2: DeFi Yield Farming & Risk Management */}
            <div style={{ pointerEvents: 'auto', position: 'relative', zIndex: 1 }} className="group bg-[#0e0e0e] hover:bg-[#131313] rounded-2xl border border-zinc-800 hover:border-[#FFD700] transition duration-300 flex flex-col justify-between shadow-xl">
              <div>
                <div className="p-3">
                  <div className="relative w-full rounded-[16px] overflow-hidden shadow-lg border border-zinc-800 bg-zinc-950">
                    <ProductGradientImage
                      src="/images/specializations/defi_yield_farming_1791357364300.jpg"
                      alt="DeFi Yield Farming"
                      category="WEB3"
                      title="DeFi Yield Farming"
                      height="220px"
                    />
                    <div className="absolute top-2.5 left-2.5 bg-black text-[#FFD700] border border-[#FFD700] text-[10px] font-black uppercase px-2.5 py-1 rounded-md tracking-wider z-10 shadow-md pointer-events-none">
                      {isAcademyPaid ? '✅ ACCESS GRANTED' : '🔒 LOCKED ACCESS'}
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-4">
                  <h3 className="text-white font-black text-base uppercase tracking-tight group-hover:text-[#FFD700] transition-colors">
                    DeFi Yield Farming
                  </h3>
                </div>
              </div>

              <div className="p-4 pt-0">
                {isAcademyPaid ? (
                  <button
                    type="button"
                    style={{ pointerEvents: 'auto', position: 'relative', zIndex: 9999, cursor: 'pointer', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleScrollToAcademy();
                    }}
                    className="bg-[#FFD700] text-black hover:bg-yellow-400 text-xs font-black uppercase tracking-wider w-full py-3.5 rounded-xl transition duration-200 active:scale-[0.98] flex items-center justify-center shadow-md shadow-yellow-500/10 border-2 border-yellow-300"
                  >
                    ✅ ACCESS NOW
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      e.currentTarget.dataset.origLabel = e.currentTarget.dataset.origLabel || e.currentTarget.textContent || '';
                      e.currentTarget.style.background = '#00ff00';
                      e.currentTarget.textContent = 'TAPPED - OPENING...';
                      console.log('LOCK TAPPED', 'academy_bundle');
                      handlePiPayment({ id: 'academy_bundle', title: 'DeFi Yield Farming (Academy)', piPrice: 2 });
                    }}
                    style={{ pointerEvents: 'auto', position: 'relative', zIndex: 9999, cursor: 'pointer', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
                    className="bg-[#FFD700] text-black hover:bg-yellow-400 text-xs font-black uppercase tracking-wider w-full py-3.5 rounded-xl transition duration-200 active:scale-[0.98] flex items-center justify-center shadow-md shadow-yellow-500/10 border-2 border-yellow-300"
                  >
                    🔒 LOCK - 2 Pi
                  </button>
                )}
              </div>
            </div>

            {/* Track 3: Smart Contract Development & Architecture */}
            <div style={{ pointerEvents: 'auto', position: 'relative', zIndex: 1 }} className="group bg-[#0e0e0e] hover:bg-[#131313] rounded-2xl border border-zinc-800 hover:border-[#FFD700] transition duration-300 flex flex-col justify-between shadow-xl">
              <div>
                <div className="p-3">
                  <div className="relative w-full rounded-[16px] overflow-hidden shadow-lg border border-zinc-800 bg-zinc-950">
                    <ProductGradientImage
                      src="/images/specializations/smart_contract_solidity_1791357396617.jpg"
                      alt="Smart Contract Development"
                      category="WEB3"
                      title="Smart Contract Development"
                      height="220px"
                    />
                    <div className="absolute top-2.5 left-2.5 bg-black text-[#FFD700] border border-[#FFD700] text-[10px] font-black uppercase px-2.5 py-1 rounded-md tracking-wider z-10 shadow-md pointer-events-none">
                      {isAcademyPaid ? '✅ ACCESS GRANTED' : '🔒 LOCKED ACCESS'}
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-4">
                  <h3 className="text-white font-black text-base uppercase tracking-tight group-hover:text-[#FFD700] transition-colors">
                    Smart Contract Development
                  </h3>
                </div>
              </div>

              <div className="p-4 pt-0">
                {isAcademyPaid ? (
                  <button
                    type="button"
                    style={{ pointerEvents: 'auto', position: 'relative', zIndex: 9999, cursor: 'pointer', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleScrollToAcademy();
                    }}
                    className="bg-[#FFD700] text-black hover:bg-yellow-400 text-xs font-black uppercase tracking-wider w-full py-3.5 rounded-xl transition duration-200 active:scale-[0.98] flex items-center justify-center shadow-md shadow-yellow-500/10 border-2 border-yellow-300"
                  >
                    ✅ ACCESS NOW
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      e.currentTarget.dataset.origLabel = e.currentTarget.dataset.origLabel || e.currentTarget.textContent || '';
                      e.currentTarget.style.background = '#00ff00';
                      e.currentTarget.textContent = 'TAPPED - OPENING...';
                      console.log('LOCK TAPPED', 'academy_bundle');
                      handlePiPayment({ id: 'academy_bundle', title: 'Smart Contract Development (Academy)', piPrice: 2 });
                    }}
                    style={{ pointerEvents: 'auto', position: 'relative', zIndex: 9999, cursor: 'pointer', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
                    className="bg-[#FFD700] text-black hover:bg-yellow-400 text-xs font-black uppercase tracking-wider w-full py-3.5 rounded-xl transition duration-200 active:scale-[0.98] flex items-center justify-center shadow-md shadow-yellow-500/10 border-2 border-yellow-300"
                  >
                    🔒 LOCK - 2 Pi
                  </button>
                )}
              </div>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
};
