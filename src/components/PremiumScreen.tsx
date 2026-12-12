import React, { useState } from 'react';
import { Check, Crown, Info, RefreshCw, ShieldCheck } from 'lucide-react';

export const PremiumScreen: React.FC = () => {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('yearly');
  const [notice, setNotice] = useState('');

  const handleSubscribe = () => {
    setNotice(
      'In-app purchases use Google Play Billing (BillingClient v7) inside the signed Android release build. Web preview does not process live card transactions.'
    );
  };

  const handleRestore = () => {
    setNotice(
      'No active Google Play entitlement found on this web browser. On Android, Restore Purchases queries BillingClient.queryPurchasesAsync().'
    );
  };

  const comparisonRows = [
    { feature: 'Streaming AI Chat (English & বাংলা)', free: 'Standard Queue', pro: 'Priority Low-Latency' },
    { feature: 'PDF Document Summarizer & Q&A', free: 'Up to 12 MB', pro: 'Extended Multi-PDF' },
    { feature: 'Photo Studio Editor & Export', free: 'Included', pro: 'Included' },
    { feature: 'Voice Assistant (STT & TTS)', free: 'Included', pro: 'Custom Voice Profiles' },
    { feature: 'AI Image Synthesis Credits', free: 'Prompt Studio', pro: 'Connected Cloud Quota' },
  ];

  return (
    <div className="max-w-5xl mx-auto w-full space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2.5">
            <Crown className="w-6 h-6 text-amber-400" />
            <span>AI Yesmin AI Pro</span>
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Compare Free and Pro capabilities with transparent Google Play Billing integration.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0A1124] border border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => setBillingCycle('monthly')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors min-h-[36px] ${
              billingCycle === 'monthly'
                ? 'bg-purple-500/25 text-purple-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle('yearly')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors min-h-[36px] ${
              billingCycle === 'yearly'
                ? 'bg-amber-500/25 text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Yearly (Save 35%)
          </button>
        </div>
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Free Plan */}
        <div className="rounded-2xl border border-slate-800 bg-[#0A1124] p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-2">
            <h3 className="font-display text-lg font-semibold text-slate-100">Free Starter</h3>
            <p className="text-3xl font-mono font-bold text-white">$0 <span className="text-xs font-normal text-slate-400">/ forever</span></p>
            <p className="text-xs text-slate-400">
              Full access to bilingual AI Chat, Photo Studio Editor, Voice Assistant, and PDF Summarizer.
            </p>
          </div>
          <ul className="space-y-2.5 text-sm text-slate-300">
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-sky-400 shrink-0" />
              <span>English & Bengali streaming chat</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Canvas Photo Editor & PNG/JPEG export</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-sky-400 shrink-0" />
              <span>PDF document summary & Q&A</span>
            </li>
          </ul>
          <div className="py-2.5 px-4 rounded-xl border border-slate-700 text-center text-xs font-medium text-slate-300">
            Current Active Tier
          </div>
        </div>

        {/* Pro Plan */}
        <div className="rounded-2xl border border-amber-500/45 bg-gradient-to-br from-[#0F1733] via-[#13102F] to-[#1A1328] p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-2">
            <h3 className="font-display text-lg font-semibold text-amber-300">Yesmin Pro</h3>
            <p className="text-3xl font-mono font-bold text-white">
              {billingCycle === 'yearly' ? '$49.99' : '$6.99'}{' '}
              <span className="text-xs font-normal text-slate-400">
                / {billingCycle === 'yearly' ? 'year' : 'month'}
              </span>
            </p>
            <p className="text-xs text-slate-300">
              Designed for heavy daily creators on Android with Google Play Billing subscription verification.
            </p>
          </div>
          <ul className="space-y-2.5 text-sm text-slate-200">
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Priority low-latency Gemini response routing</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Server-connected Image Generation quota</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Extended cloud conversation sync & support</span>
            </li>
          </ul>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleSubscribe}
              className="flex-1 min-h-[44px] px-4 py-2.5 text-sm font-semibold rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-300 text-slate-950 hover:brightness-110 transition-all"
            >
              Continue with Google Play
            </button>
            <button
              type="button"
              onClick={handleRestore}
              className="min-h-[44px] px-4 py-2.5 text-xs font-medium rounded-xl border border-slate-700 text-slate-200 hover:bg-slate-800 flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Restore Purchases</span>
            </button>
          </div>
        </div>
      </div>

      {notice && (
        <div className="p-4 rounded-2xl border border-sky-500/35 bg-sky-950/20 flex items-start gap-3 text-xs text-sky-200">
          <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}

      {/* Comparison Matrix */}
      <div className="rounded-2xl border border-slate-800 bg-[#0A1124] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center gap-2 text-sm font-semibold text-slate-200">
          <ShieldCheck className="w-4 h-4 text-sky-400" />
          <span>Feature Comparison</span>
        </div>
        <div className="divide-y divide-slate-800/80 text-sm">
          {comparisonRows.map((row) => (
            <div
              key={row.feature}
              className="grid grid-cols-1 sm:grid-cols-3 gap-2 px-5 py-3.5 items-center"
            >
              <span className="font-medium text-slate-200">{row.feature}</span>
              <span className="text-xs text-slate-400">Free: {row.free}</span>
              <span className="text-xs text-amber-300 font-medium">Pro: {row.pro}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
