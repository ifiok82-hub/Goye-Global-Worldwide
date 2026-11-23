import React, { useState, useEffect } from 'react';
import { ShieldCheck, Key, RefreshCw, Play } from 'lucide-react';
import { PI_APP_ID, isPiEnvironment } from '../lib/piAuth';
import { startPiPayment } from '../lib/piPayment';

export default function AdminSettings() {
  const [piServerKeyConfigured, setPiServerKeyConfigured] = useState<boolean | null>(null);
  const [keyPrefix, setKeyPrefix] = useState('');
  const [diagState, setDiagState] = useState<{
    running: boolean;
    authStatus: string;
    completionStatus: string;
    logs: string[];
  }>({
    running: false,
    authStatus: 'IDLE',
    completionStatus: 'IDLE',
    logs: [],
  });

  const checkHealth = () => {
    setPiServerKeyConfigured(null);
    fetch('/api/pi/approve')
      .then((r) => r.json())
      .then((d) => {
        setPiServerKeyConfigured(Boolean(d?.hasKey));
        setKeyPrefix(d?.keyPrefix || '');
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
              <strong className="text-white">Server PI_API_KEY:</strong>{' '}
              <span className={piServerKeyConfigured ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                {piServerKeyConfigured === null
                  ? 'Checking server env...'
                  : piServerKeyConfigured
                  ? `CONFIGURED IN VERCEL ENV (${keyPrefix}...)`
                  : 'NOT SET — Add PI_API_KEY in Vercel Environment Variables'}
              </span>
            </p>
            <p className="text-gray-400 text-[11px]">
              PI_API_KEY is read strictly from server-side process.env.PI_API_KEY and is never stored in browser storage.
            </p>
          </div>
        </div>

        <div id="pi-testnet-bottom" className="bg-[#111] border-2 border-dashed border-[#FFD700] rounded-2xl p-5 space-y-4">
          <p className="text-[#FFD700] text-xs font-mono uppercase tracking-widest text-center font-bold">
            PI TESTNET DIAGNOSTIC
          </p>
          <h3 className="text-white font-black text-base text-center">
            0.01 Pi Testnet Diagnostic Payment
          </h3>
          <div className="bg-black/80 rounded-xl p-4 border border-[#333] space-y-2 font-mono text-xs">
            <div className="flex justify-between">
              <span className="text-gray-400">SDK:</span>
              <span className={(window as any).Pi ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
                {(window as any).Pi ? 'LOADED' : 'OPEN IN PI BROWSER'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Auth Status:</span>
              <span className="text-white font-bold">{diagState.authStatus}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Completion Status:</span>
              <span className="text-white font-bold">{diagState.completionStatus}</span>
            </div>
            {diagState.logs.length > 0 && (
              <div className="bg-[#111] p-2.5 rounded-lg border border-[#333] text-[11px] max-h-32 overflow-y-auto mt-2 text-gray-300 space-y-1">
                {diagState.logs.map((log, idx) => (
                  <div key={idx}>{log}</div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={diagState.running}
            onClick={async () => {
              if (!(window as any).Pi || !isPiEnvironment()) {
                console.warn('Open inside Pi Browser to test 0.01 Pi payment');
                return;
              }
              setDiagState({
                running: true,
                authStatus: 'RUNNING',
                completionStatus: 'WAITING',
                logs: [`[${new Date().toLocaleTimeString()}] Starting 0.01 Pi Testnet diagnostic`],
              });
              const ok = await startPiPayment(
                { id: 'pi-testnet-diagnostic', title: 'Pi Testnet Diagnostic (0.01 Pi)', piPrice: 0.01 },
                (txid) => {
                  setDiagState((prev) => ({
                    ...prev,
                    running: false,
                    authStatus: 'DONE',
                    completionStatus: `COMPLETED (${txid || 'ok'})`,
                    logs: [...prev.logs, `[${new Date().toLocaleTimeString()}] Completed: ${txid || 'ok'}`],
                  }));
                },
                {
                  onCancel: () => {
                    setDiagState((prev) => ({
                      ...prev,
                      running: false,
                      authStatus: 'CANCELLED',
                      logs: [...prev.logs, `[${new Date().toLocaleTimeString()}] Cancelled`],
                    }));
                  },
                  onError: (err) => {
                    setDiagState((prev) => ({
                      ...prev,
                      running: false,
                      authStatus: 'ERROR',
                      logs: [...prev.logs, `[${new Date().toLocaleTimeString()}] Error: ${err?.message || err}`],
                    }));
                  },
                }
              );
              if (!ok) {
                setDiagState((prev) => ({ ...prev, running: false }));
              }
            }}
            className="bg-[#FFD700] hover:bg-yellow-400 text-black w-full p-4 rounded-xl font-black text-sm cursor-pointer border-none transition shadow-lg disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Play size={18} />
            START 0.01 PI TESTNET DIAGNOSTIC
          </button>
        </div>
      </div>
    </div>
  );
}
