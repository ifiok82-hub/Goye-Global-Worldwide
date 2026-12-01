import React, { useEffect, useState } from 'react';
import { startPiPayment } from '../lib/piPayment';
import ProductGradientImage from './ProductGradientImage';

export interface ProductItem {
  id: string;
  name: string;
  title?: string;
  slug?: string;
  piPrice?: number;
  isLocked?: boolean;
  is_locked?: boolean;
  preview_image?: string;
  image?: string;
  badge?: string;
  description?: string;
  features?: string[];
  icon?: string;
  category?: string;
  downloadUrl?: string;
  filePath?: string;
}

interface ProductCardProps {
  product: ProductItem;
  onSelect?: (product: ProductItem) => void;
}

function isProductLocked(productId: string): boolean {
  if (typeof window === 'undefined') return true;
  return (
    localStorage.getItem(`paid_${productId}`) !== 'true' &&
    localStorage.getItem(`unlocked_${productId}`) !== 'true'
  );
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onSelect }) => {
  const [isLocked, setIsLocked] = useState<boolean>(() => isProductLocked(product.id));

  useEffect(() => {
    const syncLock = () => setIsLocked(isProductLocked(product.id));
    syncLock();
    window.addEventListener('piProductUnlocked', syncLock);
    window.addEventListener('storage', syncLock);
    return () => {
      window.removeEventListener('piProductUnlocked', syncLock);
      window.removeEventListener('storage', syncLock);
    };
  }, [product.id]);

  const parsedPrice = Number(product.piPrice);
  const finalPiPrice = Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : 2;
  const prodName = product.name || product.title || 'Digital Product';

  const handlePiPayment = (prod: { id: string; title: string; piPrice: number }) => {
    startPiPayment(prod, () => {
      localStorage.setItem(`paid_${prod.id}`, 'true');
      localStorage.setItem(`unlocked_${prod.id}`, 'true');
      setIsLocked(false);
    });
  };

  return (
    <div style={{ pointerEvents: 'auto', position: 'relative', zIndex: 1 }} className="bg-[#0e0e0e] rounded-2xl p-5 flex flex-col justify-between border border-zinc-800 shadow-xl">
      {/* 1. Image with LOCKED ACCESS Badge */}
      <div className="relative w-full rounded-[16px] overflow-hidden shadow-lg border border-zinc-800 bg-zinc-950 mb-4">
        <ProductGradientImage
          src={product.image || product.preview_image}
          alt={prodName}
          category={product.category}
          title={prodName}
          height="220px"
        />

        {/* Badge: Strictly 🔒 LOCKED ACCESS */}
        <div className="absolute top-2.5 left-2.5 bg-black text-[#FFD700] border border-[#FFD700] text-[10px] font-black uppercase px-2.5 py-1 rounded-md tracking-wider z-10 shadow-md pointer-events-none">
          {isLocked ? '🔒 LOCKED ACCESS' : '✅ ACCESS GRANTED'}
        </div>
      </div>

      {/* 2. Title */}
      <h3 className="text-white font-black text-base uppercase tracking-tight mb-4 line-clamp-2">
        {prodName}
      </h3>

      {/* 3. Button: Click directly triggers Pi payment */}
      {isLocked ? (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.dataset.origLabel = e.currentTarget.dataset.origLabel || e.currentTarget.textContent || '';
            e.currentTarget.style.background = '#00ff00';
            e.currentTarget.textContent = 'TAPPED - OPENING...';
            console.log('LOCK TAPPED', product.id);
            handlePiPayment({ id: product.id, title: prodName, piPrice: finalPiPrice });
          }}
          style={{ pointerEvents: 'auto', position: 'relative', zIndex: 9999, cursor: 'pointer', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
          className="w-full font-black uppercase text-xs tracking-widest py-3.5 rounded-xl transition duration-200 active:scale-95 shadow-md flex items-center justify-center bg-[#FFD700] hover:bg-yellow-400 text-black shadow-yellow-500/20"
        >
          🔒 LOCK - {finalPiPrice} Pi
        </button>
      ) : (
        <button
          type="button"
          style={{ pointerEvents: 'auto', position: 'relative', zIndex: 9999, cursor: 'pointer', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (product.downloadUrl) {
              window.location.href = product.downloadUrl;
            } else if (onSelect) {
              onSelect(product);
            }
          }}
          className="w-full font-black uppercase text-xs tracking-widest py-3.5 rounded-xl transition duration-200 active:scale-95 shadow-md flex items-center justify-center bg-[#FFD700] hover:bg-yellow-400 text-black shadow-yellow-500/20"
        >
          ✅ ACCESS NOW
        </button>
      )}
    </div>
  );
};

export default ProductCard;
