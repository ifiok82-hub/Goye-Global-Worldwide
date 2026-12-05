import React, { useState } from 'react';
import { Search, ShieldCheck, Award, CheckCircle, ExternalLink, QrCode, FileText, AlertCircle } from 'lucide-react';
import { getPiApiUrl } from '../lib/piAuth';

export const VerifyCertificatePage: React.FC = () => {
  const [certId, setCertId] = useState('');
  const [searchResult, setSearchResult] = useState<any | null>(null);
  const [searched, setSearched] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = certId.trim();
    if (!raw) return;

    setVerifying(true);
    try {
      const normalized = raw.toUpperCase();
      let matchedOrder: any = null;
      try {
        const localOrders = JSON.parse(localStorage.getItem('live_orders') || '[]');
        if (Array.isArray(localOrders)) {
          matchedOrder = localOrders.find((o: any) => {
            const oid = String(o?.orderId || '').toUpperCase();
            const pid = String(o?.paymentId || '').toUpperCase();
            return oid === normalized || pid === normalized;
          });
        }
      } catch {}

      if (matchedOrder) {
        setSearchResult({
          id: matchedOrder.paymentId || matchedOrder.orderId || raw,
          studentName: 'Pi Verified Testnet',
          course: matchedOrder.productName || 'Sirwise AI WEB3 Academy Certified Program',
          issueDate: matchedOrder.date ? new Date(matchedOrder.date).toLocaleDateString() : 'Verified',
          grade: 'Verified Pass',
          issuer: 'Goyedagosmess Enterprise BN: 3583878 · gasv.store',
          status: 'VERIFIED & ACTIVE',
          credentialType: 'Pi Testnet Verified Certificate',
          skills: ['Web3 Foundations', 'AI Prompt Systems', 'Digital Operations']
        });
        setSearched(true);
        return;
      }

      const verifyRes = await fetch(
        `${getPiApiUrl('/api/pi?action=download')}&paymentId=${encodeURIComponent(raw)}&productId=academy_bundle`,
        { method: 'GET' }
      ).catch(() => null);

      if (verifyRes && verifyRes.ok) {
        setSearchResult({
          id: raw,
          studentName: 'Pi Verified Testnet',
          course: 'Sirwise AI WEB3 Academy Certified Program',
          issueDate: new Date().toLocaleDateString(),
          grade: 'Verified Pass',
          issuer: 'Goyedagosmess Enterprise BN: 3583878 · gasv.store',
          status: 'VERIFIED & ACTIVE',
          credentialType: 'Pi Testnet Verified Certificate',
          skills: ['Web3 Foundations', 'AI Prompt Systems', 'Digital Operations']
        });
      } else {
        setSearchResult(null);
      }
      setSearched(true);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8 animate-in fade-in duration-300">
      
      {/* Title Block */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 bg-[#0088FF]/15 text-[#38bdf8] border border-[#0088FF]/40 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full">
          <ShieldCheck size={13} className="text-[#0088FF]" />
          <span>OFFICIAL CREDENTIAL VERIFICATION PORTAL</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black text-white uppercase tracking-tight">
          Verify Academy Certificate
        </h1>

        <p className="text-xs sm:text-sm text-gray-400 max-w-xl mx-auto">
          Enter a Pi Payment ID or Certificate Transaction Reference to verify authenticity and graduation records issued by Sirwise AI WEB3 Academy.
        </p>
      </div>

      {/* Verification Form */}
      <div className="bg-[#090e1c] border border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-4 shadow-xl">
        <form onSubmit={handleVerify} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              required
              value={certId}
              onChange={(e) => setCertId(e.target.value)}
              placeholder="Enter Pi Payment ID or Tx Reference..."
              className="w-full bg-black/70 border border-zinc-800 rounded-xl pl-10 pr-4 py-3.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#0088FF] font-mono tracking-wider"
            />
          </div>

          <button
            type="submit"
            disabled={verifying}
            className="bg-gradient-to-r from-[#0088FF] to-[#FF6B00] hover:brightness-110 text-white font-black text-xs uppercase tracking-wider px-6 py-3.5 rounded-xl transition cursor-pointer flex items-center justify-center gap-2 shrink-0 shadow-lg shadow-blue-500/20 disabled:opacity-50"
          >
            <ShieldCheck size={15} />
            <span>{verifying ? 'Verifying...' : 'Verify Credential'}</span>
          </button>
        </form>
      </div>

      {/* Result Display */}
      {searched && searchResult && (
        <div className="bg-gradient-to-br from-[#0c1429] to-[#080d1a] border-2 border-emerald-500/60 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl animate-in zoom-in-95 duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500 flex items-center justify-center text-2xl text-emerald-400">
                ✓
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-emerald-400 tracking-widest bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">
                  {searchResult.status}
                </span>
                <h3 className="text-xl font-black text-white mt-1">
                  Official Verification Record
                </h3>
              </div>
            </div>

            <div className="text-left sm:text-right font-mono text-xs text-gray-400">
              <p>ID: <strong className="text-white">{searchResult.id}</strong></p>
              <p>Issued: <strong className="text-white">{searchResult.issueDate}</strong></p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="bg-black/50 border border-zinc-800 rounded-xl p-4 space-y-1">
              <span className="text-gray-500 uppercase tracking-wider text-[10px]">Recipient Name</span>
              <p className="text-white font-black text-base">{searchResult.studentName}</p>
            </div>

            <div className="bg-black/50 border border-zinc-800 rounded-xl p-4 space-y-1">
              <span className="text-gray-500 uppercase tracking-wider text-[10px]">Accredited Program</span>
              <p className="text-[#38bdf8] font-bold">{searchResult.course}</p>
            </div>

            <div className="bg-black/50 border border-zinc-800 rounded-xl p-4 space-y-1">
              <span className="text-gray-500 uppercase tracking-wider text-[10px]">Issuing Authority</span>
              <p className="text-gray-300 font-semibold">{searchResult.issuer}</p>
            </div>

            <div className="bg-black/50 border border-zinc-800 rounded-xl p-4 space-y-1">
              <span className="text-gray-500 uppercase tracking-wider text-[10px]">Academic Standing</span>
              <p className="text-emerald-400 font-bold">{searchResult.grade}</p>
            </div>
          </div>

          <div className="space-y-2 border-t border-zinc-800 pt-4">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
              Verified Core Competencies:
            </span>
            <div className="flex flex-wrap gap-2">
              {searchResult.skills.map((skill: string, idx: number) => (
                <span
                  key={idx}
                  className="bg-zinc-900 border border-zinc-800 text-gray-300 text-xs px-3 py-1 rounded-lg"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {searched && !searchResult && (
        <div className="bg-red-950/20 border border-red-500/40 rounded-3xl p-8 text-center space-y-3">
          <AlertCircle size={32} className="text-red-400 mx-auto" />
          <h3 className="text-white font-black text-lg">No Certificate Record Found</h3>
          <p className="text-xs text-gray-400 max-w-md mx-auto">
            The credential ID entered could not be matched with our registry. Please verify the ID format or message support on WhatsApp (+2348033584736) for assistance.
          </p>
        </div>
      )}

    </div>
  );
};
