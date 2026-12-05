import React, { useState, useEffect } from 'react';
import { GraduationCap, CheckCircle, Circle, Play, Lock, ChevronRight, Globe, Award, ShieldCheck, DollarSign, Download, Sparkles, X, FileText, Video, BookOpen, ExternalLink, HelpCircle, CreditCard, Send, Mail } from 'lucide-react';
import CertificateGenerator from './CertificateGenerator';
import VideoModalPlayer from './VideoModalPlayer';
import { startPiPayment, downloadVerifiedProduct } from '../lib/piPayment';

const showToast = (msg: string, type?: string) => {
  if (typeof (window as any).showToast === 'function') {
    (window as any).showToast(msg, type);
  }
};

const cleanUserEmail = (email: string) => {
  const e = (email || '').trim().toLowerCase();
  if (e && e.includes('@') && e.includes('.')) return e;
  return '';
};

const GLOBAL_MODULES = [
  { 
    id: 1, 
    title: 'AI & Prompt Engineering Mastery (Global Skill 2026)', 
    shortTitle: 'AI & Prompt Engineering',
    desc: 'Master ChatGPT, Claude, Gemini prompts - Homework assistance, smart research, prompt building for business worldwide. 50+ viral prompts.',
    duration: '30-45 mins',
    videoUrl: 'https://www.youtube.com/embed/aircAruvnKk',
    pdfTitle: '50+ Viral AI Prompts Cheat Sheet (PDF)',
    exercise: 'Build 5 high-converting prompts for your personal business or niche.',
    quiz: [
      { q: 'What is the primary key to writing an effective AI prompt?', options: ['Being vague', 'Providing clear context and specific instructions', 'Using ALL CAPS', 'Writing 1 word'], ans: 1 }
    ],
    globalAppeal: 'Used in USA, UK, India for jobs, school, business',
    badge: '🏆 Certified Prompt Engineer'
  },
  { 
    id: 2, 
    title: 'Generative AI for Business & Content Creation', 
    shortTitle: 'Generative AI & Content',
    desc: 'Create logos, videos, websites, and digital content with AI — no coding required.',
    duration: '35-45 mins',
    videoUrl: 'https://www.youtube.com/embed/aircAruvnKk',
    pdfTitle: 'Fiverr & Upwork AI Freelance Client Script (PDF)',
    exercise: 'Generate a full brand visual suite (logo concept + video script + website copy) using AI tools.',
    quiz: [
      { q: 'Which tool suite is ideal for AI video & image creation without coding?', options: ['Excel', 'Canva AI, Leonardo & CapCut AI', 'Notepad', 'CMD'], ans: 1 }
    ],
    globalAppeal: 'Practical digital design skill worldwide',
    badge: '🎨 AI Content Specialist'
  },
  { 
    id: 3, 
    title: 'No-Code AI Automation & Digital Assets', 
    shortTitle: 'No-Code AI Automation',
    desc: 'Build AI bots, Notion dashboards, automate business - Create digital products to sell worldwide',
    duration: '40-45 mins',
    videoUrl: 'https://www.youtube.com/embed/aircAruvnKk',
    pdfTitle: 'Zapier & Make.com Automation Blueprint (PDF)',
    exercise: 'Design an automated lead magnet capture workflow connected to Google Sheets or Notion.',
    quiz: [
      { q: 'What is the main benefit of No-Code AI automation?', options: ['Slows down business', 'Automates repetitive tasks 24/7 without code', 'Requires complex servers', 'Deletes emails'], ans: 1 }
    ],
    globalAppeal: 'Automation is a high-demand global job skill',
    badge: '⚙️ Automation Architect'
  },
  { 
    id: 4, 
    title: 'Web3 Fundamentals & Blockchain for Everyone', 
    shortTitle: 'Web3 & Blockchain Basics',
    desc: 'Understand blockchain, wallets, smart contracts simplified for beginners worldwide - No technical jargon',
    duration: '30-40 mins',
    videoUrl: 'https://www.youtube.com/embed/aircAruvnKk',
    pdfTitle: 'Web3 Starter & Wallet Setup Security Guide (PDF)',
    exercise: 'Create a testnet wallet and practice signing a secure digital transaction.',
    quiz: [
      { q: 'Should you ever share your 12-word or 24-word seed phrase with anyone?', options: ['Yes, always', 'NEVER under any circumstances', 'Only on WhatsApp', 'If requested by email'], ans: 1 }
    ],
    globalAppeal: 'Web3 skills used worldwide',
    badge: '🌐 Web3 Certified Pioneer'
  },
  { 
    id: 5, 
    title: 'Web3 & Cyber Safety - Global Security Standard', 
    shortTitle: 'Web3 & Cyber Safety',
    desc: 'Online security, digital identity, scam protection, Web3 basics - Protect your assets globally - International cybersecurity standard',
    duration: '35-45 mins',
    videoUrl: 'https://www.youtube.com/embed/aircAruvnKk',
    pdfTitle: 'CISSP & Global Cybersecurity Checklist (PDF)',
    exercise: 'Audit your accounts for 2-factor authentication, anti-phishing, and hardware security.',
    quiz: [
      { q: 'What is 2FA (Two-Factor Authentication)?', options: ['A second password level for security', 'A fake account', 'A virus', 'A payment fee'], ans: 0 }
    ],
    globalAppeal: 'International cybersecurity CISSP standard',
    badge: '🛡️ Global Cyber Guardian'
  },
  { 
    id: 6, 
    title: 'Crypto, DeFi & Pi Network Global Economy', 
    shortTitle: 'Crypto, DeFi & Pi Network',
    desc: 'Understanding Pi Network, DeFi, Smart Contracts, and peer-to-peer Web3 commerce.',
    duration: '40-45 mins',
    videoUrl: 'https://www.youtube.com/embed/aircAruvnKk',
    pdfTitle: 'Pi Network & DeFi Staking Manual (PDF)',
    exercise: 'Set up your Pi Wallet securely and verify your passphrase backup offline.',
    quiz: [
      { q: 'Which browser is designed to run verified Pi Network Web3 apps?', options: ['Pi Browser', 'Notepad', 'Terminal', 'Legacy IE'], ans: 0 }
    ],
    globalAppeal: 'Global Pi Pioneer Community',
    badge: '💎 Pi & DeFi Explorer'
  },
  { 
    id: 7, 
    title: 'Digital Marketing & Remote Work Mastery', 
    shortTitle: 'Digital Marketing & Remote Work',
    desc: 'How to present digital skills globally on freelance marketplaces and remote teams.',
    duration: '40-50 mins',
    videoUrl: 'https://www.youtube.com/embed/aircAruvnKk',
    pdfTitle: '2 Pi Client Pitching Templates & Proposal Kit (PDF)',
    exercise: 'Draft a clear proposal pitching an AI Content Creation workflow for a client brief.',
    quiz: [
      { q: 'Which strategy works best for getting remote clients online?', options: ['Spamming links', 'Optimized profile + showcasing real AI portfolio projects', 'Complaining about jobs', 'Using fake names'], ans: 1 }
    ],
    globalAppeal: 'Remote digital work readiness',
    badge: '💼 Digital Marketing Graduate'
  },
  { 
    id: 8, 
    title: 'Capstone Showcase & Blockchain Verified Certificate', 
    shortTitle: 'Capstone Showcase & Certificate',
    desc: 'Final interactive project submission - Build your portfolio - Get blockchain verified certificate RC BN3583878',
    duration: '45-60 mins',
    videoUrl: 'https://www.youtube.com/embed/aircAruvnKk',
    pdfTitle: 'Capstone Portfolio Submission Template & Verification Guide',
    exercise: 'Submit your capstone summary project to access your official downloadable E-Certificate with QR verification!',
    quiz: [
      { q: 'Where can employers verify your Sirwise AI Web3 Academy E-Certificate?', options: ['www.gasv.store/verify', 'Random Facebook group', 'It cannot be verified', 'Newspaper'], ans: 0 }
    ],
    globalAppeal: 'Certificate with QR global verification + Job ready portfolio',
    badge: '🎓 Academy Master Graduate'
  }
];

const TESTIMONIALS = [
  { flag: '🇳🇬', country: 'Nigeria', quote: 'Completed the Sirwise AI prompt templates module and built a strong design portfolio!', author: 'Adebayo O.' },
  { flag: '🇺🇸', country: 'USA', quote: 'Best AI & Web3 course online! Clear, structured, and worth far more than 2 Pi.', author: 'Sarah M., California' },
  { flag: '🇮🇳', country: 'India', quote: 'Completed Module 2 and improved my digital workflow productivity immediately.', author: 'Rajesh K., Bangalore' },
  { flag: '🇬🇧', country: 'UK', quote: 'The blockchain verified certificate with QR code verified smoothly on LinkedIn.', author: 'David P., London' },
  { flag: '🇬🇭', country: 'Ghana', quote: 'The Pi Network and Web3 modules were super easy to follow.', author: 'Kwame A., Accra' },
];

export default function AcademyDashboard({ currentUser, userProfile, onPurchase: _onPurchase, onToast }: any) {
  const [hasCourseAccess, setHasCourseAccess] = useState(false);
  const [progress, setProgress] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeModule, setActiveModule] = useState<any>(null);
  const [playingVideo, setPlayingVideo] = useState<{ url: string; title: string } | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [capstoneSubmission, setCapstoneSubmission] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [isSubmittingSupport, setIsSubmittingSupport] = useState(false);

  const handleSupportInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = (customerEmail || '').trim().toLowerCase();
    const cleanMsg = supportMessage.trim();

    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    if (!cleanMsg) {
      showToast('Please enter your message or payment details.', 'error');
      return;
    }

    setIsSubmittingSupport(true);

    // Save lead record to database
    try {
      await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanEmail.split('@')[0],
          email: cleanEmail,
          source: 'Academy Direct Support Inquiry (RC BN3583878)',
          message: cleanMsg,
          timestamp: new Date().toISOString()
        })
      });
    } catch (err) {}

    // Background FormSubmit notification
    try {
      fetch('https://formsubmit.co/ajax/ifiok82@gmail.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          _subject: 'New Sirwise Academy Inquiry RC BN3583878',
          Email: cleanEmail,
          Message: cleanMsg,
          Date: new Date().toISOString()
        })
      }).catch(() => {});
    } catch (err) {}

    setIsSubmittingSupport(false);
    setSupportMessage('');
    showToast('✅ Inquiry sent successfully! Our team will contact ' + cleanEmail + ' shortly.', 'success');
  };

  useEffect(() => {
    try {
      const isPaid = localStorage.getItem('sirwise_paid') === 'true';
      const isVerified = localStorage.getItem('payment_verified') === 'true';
      const hasPaidBundle =
        localStorage.getItem('paid_academy_bundle') === 'true' ||
        localStorage.getItem('unlocked_academy_bundle') === 'true' ||
        localStorage.getItem('unlocked_sirwise-academy-full') === 'true';
      const hasAccess = (isPaid || isVerified || hasPaidBundle);

      if (hasAccess) {
        setHasCourseAccess(true);
        const savedCompleted: number[] = [];
        GLOBAL_MODULES.forEach(m => {
          if (
            localStorage.getItem(`module_${m.id}_completed`) === 'true' ||
            localStorage.getItem(`module-${m.id}-completed`) === 'true'
          ) {
            savedCompleted.push(m.id);
          }
        });

        const localKey = `goye_academy_progress_${currentUser?.uid || 'guest'}`;
        const localData = localStorage.getItem(localKey);
        
        if (savedCompleted.length > 0) {
          setProgress(savedCompleted);
        } else if (localData) {
          try {
            const parsed = JSON.parse(localData);
            if (Array.isArray(parsed.progress) && savedCompleted.length > 0) {
              setProgress(parsed.progress);
            } else {
              setProgress(savedCompleted);
            }
          } catch {
            setProgress([]);
          }
        } else {
          setProgress([]);
        }
      } else {
        setHasCourseAccess(false);
        setProgress([]);
      }

      const storedEmail = cleanUserEmail(localStorage.getItem('user_email') || currentUser?.email || '');
      setCustomerEmail(storedEmail);
      if (localStorage.getItem('user_email') && (!storedEmail || localStorage.getItem('user_email')?.includes('goyedagos'))) {
        localStorage.removeItem('user_email');
        localStorage.removeItem('customer_email');
      }

    } catch (e) {
      console.warn('LocalStorage initialization warning:', e);
    }
    setLoading(false);

    const handlePaidEvent = () => {
      setHasCourseAccess(true);
    };
    const handleProductUnlocked = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (
        !detail?.productId ||
        ['academy_bundle', 'sirwise-academy-full', 'sirwise-certification-programs'].includes(detail.productId)
      ) {
        if (
          localStorage.getItem('sirwise_paid') === 'true' ||
          localStorage.getItem('paid_academy_bundle') === 'true' ||
          localStorage.getItem('unlocked_sirwise-academy-full') === 'true'
        ) {
          setHasCourseAccess(true);
        }
      }
    };
    window.addEventListener('academyPaidAccess', handlePaidEvent);
    window.addEventListener('piProductUnlocked', handleProductUnlocked);
    return () => {
      window.removeEventListener('academyPaidAccess', handlePaidEvent);
      window.removeEventListener('piProductUnlocked', handleProductUnlocked);
    };
  }, [currentUser, userProfile]);

  // Pi Network is the single payment method
  const handlePiPayment = async (product = { id: 'academy_bundle', title: 'Sirwise AI WEB3 Academy', piPrice: 2 }) => {
    await startPiPayment(product, () => {
      localStorage.setItem('sirwise_paid', 'true');
      localStorage.setItem('payment_verified', 'true');
      localStorage.setItem('paid_academy_bundle', 'true');
      setHasCourseAccess(true);
      window.dispatchEvent(new Event('academyPaidAccess'));
      showToast('✅ Pi Payment Verified! Academy Access Granted.', 'success');
    });
  };

  const handleBuyAccessNow = () => {
    handlePiPayment({ id: 'academy_bundle', title: 'Sirwise AI WEB3 Academy', piPrice: 2 });
  };

  const toggleModule = (id: number) => {
    if (!hasCourseAccess) {
      handleBuyAccessNow();
      return;
    }
    const isCurrentlyCompleted = progress.includes(id);
    const newProgress = isCurrentlyCompleted 
      ? progress.filter(pid => pid !== id)
      : [...progress, id];
    setProgress(newProgress);

    try {
      const isNowCompleted = !isCurrentlyCompleted;
      localStorage.setItem(`module_${id}_completed`, isNowCompleted.toString());
      localStorage.setItem(`module-${id}-completed`, isNowCompleted.toString());
      const localKey = `goye_academy_progress_${currentUser?.uid || 'guest'}`;
      localStorage.setItem(localKey, JSON.stringify({ hasCourseAccess: true, progress: newProgress }));
      const percent = Math.min(100, Math.round((newProgress.length / GLOBAL_MODULES.length) * 100));
      localStorage.setItem('progress', percent.toString());
    } catch (e) {
      console.warn('LocalStorage save warning:', e);
    }
  };

  const percentComplete = hasCourseAccess ? Math.min(100, Math.round((progress.length / GLOBAL_MODULES.length) * 100)) : 0;

  if (loading) return <div className="text-center text-gray-500 py-12">Loading global academy portal...</div>;

  return (
    <div id="dashboard" className="w-full">
      {/* Header Banner */}
      <div className="bg-[#111] rounded-3xl p-6 md:p-8 border border-[#333] mb-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-72 h-72 bg-[#FFD700]/10 rounded-full blur-[100px] pointer-events-none"></div>
        <div className="relative z-10">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-[#FFD700]/20 rounded-2xl flex items-center justify-center border border-[#FFD700]/50 text-[#FFD700]">
                <GraduationCap size={32} />
              </div>
              <div>
                <h2 className="text-2xl md:text-3xl font-black text-[#FFD700]">SIRWISE AI WEB3 ACADEMY</h2>
                <p className="text-[#FFD700] text-xs md:text-sm font-extrabold uppercase tracking-widest">
                  GLOBAL VIRTUAL TRAINING PORTAL • 190+ COUNTRIES
                </p>
              </div>
            </div>

            <div className="bg-black/60 border border-[#FFD700]/30 rounded-xl px-4 py-2 flex items-center gap-3">
              <ShieldCheck className="text-[#10B981]" size={20} />
              <div className="text-left">
                <p className="text-[10px] text-gray-400 uppercase font-bold">Official Registration</p>
                <p className="text-xs font-black text-white">RC BN3583878</p>
              </div>
            </div>
          </div>

          {/* Trust Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 mt-4 pt-4 border-t border-[#222]">
            <span className="bg-[#222] text-[#FFD700] text-[11px] font-bold py-1.5 px-3 rounded-lg border border-[#333] text-center">🌍 190+ Countries</span>
            <span className="bg-[#222] text-[#FFD700] text-[11px] font-bold py-1.5 px-3 rounded-lg border border-[#333] text-center">🌐 Trusted Worldwide</span>
            <span className="bg-[#222] text-[#10B981] text-[11px] font-bold py-1.5 px-3 rounded-lg border border-[#333] text-center">🏆 Blockchain Verified</span>
            <span className="bg-[#222] text-[#FFD700] text-[11px] font-bold py-1.5 px-3 rounded-lg border border-[#333] text-center">📜 RC BN3583878</span>
            <span className="bg-[#222] text-[#10B981] text-[11px] font-bold py-1.5 px-3 rounded-lg border border-[#333] text-center">💼 Job Ready Skills</span>
            <span className="bg-[#222] text-[#10B981] text-[11px] font-bold py-1.5 px-3 rounded-lg border border-[#333] text-center">🟣 Pi Network Native</span>
          </div>
        </div>
      </div>

      {/* Course Reminder Banner for Leads */}
      {(() => {
        let urlParams: URLSearchParams | null = null;
        try {
          const hashQuery = window.location.hash.includes('?') ? window.location.hash.split('?')[1] : '';
          urlParams = new URLSearchParams(hashQuery || window.location.search);
        } catch {}

        const reminderFromUrl = urlParams ? urlParams.get('reminder') === 'true' : false;
        const leadName = (urlParams?.get('name') || localStorage.getItem('lead_name') || localStorage.getItem('user_name') || '').trim();
        const leadEmail = (urlParams?.get('free_lead') || localStorage.getItem('user_email') || '').trim();
        const showReminder = !hasCourseAccess && (reminderFromUrl || (leadName && leadEmail));

        if (!showReminder) return null;

        return (
          <div style={{ background: 'linear-gradient(135deg, #FFD700, #FFA500)', color: 'black', padding: '20px', borderRadius: '16px', margin: '0 0 20px 0', textAlign: 'center', border: '3px solid black', boxShadow: '0 10px 30px rgba(255, 215, 0, 0.4)' }}>
            <h2 style={{ fontSize: '22px', fontWeight: '900', color: 'black', margin: '0 0 6px 0' }}>
              🎉 Welcome {leadName || 'Student'}! Your Blueprint is Downloading...
            </h2>
            <p style={{ fontWeight: 'bold', fontSize: '14px', margin: '0 0 6px 0' }}>
              You now have 4 Battle-Tested Prompts - Next: Access 8 Full Modules + Certificate
            </p>
            {leadEmail && (
              <p style={{ fontSize: '12px', margin: '0 0 10px 0' }}>
                Your email <strong style={{ textDecoration: 'underline' }}>{leadEmail}</strong> is saved for course reminder
              </p>
            )}
            <div style={{ background: 'black', color: '#FFD700', padding: '12px', borderRadius: '12px', margin: '10px 0' }}>
              <div>
                <p style={{ fontWeight: 'bold', fontSize: '13px', margin: 0 }}>⏰ Sirwise AI Web3 Academy - 8 Modules</p>
                <p style={{ fontSize: '18px', fontWeight: '900', margin: '4px 0 0 0' }}>Lifetime Access · 2 Pi</p>
              </div>
              <button 
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  e.currentTarget.dataset.origLabel = e.currentTarget.dataset.origLabel || e.currentTarget.textContent || '';
                  e.currentTarget.style.background = '#00ff00';
                  e.currentTarget.textContent = 'TAPPED - OPENING...';
                  console.log('LOCK TAPPED', 'academy_bundle');
                  handlePiPayment({ id: 'academy_bundle', title: 'Sirwise AI WEB3 Academy', piPrice: 2 });
                }}
                style={{ width: '100%', height: '56px', background: '#FFD700', color: 'black', borderRadius: '12px', fontWeight: '900', fontSize: '17px', cursor: 'pointer', border: 'none', position: 'relative', zIndex: 9999, pointerEvents: 'auto', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
              >
                🔒 LOCK - 2 Pi
              </button>
            </div>
          </div>
        );
      })()}

      {/* Paywall Banner at Top */}
      {!hasCourseAccess && (
        <div id="paywall" style={{ background: '#0e0e0e', border: '2px solid #FFD700', padding: '24px', borderRadius: '16px', textAlign: 'center', marginBottom: '20px', boxShadow: '0 10px 30px rgba(255, 215, 0, 0.15)' }}>
          <div className="inline-block bg-black text-[#FFD700] border border-[#FFD700] text-xs font-black uppercase px-3 py-1 rounded-md tracking-wider mb-3">
            🔒 LOCKED ACCESS
          </div>
          <h2 style={{ color: 'white', fontWeight: '900', fontSize: '22px', margin: '0 0 6px 0' }}>
            Sirwise AI Web3 Academy - 8 Global Modules
          </h2>
          <p style={{ color: '#FFD700', fontWeight: 'bold', fontSize: '15px', margin: '0 0 16px 0' }}>
            Lifetime Access · 2 Pi
          </p>
          <button 
            id="buyAccessBtn" 
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              e.currentTarget.dataset.origLabel = e.currentTarget.dataset.origLabel || e.currentTarget.textContent || '';
              e.currentTarget.style.background = '#00ff00';
              e.currentTarget.textContent = 'TAPPED - OPENING...';
              console.log('LOCK TAPPED', 'academy_bundle');
              handlePiPayment({ id: 'academy_bundle', title: 'Sirwise AI WEB3 Academy', piPrice: 2 });
            }}
            style={{ width: '100%', maxWidth: '360px', height: '54px', background: '#FFD700', color: 'black', borderRadius: '14px', fontWeight: '900', fontSize: '16px', cursor: 'pointer', border: 'none', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', zIndex: 9999, pointerEvents: 'auto', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
          >
            🔒 LOCK - 2 Pi
          </button>
        </div>
      )}

      {/* Progress Bar Container */}
      <div id="progress" className="bg-[#111] rounded-2xl p-6 border border-[#222] mb-6 opacity-90 shadow-xl">
        <div className="flex justify-between items-end mb-3">
          <div>
            <h3 className="text-white font-black text-lg mb-0.5">Your Progress</h3>
            <p className="text-gray-400 text-xs">Complete all 8 global modules to claim your official E-Certificate.</p>
          </div>
          <div className="text-3xl font-black text-[#FFD700]">{percentComplete}%</div>
        </div>
        <div className="w-full h-3.5 bg-black rounded-full overflow-hidden border border-[#333]">
          <div 
            className="h-full bg-[#FFD700] rounded-full transition-all duration-1000 ease-out relative"
            style={{ width: `${percentComplete}%` }}
          >
            <div className="absolute top-0 right-0 bottom-0 left-0 bg-white/20 animate-pulse"></div>
          </div>
        </div>
      </div>

      {/* Modules List (8 Global Modules) */}
      <div className="flex flex-col gap-4">
        {GLOBAL_MODULES.map((mod) => {
          const isCompleted = hasCourseAccess && progress.includes(mod.id);
          return (
            <div 
              key={mod.id} 
              style={{ pointerEvents: 'auto', position: 'relative', zIndex: 1 }}
              className="bg-[#111] rounded-2xl p-5 md:p-6 transition-all shadow-lg border border-zinc-800"
            >
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-black text-[#FFD700] border border-[#FFD700]">
                    {!hasCourseAccess ? '🔒 LOCKED ACCESS' : isCompleted ? '✅ COMPLETED' : 'MODULE ' + mod.id}
                  </span>
                </div>
              </div>

              <h4 className="font-extrabold text-lg md:text-xl mb-4 text-white">
                {mod.title} 
              </h4>

              <div className="flex flex-col sm:flex-row gap-2">
                {!hasCourseAccess ? (
                  <button 
                    type="button"
                    style={{ pointerEvents: 'auto', position: 'relative', zIndex: 9999, cursor: 'pointer', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      e.currentTarget.dataset.origLabel = e.currentTarget.dataset.origLabel || e.currentTarget.textContent || '';
                      e.currentTarget.style.background = '#00ff00';
                      e.currentTarget.textContent = 'TAPPED - OPENING...';
                      console.log('LOCK TAPPED', `academy_bundle_${mod.id}`);
                      handlePiPayment({ id: 'academy_bundle', title: mod.title, piPrice: 2 });
                    }}
                    className="w-full py-3.5 bg-[#FFD700] hover:bg-yellow-400 text-black font-black text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2"
                  >
                    🔒 LOCK - 2 Pi
                  </button>
                ) : (
                  <button 
                    type="button"
                    onClick={() => setActiveModule(mod)} 
                    className="w-full py-3.5 bg-[#FFD700] hover:bg-yellow-400 text-black font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    ✅ ACCESS NOW
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Inquiry / Support Form */}
      <div className="bg-[#111] rounded-3xl p-6 border border-[#222] mt-8">
        <h3 className="text-[#FFD700] font-black text-lg mb-2 flex items-center gap-2">
          <Mail size={20} /> Direct Support Inquiry (CAC BN3583878)
        </h3>
        <p className="text-gray-400 text-xs mb-4">Send an official inquiry or Pi payment reference to GOYE Support.</p>
        <form onSubmit={handleSupportInquirySubmit} className="space-y-3">
          <input 
            type="email" 
            name="email" 
            required 
            placeholder="Enter your email address" 
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            className="w-full bg-black border border-[#333] focus:border-[#FFD700] rounded-xl p-3 text-white text-xs outline-none" 
          />
          <textarea 
            name="message" 
            required 
            placeholder="Enter your message or Pi transaction details..." 
            value={supportMessage}
            onChange={(e) => setSupportMessage(e.target.value)}
            className="w-full bg-black border border-[#333] focus:border-[#FFD700] rounded-xl p-3 text-white text-xs outline-none h-24"
          ></textarea>
          <button type="submit" disabled={isSubmittingSupport} className="w-full bg-[#FFD700] text-black font-black py-3 rounded-xl text-xs hover:bg-yellow-400 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer">
            <Send size={14} /> {isSubmittingSupport ? 'Sending Inquiry...' : 'Send to ifiok82@gmail.com'}
          </button>
        </form>
      </div>

      {/* Global Student Testimonials */}
      <div className="mt-8 bg-[#111] rounded-3xl p-6 border border-[#222]">
        <h3 className="text-[#FFD700] font-black text-xl mb-2 flex items-center gap-2">
          <Globe size={22} /> Global Student Reviews
        </h3>
        <p className="text-gray-400 text-xs mb-6">Students learning with Sirwise AI Web3 Academy worldwide.</p>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {TESTIMONIALS.map((t, idx) => (
            <div key={idx} className="bg-black border border-[#333] rounded-2xl p-4 flex flex-col justify-between space-y-3">
              <p className="text-gray-300 text-xs italic leading-relaxed">"{t.quote}"</p>
              <div className="flex items-center justify-between border-t border-[#222] pt-3 text-xs">
                <span className="text-white font-bold">{t.author}</span>
                <span className="text-gray-400 font-bold flex items-center gap-1">{t.flag} {t.country}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Certificate Access Section */}
      <div className="mt-8">
        <CertificateGenerator 
          isCompleted={percentComplete === 100} 
          isActiveStudent={hasCourseAccess} 
          userProfile={userProfile} 
          onPay={handleBuyAccessNow} 
          onToast={onToast} 
        />
      </div>

      {/* Interactive Active Module Viewer Modal */}
      {activeModule && (
        <div className="fixed inset-0 bg-black/90 z-[99999] flex items-center justify-center p-4 pointer-events-none">
          <div className="bg-[#111] border-2 border-[#FFD700] text-white w-full max-w-[650px] rounded-3xl p-6 max-h-[92vh] overflow-y-auto relative shadow-2xl space-y-6 pointer-events-auto">
            <button 
              type="button"
              onClick={() => setActiveModule(null)} 
              className="absolute top-4 right-4 text-gray-400 hover:text-white p-2 rounded-full cursor-pointer"
            >
              <X size={20} />
            </button>

            <div>
              <span className="bg-[#FFD700]/20 text-[#FFD700] text-xs font-black px-3 py-1 rounded-lg border border-[#FFD700]/40">
                MODULE {activeModule.id} OF 8
              </span>
              <h3 className="text-2xl font-black text-white mt-2">{activeModule.title}</h3>
              <p className="text-gray-400 text-xs mt-1">{activeModule.desc}</p>
            </div>

            {!hasCourseAccess ? (
              <div style={{ border: '2px solid #FFD700', background: '#000', padding: '30px', textAlign: 'center', borderRadius: '20px' }}>
                <div style={{ fontSize: '50px', marginBottom: '10px' }}>🔒</div>
                <h2 style={{ fontSize: '22px', fontWeight: '900', color: '#FFD700', margin: '0 0 10px 0' }} className="uppercase">
                  MODULE {activeModule.id} LOCKED
                </h2>
                <p style={{ color: '#ccc', fontSize: '13px', marginBottom: '20px', lineHeight: '1.5' }}>
                  Pay 2 Pi for HD Video Class + 50+ Prompts PDF + Quiz + Certificate
                </p>
                <button 
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    e.currentTarget.dataset.origLabel = e.currentTarget.dataset.origLabel || e.currentTarget.textContent || '';
                    e.currentTarget.style.background = '#00ff00';
                    e.currentTarget.textContent = 'TAPPED - OPENING...';
                    console.log('LOCK TAPPED', 'academy_bundle');
                    setActiveModule(null);
                    handlePiPayment({ id: 'academy_bundle', title: 'Sirwise AI WEB3 Academy', piPrice: 2 });
                  }}
                  style={{ background: '#FFD700', color: '#000', padding: '16px 24px', fontWeight: '900', borderRadius: '14px', width: '100%', cursor: 'pointer', fontSize: '13px', border: 'none', position: 'relative', zIndex: 9999, pointerEvents: 'auto', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }}
                >
                  🔒 LOCK - 2 Pi
                </button>
              </div>
            ) : (
              <>

            {/* Interactive Video Player Card */}
            <div 
              onClick={() => setPlayingVideo({
                url: activeModule.videoUrl || 'https://www.youtube.com/embed/dQw4w9WgXcQ',
                title: `${activeModule.title} HD Video Class`
              })}
              className="bg-black border-2 border-[#FFD700]/50 hover:border-[#FFD700] rounded-2xl p-6 text-center aspect-video flex flex-col items-center justify-center relative overflow-hidden group cursor-pointer transition-all hover:scale-[1.01] shadow-[0_0_20px_rgba(255,215,0,0.2)] hover:shadow-[0_0_30px_rgba(255,215,0,0.4)]"
            >
              <div className="w-16 h-16 bg-[#FFD700] text-black rounded-full flex items-center justify-center text-xl font-bold shadow-2xl group-hover:scale-110 transition cursor-pointer border-2 border-yellow-300">
                <Play size={28} fill="currentColor" className="ml-1" />
              </div>
              <p className="text-white font-bold text-sm mt-4 group-hover:text-[#FFD700] transition-colors">{activeModule.title} HD Video Class</p>
              <p className="text-gray-400 text-xs mt-1">{activeModule.duration} • International Standard Lesson</p>
              <p className="text-[#00FF88] text-[11px] font-bold mt-2 flex items-center justify-center gap-1 bg-green-950/60 border border-green-800/60 px-3 py-1 rounded-full">
                <Play size={12} fill="currentColor" /> Click to Watch HD Video Class
              </p>
            </div>

            {/* Study PDF & Exercises */}
            <div className="bg-black/60 border border-[#222] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-red-500/20 text-red-400 rounded-xl flex items-center justify-center font-black">
                    <FileText size={20} />
                  </div>
                  <div>
                    <h4 className="text-white font-bold text-xs">{activeModule.pdfTitle}</h4>
                    <p className="text-gray-500 text-[10px]">Downloadable Study Material & Templates</p>
                  </div>
                </div>
                <button 
                  type="button"
                  onClick={() => downloadVerifiedProduct('academy_bundle', activeModule.pdfTitle)} 
                  className="bg-[#FFD700] text-black font-extrabold text-xs px-3 py-2 rounded-xl flex items-center gap-1.5 hover:bg-yellow-400 transition cursor-pointer"
                >
                  <Download size={14} /> Download
                </button>
              </div>

              <div className="border-t border-[#222] pt-3">
                <h5 className="text-[#FFD700] font-bold text-xs mb-1">Homework & Practical Exercise:</h5>
                <p className="text-gray-300 text-xs leading-relaxed">{activeModule.exercise}</p>
              </div>
            </div>

            {/* Quick Quiz */}
            {activeModule.quiz && activeModule.quiz.length > 0 && (
              <div className="bg-black/60 border border-[#222] rounded-2xl p-5 space-y-3">
                <h4 className="text-white font-bold text-xs flex items-center gap-2">
                  <HelpCircle size={16} className="text-[#FFD700]" /> Module Mastery Quiz
                </h4>

                {activeModule.quiz.map((qItem: any, qIdx: number) => (
                  <div key={qIdx} className="space-y-2">
                    <p className="text-gray-300 text-xs font-semibold">{qItem.q}</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {qItem.options.map((opt: string, optIdx: number) => (
                        <button 
                          key={optIdx}
                          onClick={() => {
                            setQuizAnswers({ ...quizAnswers, [activeModule.id]: optIdx });
                            if (optIdx === qItem.ans) {
                              onToast && onToast('🎉 Correct answer! Great job!');
                            } else {
                              onToast && onToast('❌ Incorrect, try again!');
                            }
                          }}
                          className={`text-left p-2.5 rounded-xl text-xs font-medium border transition ${
                            quizAnswers[activeModule.id] === optIdx
                              ? optIdx === qItem.ans
                                ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                                : 'bg-red-950 border-red-500 text-red-300'
                              : 'bg-[#111] border-[#333] text-gray-300 hover:border-[#FFD700]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Capstone text area for Module 8 */}
            {activeModule.id === 8 && (
              <div className="bg-black/60 border border-[#222] rounded-2xl p-5 space-y-3">
                <h4 className="text-[#FFD700] font-bold text-xs">Submit Capstone Project Summary:</h4>
                <textarea 
                  value={capstoneSubmission}
                  onChange={(e) => setCapstoneSubmission(e.target.value)}
                  placeholder="Describe your final AI & Web3 project or paste portfolio link..."
                  className="w-full bg-[#111] border border-[#333] rounded-xl p-3 text-white text-xs outline-none focus:border-[#FFD700] h-24"
                />
                <button 
                  onClick={() => {
                    if (!capstoneSubmission.trim()) {
                      alert('Please enter your project summary or link!');
                      return;
                    }
                    if (!progress.includes(8)) toggleModule(8);
                    onToast && onToast('🚀 Capstone Project Submitted Successfully!');
                    setActiveModule(null);
                  }}
                  className="w-full bg-[#FFD700] text-black font-black py-3 rounded-xl text-xs hover:bg-yellow-400"
                >
                  Submit Capstone & Complete Module 8
                </button>
              </div>
            )}

            {/* Action Bar */}
            <div className="flex gap-3 pt-2">
              <button 
                onClick={() => {
                  if (!progress.includes(activeModule.id)) {
                    toggleModule(activeModule.id);
                  }
                  onToast && onToast('✅ Module ' + activeModule.id + ' completed! Badge claimed: ' + activeModule.badge);
                  setActiveModule(null);
                }}
                className="flex-1 bg-[#10B981] hover:bg-emerald-400 text-black font-black py-3.5 rounded-xl text-xs flex items-center justify-center gap-2"
              >
                <CheckCircle size={18} /> Complete Module & Claim Badge
              </button>
            </div>
              </>
            )}
          </div>
        </div>
      )}

      {playingVideo && (
        <VideoModalPlayer
          videoUrl={playingVideo.url}
          title={playingVideo.title}
          onClose={() => setPlayingVideo(null)}
        />
      )}

    </div>
  );
}
