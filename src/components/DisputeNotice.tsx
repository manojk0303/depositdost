'use client';

import React, { useState } from 'react';
import { Copy, Check, MessageSquare, Printer, Globe2, Sparkles, Loader2, ArrowLeft, Scale, Gavel, Clock, CheckCircle2 } from 'lucide-react';
import { MoveInReport, MoveOutDisputeAssessment, ShareableNotice, NoticeLanguage } from '@/lib/types';

interface EscalationKit {
  nchComplaint: {
    subject: string;
    body: string;
    portalUrl: string;
    filingInstructions: string;
  };
  rentAuthorityPetition: {
    subject: string;
    body: string;
    whereTofFile: string;
    courtFee: string;
  };
  legalNoticeDraft: {
    subject: string;
    body: string;
    legalBasis: string;
  };
  escalationTimeline: Array<{
    day: string;
    action: string;
    details: string;
  }>;
  keyLegalPoints: string[];
}

interface DisputeNoticeProps {
  report: MoveInReport;
  assessment: MoveOutDisputeAssessment;
  onBackToChecker: () => void;
}

export function DisputeNotice({ report, assessment, onBackToChecker }: DisputeNoticeProps) {
  const [activeLang, setActiveLang] = useState<NoticeLanguage>('en');
  const [notices, setNotices] = useState<ShareableNotice[]>([]);
  const [loading, setLoading] = useState(false);
  const [noticeError, setNoticeError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [humanApproved, setHumanApproved] = useState(false);

  const [escalation, setEscalation] = useState<EscalationKit | null>(null);
  const [escalationModel, setEscalationModel] = useState<string | null>(null);
  const [escalationLoading, setEscalationLoading] = useState(false);
  const [escalationError, setEscalationError] = useState<string | null>(null);
  const [escalationTab, setEscalationTab] = useState<'nch' | 'petition' | 'notice' | 'timeline'>('nch');
  const [copiedEscalation, setCopiedEscalation] = useState(false);

  // Generate notices using Gemini if not already generated
  const generateNotices = async () => {
    setLoading(true);
    setNoticeError(null);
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
      } else {
        setNoticeError(json.error || 'Failed to draft notices. Please try again.');
      }
    } catch (err) {
      console.error('Failed to generate notices:', err);
      setNoticeError('Network error while drafting notices. Please retry.');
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

  const generateEscalationKit = async () => {
    setEscalationLoading(true);
    setEscalationError(null);
    try {
      const res = await fetch('/api/generate-escalation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ report, assessment }),
      });
      const json = await res.json();
      if (json.success && json.escalation) {
        setEscalation(json.escalation);
        setEscalationModel(json.modelUsed || null);
      } else {
        setEscalationError(json.error || 'Failed to generate legal escalation kit.');
      }
    } catch (err) {
      console.error('Failed to generate escalation kit:', err);
      setEscalationError('Network error while generating legal escalation kit.');
    } finally {
      setEscalationLoading(false);
    }
  };

  const copyEscalationText = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedEscalation(true);
    setTimeout(() => setCopiedEscalation(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Top action bar */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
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
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1.5 rounded-xl">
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
          <button
            onClick={() => setActiveLang('ta')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeLang === 'ta' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tamil (தமிழ்)
          </button>
        </div>
      </div>

      {/* Main Notice Viewer */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
        {loading ? (
          <div className="py-20 text-center text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3 text-brand-600" />
            <p className="text-sm font-semibold text-slate-800">Gemini 4 Hydrogen Drafting Notice...</p>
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

              <div className="no-print flex items-center space-x-2">
                <button
                  onClick={handleCopy}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center space-x-1.5 transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy Text'}</span>
                </button>
                <button
                  onClick={openWhatsApp}
                  disabled={!humanApproved}
                  title={humanApproved ? 'Open pre-filled WhatsApp message' : 'Confirm human review below before sending externally'}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed text-white flex items-center space-x-1.5 shadow-sm transition-colors"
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

            {/* Human-in-the-Loop Approval Gate */}
            <label className="no-print flex items-start space-x-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={humanApproved}
                onChange={(e) => setHumanApproved(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-amber-400 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-xs text-amber-950 leading-relaxed">
                <strong className="font-bold">Human Approval Required:</strong> I have reviewed the security deposit figures (₹{assessment.recommendedRefundAmount.toLocaleString('en-IN')} expected refund), lease dates, and photo evidence, and approve sending this financial/legal notice externally.
              </span>
            </label>

            {/* Legal Disclaimer */}
            <p className="text-[11px] text-slate-400 italic text-center pt-1">
              Notice drafted with Gemini 4 Hydrogen assistance. Human-reviewed; not a formal judicial verdict or legal counsel.
            </p>
          </div>
        ) : (
          <div className="py-12 text-center text-slate-400 space-y-3">
            {noticeError && (
              <div className="max-w-md mx-auto p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {noticeError}
              </div>
            )}
            <button
              onClick={generateNotices}
              className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs inline-flex items-center space-x-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>{noticeError ? 'Retry Drafting Notices' : 'Draft Multilingual Notices'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Legal Escalation Kit Section */}
      <div className="no-print bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-bold text-rose-700 uppercase tracking-wider">
              <Gavel className="w-4 h-4" />
              <span>If Landlord Still Refuses</span>
              {escalationModel && (
                <span className="text-[10px] font-mono normal-case px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Drafted by {escalationModel}
                </span>
              )}
            </div>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">
              Legal Escalation Kit (NCH · Rent Authority · 15-Day Demand Notice)
            </h3>
            <p className="text-xs text-slate-500">
              Pre-filled formal complaints grounded in your Move-In baseline &amp; Karnataka Rent Control / Model Tenancy Act
            </p>
          </div>

          {!escalation && (
            <button
              onClick={generateEscalationKit}
              disabled={escalationLoading}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center space-x-2 shadow-sm disabled:opacity-50 transition-all"
            >
              {escalationLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Gemini 4 Neon Drafting Legal Kit...</span>
                </>
              ) : (
                <>
                  <Scale className="w-4 h-4 text-amber-400" />
                  <span>Generate Legal Escalation Kit</span>
                </>
              )}
            </button>
          )}
        </div>

        {escalationError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {escalationError}
          </div>
        )}

        {escalation && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1.5 rounded-xl text-xs font-semibold">
              <button
                onClick={() => setEscalationTab('nch')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  escalationTab === 'nch' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                1. NCH Helpline Complaint
              </button>
              <button
                onClick={() => setEscalationTab('petition')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  escalationTab === 'petition' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                2. Rent Authority Petition
              </button>
              <button
                onClick={() => setEscalationTab('notice')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  escalationTab === 'notice' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                3. 15-Day Legal Notice
              </button>
              <button
                onClick={() => setEscalationTab('timeline')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  escalationTab === 'timeline' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                4. Action Timeline &amp; Rights
              </button>
            </div>

            {escalationTab === 'nch' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">{escalation.nchComplaint.subject}</span>
                  <button
                    onClick={() => copyEscalationText(`${escalation.nchComplaint.subject}\n\n${escalation.nchComplaint.body}`)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center space-x-1.5"
                  >
                    {copiedEscalation ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedEscalation ? 'Copied!' : 'Copy Complaint'}</span>
                  </button>
                </div>
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {escalation.nchComplaint.body}
                </div>
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
                  <span className="font-bold">How to File ({escalation.nchComplaint.portalUrl}): </span>
                  {escalation.nchComplaint.filingInstructions}
                </div>
              </div>
            )}

            {escalationTab === 'petition' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">{escalation.rentAuthorityPetition.subject}</span>
                  <button
                    onClick={() => copyEscalationText(`${escalation.rentAuthorityPetition.subject}\n\n${escalation.rentAuthorityPetition.body}`)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center space-x-1.5"
                  >
                    {copiedEscalation ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedEscalation ? 'Copied!' : 'Copy Petition'}</span>
                  </button>
                </div>
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {escalation.rentAuthorityPetition.body}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-100 text-slate-800">
                    <span className="font-bold block">Where to File:</span>
                    {escalation.rentAuthorityPetition.whereTofFile}
                  </div>
                  <div className="p-3 rounded-xl bg-slate-100 text-slate-800">
                    <span className="font-bold block">Estimated Court Fee:</span>
                    {escalation.rentAuthorityPetition.courtFee}
                  </div>
                </div>
              </div>
            )}

            {escalationTab === 'notice' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">{escalation.legalNoticeDraft.subject}</span>
                  <button
                    onClick={() => copyEscalationText(`${escalation.legalNoticeDraft.subject}\n\n${escalation.legalNoticeDraft.body}`)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center space-x-1.5"
                  >
                    {copiedEscalation ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedEscalation ? 'Copied!' : 'Copy Legal Notice'}</span>
                  </button>
                </div>
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {escalation.legalNoticeDraft.body}
                </div>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  <span className="font-bold">Legal Basis: </span>
                  {escalation.legalNoticeDraft.legalBasis}
                </div>
              </div>
            )}

            {escalationTab === 'timeline' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold text-slate-800 flex items-center">
                    <Clock className="w-3.5 h-3.5 mr-1.5 text-brand-600" />
                    Step-by-Step Escalation Timeline
                  </h4>
                  {escalation.escalationTimeline.map((step, i) => (
                    <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                      <span className="font-bold text-brand-700">{step.day}: {step.action}</span>
                      <p className="text-slate-600 mt-0.5">{step.details}</p>
                    </div>
                  ))}
                </div>
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold text-slate-800 flex items-center">
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
                    Your Strongest Legal Points
                  </h4>
                  {escalation.keyLegalPoints.map((pt, i) => (
                    <div key={i} className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950">
                      {pt}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
