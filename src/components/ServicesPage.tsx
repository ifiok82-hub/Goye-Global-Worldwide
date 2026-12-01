import React, { useEffect, useState } from 'react';
import { SPECIALIZATIONS, Specialization } from '../data/specializations';
import { startPiPayment } from '../lib/piPayment';
import ProductGradientImage from './ProductGradientImage';

interface ServicesPageProps {
  onBack?: () => void;
  onSelectService: (service: Specialization) => void;
  onNavigateTab?: (newTab: string) => void;
  onPurchaseProduct?: (prod: any) => void;
}

export const ServicesPage: React.FC<ServicesPageProps> = ({
  onBack,
  onSelectService,
  onNavigateTab,
  onPurchaseProduct
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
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

  const categories = ['ALL', 'WEB3', 'AI', 'Design & Branding', 'Marketing', 'Digital Operations', 'Academy'];

  const filtered = selectedCategory === 'ALL'
    ? SPECIALIZATIONS
    : SPECIALIZATIONS.filter(s => s.category === selectedCategory);

  const handlePiPayment = (product: { id: string; title: string; piPrice: number }) => {
    startPiPayment(product, () => {
      setUnlockTick((t) => t + 1);
    });
  };

  return (
    <div className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
      {/* Top Bar with Back Button */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          style={{ position: 'relative', zIndex: 10, pointerEvents: 'auto', cursor: 'pointer' }}
          className="text-gray-400 hover:text-white text-xs font-bold uppercase tracking-wider bg-zinc-900 border border-zinc-800 px-4 py-2 rounded-xl transition cursor-pointer"
        >
          ← Back to Overview
        </button>
      </div>

      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <h1 className="text-3xl sm:text-5xl font-black text-white uppercase tracking-tight">
          All Certified Specializations
        </h1>
      </div>

      {/* Categories */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            style={{ position: 'relative', zIndex: 10, pointerEvents: 'auto', cursor: 'pointer' }}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition duration-150 cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[#FFD700] text-black shadow-lg shadow-yellow-500/20 font-black'
                : 'bg-zinc-900 text-gray-400 hover:text-white border border-zinc-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid: Image + Title + Button */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((service) => {
          const hasPaidAccess = typeof window !== 'undefined' && (
            localStorage.getItem(`paid_${service.id}`) === 'true' ||
            localStorage.getItem(`unlocked_${service.id}`) === 'true'
          );

          return (
            <div
              key={service.id}
              style={{ pointerEvents: 'auto', position: 'relative', zIndex: 1 }}
              className="bg-[#0e0e0e] rounded-2xl p-5 flex flex-col justify-between border border-zinc-800 shadow-xl"
            >
              {/* 1. Image with LOCKED ACCESS Badge */}
              <div className="relative w-full rounded-[16px] overflow-hidden shadow-lg border border-zinc-800 bg-zinc-950 mb-4">
                <ProductGradientImage
                  src={service.image}
                  alt={service.imageAlt || service.title}
                  category={service.category}
                  title={service.title}
                  height="220px"
                />
                <div className="absolute top-2.5 left-2.5 bg-black text-[#FFD700] border border-[#FFD700] text-[10px] font-black uppercase px-2.5 py-1 rounded-md tracking-wider z-10 shadow-md pointer-events-none">
                  {hasPaidAccess ? '✅ ACCESS GRANTED' : '🔒 LOCKED ACCESS'}
                </div>
              </div>

              {/* 2. Title */}
              <h3 className="text-white font-black text-base uppercase tracking-tight mb-4 line-clamp-2">
                {service.title}
              </h3>

              {/* 3. Button */}
              {hasPaidAccess ? (
                <button
                  type="button"
                  style={{ pointerEvents: 'auto', position: 'relative', zIndex: 9999, cursor: 'pointer', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onSelectService(service);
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
                    console.log('LOCK TAPPED', service.id);
                    handlePiPayment({ id: service.id, title: service.title, piPrice: service.piPrice });
                  }}
                  style={{ pointerEvents: 'auto', position: 'relative', zIndex: 9999, cursor: 'pointer', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
                  className="w-full font-black uppercase text-xs tracking-widest py-3.5 rounded-xl transition duration-200 active:scale-95 shadow-md flex items-center justify-center bg-[#FFD700] hover:bg-yellow-400 text-black shadow-yellow-500/20"
                >
                  🔒 LOCK - {service.piPrice} Pi
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ServicesPage;
