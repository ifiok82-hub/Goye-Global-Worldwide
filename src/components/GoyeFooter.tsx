import React from 'react';
import { QrCode } from 'lucide-react';

interface GoyeFooterProps {
  setTab: (tab: string) => void;
  onOpenConsultation?: () => void;
  onLogoTap?: () => void;
}

export const GoyeFooter: React.FC<GoyeFooterProps> = ({
  setTab,
  onLogoTap,
}) => {
  const handleNav = (tabKey: string, e: React.MouseEvent) => {
    e.preventDefault();
    setTab(tabKey);
    window.location.hash = tabKey;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#000000] text-gray-400 text-xs border-t border-[#FFD700]/30 pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">

        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">

          {/* About Us */}
          <div className="space-y-4 md:col-span-1">
            <div
              onClick={onLogoTap}
              style={{ cursor: 'pointer' }}
              title="GOYE Store"
              className="flex items-center gap-3 select-none transition-transform active:scale-95"
            >
              <div className="w-9 h-9 rounded-xl bg-[#FFD700] flex items-center justify-center font-black text-black text-lg shadow-lg">
                🌎
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-black text-white tracking-tight">
                  GOYE <span className="text-[#FFD700]">STORE</span>
                </span>
                <span className="text-[9px] font-extrabold uppercase tracking-widest text-[#FFD700]/80 -mt-1">
                  Sirwise AI WEB3 Academy
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs text-gray-300 leading-relaxed">
              <p className="font-bold text-white text-[11px] uppercase tracking-wider text-[#FFD700]">
                GOYE Store · Sirwise AI WEB3 Academy · GOYE SERVICES HUB
              </p>
              <p className="text-[#FFD700] font-semibold">
                Learn. Work. Earn. Care. Together.
              </p>
              <p>
                Goyedagosmess Enterprise (CAC BN3583878) powers Goye Store, Sirwise AI WEB3 Academy, and Goye Services Hub.
              </p>
            </div>

            <div className="space-y-1 text-[11px] font-mono text-gray-400 pt-1">
              <p>Website: <a href="https://gasv.store" className="text-[#FFD700] hover:underline">https://gasv.store</a></p>
              <p>Contact: <a href="mailto:ifiok82@gmail.com" className="text-[#FFD700] hover:underline">ifiok82@gmail.com</a></p>
              <p>WhatsApp: <a href="https://wa.me/2348033584736" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">+2348033584736</a></p>
            </div>
          </div>

          {/* Platform Navigation */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-white">Platform Menu</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <button type="button" onClick={(e) => handleNav('home', e)} className="hover:text-[#FFD700] font-bold text-left transition cursor-pointer">
                  Sirwise AI Classroom
                </button>
              </li>
              <li>
                <button type="button" onClick={(e) => handleNav('specializations', e)} className="hover:text-[#FFD700] font-bold text-left transition cursor-pointer">
                  Specializations
                </button>
              </li>
              <li>
                <button type="button" onClick={(e) => handleNav('courses', e)} className="hover:text-[#FFD700] font-bold text-left transition cursor-pointer">
                  Courses
                </button>
              </li>
              <li>
                <button type="button" onClick={(e) => handleNav('services', e)} className="hover:text-[#FFD700] font-bold text-left transition cursor-pointer">
                  Global Store &amp; eSIM (Pi)
                </button>
              </li>
              <li>
                <button type="button" onClick={(e) => handleNav('verify', e)} className="hover:text-[#FFD700] font-bold text-left transition cursor-pointer">
                  Verify Certificate
                </button>
              </li>
              <li>
                <button type="button" onClick={(e) => handleNav('contact', e)} className="hover:text-[#FFD700] font-bold text-left transition cursor-pointer">
                  Contact Support
                </button>
              </li>
            </ul>
          </div>

          {/* Legal Pages Menu */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-white">Compliance &amp; Legal</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="/about"
                  onClick={(e) => handleNav('contact', e)}
                  className="hover:text-[#FFD700] font-bold block transition"
                >
                  About
                </a>
              </li>
              <li>
                <a
                  href="/terms"
                  onClick={(e) => handleNav('terms', e)}
                  className="hover:text-[#FFD700] font-bold block transition"
                >
                  Terms
                </a>
              </li>
              <li>
                <a
                  href="/privacy"
                  onClick={(e) => handleNav('privacy', e)}
                  className="hover:text-[#FFD700] font-bold block transition"
                >
                  Privacy
                </a>
              </li>
              <li>
                <a
                  href="/refund"
                  onClick={(e) => handleNav('refund', e)}
                  className="hover:text-[#FFD700] font-bold block transition"
                >
                  Refund
                </a>
              </li>
            </ul>

            <div className="pt-2 text-[11px] text-gray-400 leading-relaxed">
              Global e-learning, digital products, and Web3 education on Pi Network Testnet.
            </div>
          </div>

          {/* Official Pi Network & Support Box */}
          <div className="space-y-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-white">Pi Network Payment</h4>

            <div className="flex flex-wrap gap-2">
              <span className="bg-[#111] border border-[#FFD700] text-[10px] font-black text-[#FFD700] px-2.5 py-1 rounded">Pi Network Testnet</span>
              <span className="bg-[#111] border border-[#FFD700]/40 text-[10px] font-black text-[#FFD700] px-2.5 py-1 rounded">Pi Browser App</span>
            </div>

            <div className="bg-gradient-to-br from-[#111] to-[#1a1400] border border-[#FFD700]/40 p-3.5 rounded-2xl flex flex-col items-center justify-center text-center space-y-2">
              <h4 className="text-[10px] font-black uppercase text-[#FFD700] flex items-center gap-1">
                <QrCode size={12} />
                <span>Support Contact</span>
              </h4>
              <p className="text-[10px] text-gray-300 font-mono">
                ifiok82@gmail.com
              </p>
              <p className="text-[10px] text-emerald-400 font-mono">
                WhatsApp: +2348033584736
              </p>
            </div>
          </div>

        </div>

        {/* Legal Menu Line */}
        <div className="pt-6 border-t border-zinc-900 text-center">
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 text-xs font-bold text-gray-300">
            <a
              href="/about"
              onClick={(e) => handleNav('contact', e)}
              className="hover:text-[#FFD700] transition"
            >
              About
            </a>
            <span className="text-zinc-700">|</span>
            <a
              href="/terms"
              onClick={(e) => handleNav('terms', e)}
              className="hover:text-[#FFD700] transition"
            >
              Terms
            </a>
            <span className="text-zinc-700">|</span>
            <a
              href="/privacy"
              onClick={(e) => handleNav('privacy', e)}
              className="hover:text-[#FFD700] transition"
            >
              Privacy
            </a>
            <span className="text-zinc-700">|</span>
            <a
              href="/refund"
              onClick={(e) => handleNav('refund', e)}
              className="hover:text-[#FFD700] transition"
            >
              Refund
            </a>
          </div>
        </div>

        {/* Legal Footer Line */}
        <div className="pt-4 border-t border-[#FFD700]/10 flex flex-col items-center justify-between gap-2 text-[11px] text-gray-400 text-center">
          <p className="leading-relaxed max-w-5xl font-medium text-gray-300">
            © 2026 Goyedagosmess Enterprise (CAC BN3583878) | GOYE Store · Sirwise AI WEB3 Academy · GOYE SERVICES HUB | Learn. Work. Earn. Care. Together.
          </p>
          <p className="text-[10px] font-mono text-[#FFD700]/80">
            ifiok82@gmail.com · +2348033584736 · https://gasv.store · Build GASV-PINET-LINKED
          </p>
        </div>

      </div>
    </footer>
  );
};
