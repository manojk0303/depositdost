'use client';

import React, { useState } from 'react';
import {
  FileText,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Loader2,
  Upload,
  X,
  Calendar,
  Scale,
  ArrowRight,
} from 'lucide-react';

interface ScannedClause {
  id: string;
  clauseTitle: string;
  clauseText: string;
  riskLevel: 'OK' | 'CAUTION' | 'RISKY' | 'ILLEGAL';
  riskLabel: string;
  explanation: string;
  tenantRights: string;
  recommendedAction: string;
}

interface AgreementAnalysis {
  overallRiskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'VERY_HIGH';
  summary: string;
  clauses: ScannedClause[];
  missingProtections: string[];
  keyDates?: {
    depositRefundDays?: number;
    noticePeriodDays?: number;
    lockInMonths?: number;
  };
}

const SAMPLE_RISKY_LEASE = `RENTAL AGREEMENT - BENGALURU (INDIRANAGAR 2BHK)
1. Security Deposit: Tenant shall pay ₹2,40,000 (8 months rent) as interest-free refundable security deposit.
2. Painting & Restoration: Upon vacating the premises, irrespective of the duration of stay, the Landlord shall deduct 100% of full apartment repainting and deep cleaning charges from the security deposit.
3. Lock-In & Notice: There is a mandatory 11-month lock-in period. After lock-in, Tenant must give 90 days written notice, whereas Landlord may terminate with 15 days notice.
4. Rent Escalation: Rent shall automatically increase by 12% every 11 months without prior negotiation.
5. Damages: Landlord's assessment of any wall marks, plumbing, or society lift usage fees shall be final and binding, and deductible from deposit without receipts.`;

interface AgreementScannerProps {
  onProceedToMoveIn?: () => void;
  onAgreementScanned?: (clauseSummary: string) => void;
}

export function AgreementScanner({ onProceedToMoveIn, onAgreementScanned }: AgreementScannerProps) {
  const [documentText, setDocumentText] = useState('');
  const [imageData, setImageData] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AgreementAnalysis | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1024;
        let width = img.width;
        let height = img.height;

        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          setImageData(canvas.toDataURL('image/jpeg', 0.85));
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const runScan = async () => {
    if (!documentText.trim() && !imageData) {
      setErrorMsg('Please paste your rental agreement text or upload a photo of the agreement.');
      return;
    }

    setScanning(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/scan-agreement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentText: documentText.trim() || undefined,
          imageData: imageData || undefined,
        }),
      });
      const json = await res.json();
      if (json.success && json.analysis) {
        setAnalysis(json.analysis);
        if (onAgreementScanned) {
          const flagged = (json.analysis.clauses || [])
            .filter((c: ScannedClause) => c.riskLevel !== 'OK')
            .map((c: ScannedClause) => `[${c.riskLevel}] ${c.clauseTitle}: "${c.clauseText}"`)
            .join(' | ');
          const carriedText = flagged || documentText.trim().slice(0, 400);
          if (carriedText) onAgreementScanned(carriedText);
        }
      } else {
        setErrorMsg(json.error || 'Failed to scan rental agreement.');
      }
    } catch (err) {
      console.error('Agreement scan failed:', err);
      setErrorMsg('Network error while scanning rental agreement.');
    } finally {
      setScanning(false);
    }
  };

  const getRiskBadge = (level: ScannedClause['riskLevel']) => {
    switch (level) {
      case 'ILLEGAL':
        return 'bg-rose-100 text-rose-800 border-rose-300';
      case 'RISKY':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'CAUTION':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'OK':
      default:
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    }
  };

  const getOverallBannerStyle = (level: AgreementAnalysis['overallRiskLevel']) => {
    switch (level) {
      case 'VERY_HIGH':
      case 'HIGH':
        return 'from-rose-950 via-slate-900 to-slate-900 border-rose-900/60';
      case 'MEDIUM':
        return 'from-amber-950 via-slate-900 to-slate-900 border-amber-900/60';
      case 'LOW':
      default:
        return 'from-emerald-950 via-slate-900 to-slate-900 border-emerald-900/60';
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900">
        <span className="font-bold">Day-0 Lease Shield: </span>
        <span>
          Before signing your rental agreement, scan it with <b>Gemini 4 Hydrogen</b> to catch illegal painting deductions, excessive lock-ins, or missing deposit refund timelines under Karnataka Rent Control &amp; Model Tenancy Act.
        </span>
      </div>

      {/* Input Card */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center">
              <FileText className="w-4 h-4 mr-1.5 text-brand-600" />
              Rental Agreement Risk Scanner
            </h2>
            <p className="text-xs text-slate-500">
              Paste lease clauses or upload a photo of your rental agreement page
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => {
                setDocumentText(SAMPLE_RISKY_LEASE);
                setErrorMsg(null);
              }}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors"
            >
              Load Sample Bengaluru Lease
            </button>

            <label className="cursor-pointer px-3 py-1.5 rounded-xl text-xs font-semibold bg-brand-50 hover:bg-brand-100 text-brand-700 flex items-center space-x-1.5 transition-colors">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Photo</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {imageData && (
          <div className="relative inline-block rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
            <img src={imageData} alt="Uploaded lease page" className="h-32 w-auto object-cover" />
            <button
              type="button"
              onClick={() => setImageData(null)}
              className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow"
              title="Remove image"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <textarea
          rows={6}
          value={documentText}
          onChange={(e) => setDocumentText(e.target.value)}
          placeholder="Paste your rental agreement text or specific clauses here (e.g. Security Deposit, Painting, Lock-in, Notice Period)..."
          className="w-full p-3.5 text-xs rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 leading-relaxed"
        />

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400">
            Powered by Gemini 4 Hydrogen · Strict JSON Caveman Protocol
          </span>
          <button
            type="button"
            onClick={runScan}
            disabled={scanning || (!documentText.trim() && !imageData)}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-emerald-600 hover:from-brand-500 hover:to-emerald-500 text-white text-xs font-bold flex items-center justify-center space-x-2 shadow-sm disabled:opacity-50 transition-all"
          >
            {scanning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Scanning Clauses with Gemini 4...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Scan Agreement for Red Flags</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Analysis Results */}
      {analysis && (
        <div className="space-y-6">
          {/* Summary Banner */}
          <div
            className={`bg-gradient-to-br ${getOverallBannerStyle(analysis.overallRiskLevel)} text-white rounded-2xl p-6 shadow-xl border`}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-amber-400">
                  <ShieldAlert className="w-4 h-4" />
                  <span>Overall Lease Risk: {analysis.overallRiskLevel.replace('_', ' ')}</span>
                </div>
                <h3 className="text-lg font-extrabold mt-1">Agreement Audit Summary</h3>
                <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                  {analysis.summary}
                </p>
              </div>

              {onProceedToMoveIn && (
                <button
                  onClick={onProceedToMoveIn}
                  className="px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold flex items-center space-x-1.5 shadow transition-all self-start md:self-center"
                >
                  <span>Proceed to Move-In Baseline</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {analysis.keyDates && (
              <div className="grid grid-cols-3 gap-3 mt-5 pt-5 border-t border-white/10 text-center">
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <span className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
                    <Calendar className="w-3 h-3" /> Deposit Refund Window
                  </span>
                  <p className="text-base font-extrabold font-mono mt-0.5">
                    {analysis.keyDates.depositRefundDays !== undefined
                      ? `${analysis.keyDates.depositRefundDays} days`
                      : 'Not Specified'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <span className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
                    <Calendar className="w-3 h-3" /> Notice Period
                  </span>
                  <p className="text-base font-extrabold font-mono mt-0.5">
                    {analysis.keyDates.noticePeriodDays !== undefined
                      ? `${analysis.keyDates.noticePeriodDays} days`
                      : 'Not Specified'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <span className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
                    <Calendar className="w-3 h-3" /> Lock-In Period
                  </span>
                  <p className="text-base font-extrabold font-mono mt-0.5">
                    {analysis.keyDates.lockInMonths !== undefined
                      ? `${analysis.keyDates.lockInMonths} months`
                      : 'Not Specified'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Clause-by-Clause Findings */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center">
              <Scale className="w-4 h-4 mr-1.5 text-brand-600" />
              Clause-by-Clause Analysis ({analysis.clauses.length})
            </h3>

            <div className="space-y-3">
              {analysis.clauses.map((clause, idx) => (
                <div
                  key={clause.id || idx}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">{clause.clauseTitle}</span>
                    <span
                      className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${getRiskBadge(
                        clause.riskLevel
                      )}`}
                    >
                      {clause.riskLevel} · {clause.riskLabel}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 italic bg-white p-2.5 rounded-lg border border-slate-100">
                    &ldquo;{clause.clauseText}&rdquo;
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-1">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        Why It Matters
                      </span>
                      <p className="text-slate-700 mt-0.5">{clause.explanation}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-emerald-700 block">
                        Your Legal Rights
                      </span>
                      <p className="text-slate-700 mt-0.5">{clause.tenantRights}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-brand-700 block">
                        Recommended Action
                      </span>
                      <p className="text-slate-900 font-semibold mt-0.5">{clause.recommendedAction}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Missing Protections */}
          {analysis.missingProtections && analysis.missingProtections.length > 0 && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 flex items-center mb-3">
                <AlertTriangle className="w-4 h-4 mr-1.5 text-amber-600" />
                Missing Tenant Protections ({analysis.missingProtections.length})
              </h3>
              <ul className="space-y-2">
                {analysis.missingProtections.map((item, i) => (
                  <li
                    key={i}
                    className="flex items-start space-x-2 text-xs text-slate-700 bg-amber-50/60 p-2.5 rounded-xl border border-amber-100"
                  >
                    <CheckCircle2 className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
