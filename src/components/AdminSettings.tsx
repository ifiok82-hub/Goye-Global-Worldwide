import React, { useState, useEffect } from 'react';
import { ShieldCheck, Key, RefreshCw } from 'lucide-react';
import { PI_APP_ID } from '../lib/piAuth';

export default function AdminSettings() {
  const [piServerKeyConfigured, setPiServerKeyConfigured] = useState<boolean | null>(null);

  const checkHealth = () => {
    setPiServerKeyConfigured(null);
    fetch('/api/pi?action=health')
      .then((r) => r.json())
      .then((d) => {
        setPiServerKeyConfigured(Boolean(d?.hasKey));
      })
      .catch(() => setPiServerKeyConfigured(false));
  };

  useEffect(() => {
    try {
      localStorage.removeItem('PI_API_KEY');
      localStorage.removeItem('pi_api_key');
    } catch {}
    checkHealth();
  }, []);

  return (
    <div className="bg-[#0a0a0a] text-white min-h-screen p-4 sm:p-6 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-[#111] border border-[#FFD700]/30 rounded-2xl p-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <div className="flex items-center gap-2 text-[#FFD700] text-xs font-black uppercase tracking-widest mb-1">
                <ShieldCheck size={16} /> Pi Testnet Administration
              </div>
              <h1 className="text-2xl font-black text-white">Pi Network Testnet Settings</h1>
              <p className="text-gray-400 text-xs mt-1">
                ONE App, ONE Key, ONE Flow — Strictly Pi Testnet (sandbox: true)
              </p>
            </div>
            <button
              type="button"
              onClick={checkHealth}
              className="bg-[#FFD700] hover:bg-yellow-400 text-black font-black px-5 py-2.5 rounded-xl transition flex items-center gap-2 text-sm cursor-pointer"
            >
              <RefreshCw size={16} />
              Refresh Health
            </button>
          </div>
        </div>

        <div className="bg-[#111] border border-[#FFD700] rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-[#FFD700] font-bold text-base border-b border-[#222] pb-3">
            <Key size={18} />
            <span>Pi App &amp; Backend Status</span>
          </div>

          <div className="bg-black/60 border border-[#FFD700]/30 rounded-xl p-4 space-y-2 text-xs">
            <p className="text-gray-300">
              <strong className="text-white">PI_APP_ID:</strong>{' '}
              <span className="font-mono text-[#FFD700]">{PI_APP_ID}</span>
            </p>
            <p className="text-gray-300">
              <strong className="text-white">Mode:</strong>{' '}
              <span className="text-amber-400 font-bold">Pi Testnet (sandbox: true)</span>
            </p>
            <p className="text-gray-300">
              <strong className="text-white">Server API Key:</strong>{' '}
              <span className={piServerKeyConfigured ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                {piServerKeyConfigured === null
                  ? 'Checking server env...'
                  : piServerKeyConfigured
                  ? 'CONFIGURED IN SERVER ENV'
                  : 'NOT SET — Add PI_API_KEY in Vercel Environment Variables'}
              </span>
            </p>
            <p className="text-gray-400 text-[11px]">
              Server API keys are read strictly from server environment variables and are never printed, logged, or stored in browser storage. Use the single test payment button in the page footer to run a 1.0 Pi Testnet transaction.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
