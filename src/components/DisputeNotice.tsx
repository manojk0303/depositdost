'use client';

import React, { useState } from 'react';
import { Copy, Check, MessageSquare, Mail, Printer, Globe2, Sparkles, Loader2, ArrowLeft } from 'lucide-react';
import { MoveInReport, MoveOutDisputeAssessment, ShareableNotice, NoticeLanguage } from '@/lib/types';

interface DisputeNoticeProps {
  report: MoveInReport;
  assessment: MoveOutDisputeAssessment;
  onBackToChecker: () => void;
}

export function DisputeNotice({ report, assessment, onBackToChecker }: DisputeNoticeProps) {
  const [activeLang, setActiveLang] = useState<NoticeLanguage>('en');
  const [notices, setNotices] = useState<ShareableNotice[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Generate notices using Gemini if not already generated
  const generateNotices = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/generate-notice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assessment,
          tenantName: report.tenantName,
          landlordName: report.landlordName,
          propertyAddress: report.propertyAddress,
          moveInDate: report.leaseStartDate,
          moveOutDate: new Date().toISOString().split('T')[0],
        }),
      });

      const json = await res.json();
      if (json.success && json.notices) {
        setNotices(json.notices);
      }
    } catch (err) {
      console.error('Failed to generate notices:', err);
    } finally {
      setLoading(false);
    }
  };

  // If notices haven't been fetched yet, automatically load on first mount
  React.useEffect(() => {
    if (notices.length === 0 && assessment) {
      generateNotices();
    }
  }, [assessment]);

  const currentNotice = notices.find(n => n.language === activeLang);

  const handleCopy = () => {
    if (!currentNotice) return;
    navigator.clipboard.writeText(currentNotice.body);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const openWhatsApp = () => {
    if (!currentNotice) return;
    const encoded = encodeURIComponent(currentNotice.body);
    window.open(`https://api.whatsapp.com/send?text=${encoded}`, '_blank');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Top action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <button
            onClick={onBackToChecker}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />
            Back to Deduction Reconciliation
          </button>
          <h2 className="text-base font-bold text-slate-900">Multilingual Shareable Dispute Reply</h2>
          <p className="text-xs text-slate-500">
            Formally grounded in Karnataka Rent Control & Model Tenancy Act precedents
          </p>
        </div>

        {/* Language switcher */}
        <div className="flex items-center space-x-1.5 bg-slate-100 p-1.5 rounded-xl">
          <button
            onClick={() => setActiveLang('en')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeLang === 'en' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            English
          </button>
          <button
            onClick={() => setActiveLang('hi')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeLang === 'hi' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Hindi (हिंदी)
          </button>
          <button
            onClick={() => setActiveLang('kn')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeLang === 'kn' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Kannada (ಕನ್ನಡ)
          </button>
        </div>
      </div>

      {/* Main Notice Viewer */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
        {loading ? (
          <div className="py-20 text-center text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3 text-brand-600" />
            <p className="text-sm font-semibold text-slate-800">Gemini 3.8 Flash Drafting Notice...</p>
            <p className="text-xs text-slate-400 mt-1">Cross-referencing legal clauses and move-in baseline photo tags</p>
          </div>
        ) : currentNotice ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <Globe2 className="w-4 h-4 text-brand-600" />
                <span className="text-xs font-bold text-slate-800">{currentNotice.languageName} Notice</span>
                {currentNotice.subject && (
                  <span className="text-xs text-slate-500 hidden sm:inline">· {currentNotice.subject}</span>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={handleCopy}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center space-x-1.5 transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy Text'}</span>
                </button>
                <button
                  onClick={openWhatsApp}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center space-x-1.5 shadow-sm transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Send via WhatsApp</span>
                </button>
                <button
                  onClick={handlePrint}
                  className="p-1.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                  title="Print / Save PDF"
                >
                  <Printer className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Formatted Message Card */}
            <div className="bg-slate-50/80 rounded-xl p-5 border border-slate-200 font-sans text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-wrap select-text">
              {currentNotice.body}
            </div>

            {/* Legal Disclaimer */}
            <p className="text-[11px] text-slate-400 italic text-center pt-2">
              Notice drafted with Gemini 3.8 Flash assistance. Human-reviewed; not a formal judicial verdict or legal counsel.
            </p>
          </div>
        ) : (
          <div className="py-12 text-center text-slate-400">
            <button
              onClick={generateNotices}
              className="px-4 py-2 rounded-xl bg-brand-600 text-white font-bold text-xs inline-flex items-center space-x-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>Draft Multilingual Notices</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
