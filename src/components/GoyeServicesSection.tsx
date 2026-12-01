import React, { useEffect, useState } from 'react';
import { GOYE_SERVICES, GoyeService } from '../data/goyeServices';
import { Layers, Bot, Globe, Code, MessageSquare, Zap, Target, Search, Sparkles } from 'lucide-react';
import { startPiPayment } from '../lib/piPayment';
import ProductGradientImage from './ProductGradientImage';

interface GoyeServicesSectionProps {
  onSelectService: (serviceSlug: string) => void;
  onRequestQuote: (serviceTitle: string) => void;
}

export const GoyeServicesSection: React.FC<GoyeServicesSectionProps> = ({
  onSelectService,
  onRequestQuote: _onRequestQuote
}) => {
  const [, setUnlockTick] = useState(0);

  useEffect(() => {
    const syncUnlock = () => setUnlockTick((t) => t + 1);
    window.addEventListener('piProductUnlocked', syncUnlock);
    window.addEventListener('storage', syncUnlock);
    return () => {
      window.removeEventListener('piProductUnlocked', syncUnlock);
      window.removeEventListener('storage', syncUnlock);
    };
  }, []);

  const getIcon = (name: string) => {
    switch (name) {
      case 'Globe': return <Globe size={28} className="text-[#FFD700]" />;
      case 'Code': return <Code size={28} className="text-[#FFD700]" />;
      case 'Bot': return <Bot size={28} className="text-[#FFD700]" />;
      case 'Zap': return <Zap size={28} className="text-[#FFD700]" />;
      case 'MessageSquare': return <MessageSquare size={28} className="text-[#FFD700]" />;
      case 'Target': return <Target size={28} className="text-[#FFD700]" />;
      case 'Search': return <Search size={28} className="text-[#FFD700]" />;
      case 'Sparkles': return <Sparkles size={28} className="text-[#FFD700]" />;
      default: return <Layers size={28} className="text-[#FFD700]" />;
    }
  };

  const handlePiPayment = (product: { id: string; title: string; piPrice: number }) => {
    startPiPayment(product, () => {
      localStorage.setItem(`paid_service_${product.id}`, 'true');
      setUnlockTick((t) => t + 1);
    });
  };

  return (
    <section id="services" className="py-20 bg-slate-950 text-white relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-[#FFD700] text-xs font-bold uppercase tracking-widest">
            <span>GOYE DIGITAL · B2B SOLUTIONS</span>
          </div>
          
          <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight">
            Build. Automate. <span className="text-[#FFD700]">Grow.</span>
          </h2>
        </div>

        {/* Detailed Service Cards Grid - SHOW ONLY Image/Icon + Title + Button */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {GOYE_SERVICES.map((serv: GoyeService) => {
            const hasPaidAccess = typeof window !== 'undefined' && (
              localStorage.getItem(`paid_service_${serv.id}`) === 'true' ||
              localStorage.getItem(`paid_${serv.id}`) === 'true' ||
              localStorage.getItem(`unlocked_${serv.id}`) === 'true'
            );

            return (
              <div
                key={serv.id}
                style={{ pointerEvents: 'auto', position: 'relative', zIndex: 1 }}
                className="bg-[#0e0e0e] rounded-2xl p-5 flex flex-col justify-between border border-zinc-800 shadow-xl"
              >
                {/* 1. Image Container with LOCKED ACCESS Badge */}
                <div className="relative w-full rounded-[16px] overflow-hidden shadow-lg border border-zinc-800 bg-zinc-950 mb-4">
                  {serv.image ? (
                    <ProductGradientImage
                      src={serv.image}
                      alt={serv.title}
                      category={serv.category}
                      title={serv.title}
                      height="190px"
                    />
                  ) : (
                    <div className="w-full h-[190px] flex items-center justify-center">
                      <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                        {getIcon(serv.iconName)}
                      </div>
                    </div>
                  )}
                  <div className="absolute top-2.5 left-2.5 bg-black text-[#FFD700] border border-[#FFD700] text-[10px] font-black uppercase px-2.5 py-1 rounded-md tracking-wider z-10 shadow-md pointer-events-none">
                    {hasPaidAccess ? '✅ ACCESS GRANTED' : '🔒 LOCKED ACCESS'}
                  </div>
                </div>

                {/* 2. Title */}
                <h3 className="text-white font-black text-base uppercase tracking-tight mb-4 line-clamp-2">
                  {serv.title}
                </h3>

                {/* 3. Button: 🔒 LOCK - 2 Pi */}
                {hasPaidAccess ? (
                  <button
                    type="button"
                    style={{ pointerEvents: 'auto', position: 'relative', zIndex: 9999, cursor: 'pointer', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onSelectService(serv.slug);
                    }}
                    className="w-full font-black uppercase text-xs tracking-widest py-3.5 rounded-xl transition duration-200 active:scale-95 shadow-md flex items-center justify-center bg-[#FFD700] hover:bg-yellow-400 text-black shadow-yellow-500/20"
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
                      console.log('LOCK TAPPED', serv.id);
                      handlePiPayment({ id: serv.id, title: serv.title, piPrice: serv.piPrice || 2 });
                    }}
                    style={{ pointerEvents: 'auto', position: 'relative', zIndex: 9999, cursor: 'pointer', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
                    className="w-full font-black uppercase text-xs tracking-widest py-3.5 rounded-xl transition duration-200 active:scale-95 shadow-md flex items-center justify-center bg-[#FFD700] hover:bg-yellow-400 text-black shadow-yellow-500/20"
                  >
                    🔒 LOCK - {serv.piPrice || 2} Pi
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
