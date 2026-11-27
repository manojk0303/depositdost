'use client';

import React, { useState } from 'react';
import { 
  AlertCircle, 
  CheckCircle2, 
  HelpCircle, 
  Sparkles, 
  Plus, 
  Trash2, 
  Scale, 
  ArrowRight,
  TrendingDown,
  Loader2
} from 'lucide-react';
import { MoveInReport, ClaimedDeduction, MoveOutDisputeAssessment, DeductionVerdict } from '@/lib/types';

interface MoveOutCheckerProps {
  report: MoveInReport;
  deductions: ClaimedDeduction[];
  assessment: MoveOutDisputeAssessment | null;
  onUpdateDeductions: (deductions: ClaimedDeduction[]) => void;
  onAssessmentCompleted: (assessment: MoveOutDisputeAssessment) => void;
  onProceedToNotices: () => void;
}

export function MoveOutChecker({
  report,
  deductions,
  assessment,
  onUpdateDeductions,
  onAssessmentCompleted,
  onProceedToNotices,
}: MoveOutCheckerProps) {
  const [verifying, setVerifying] = useState(false);
  const [agreementClause, setAgreementClause] = useState(
    'Tenant stayed 2 years. Lease clause 12: Tenant shall hand over the flat in good tenantable order with reasonable wear and tear excepted.'
  );

  // Form for adding new deduction claim
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<ClaimedDeduction['category']>('Painting');
  const [newAmount, setNewAmount] = useState<number | ''>('');
  const [newReason, setNewReason] = useState('');

  const handleAddDeduction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newAmount) return;

    const newItem: ClaimedDeduction = {
      id: `ded-${Date.now()}`,
      title: newTitle,
      category: newCategory,
      claimedAmount: Number(newAmount),
      landlordReason: newReason || 'Claimed by landlord at move-out inspection',
    };

    onUpdateDeductions([...deductions, newItem]);
    setNewTitle('');
    setNewAmount('');
    setNewReason('');
  };

  const handleDeleteDeduction = (id: string) => {
    onUpdateDeductions(deductions.filter(d => d.id !== id));
  };

  const runDisputeVerification = async () => {
    setVerifying(true);
    try {
      const res = await fetch('/api/verify-deductions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          depositAmount: report.depositAmount,
          tenancyDurationMonths: 24,
          claimedDeductions: deductions,
          moveInRooms: report.rooms,
          rentalAgreementText: agreementClause,
        }),
      });

      const json = await res.json();
      if (json.success && json.assessment) {
        onAssessmentCompleted(json.assessment);
      }
    } catch (err) {
      console.error('Failed to verify deductions:', err);
    } finally {
      setVerifying(false);
    }
  };

  const getVerdictBadge = (verdict?: DeductionVerdict) => {
    if (!verdict) return null;
    switch (verdict.status) {
      case 'EVIDENCE_BACKED_DISPUTE':
        return (
          <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
            EVIDENCE-BACKED DISPUTE
          </span>
        );
      case 'WEAR_AND_TEAR_DISPUTE':
        return (
          <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300 flex items-center">
            <AlertCircle className="w-3.5 h-3.5 mr-1 text-amber-600" />
            WEAR & TEAR DISPUTE
          </span>
        );
      case 'INVALID_DEDUCTION':
        return (
          <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300 flex items-center">
            <AlertCircle className="w-3.5 h-3.5 mr-1 text-rose-600" />
            INVALID CHARGE
          </span>
        );
      case 'VALID_LIABILITY':
        return (
          <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-300 flex items-center">
            VALID SETTLEMENT
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-300">
            REVIEW
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Financial Scorecard Banner */}
      {assessment && (
        <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-xl border border-slate-800">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-800 pb-6 mb-6">
            <div>
              <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                <Scale className="w-4 h-4" />
                <span>Gemini 3.8 Flash Dispute Verdict</span>
              </div>
              <h2 className="text-xl font-extrabold mt-1">Dispute Reconciliation Summary</h2>
              <p className="text-xs text-slate-300 mt-1 max-w-xl">
                {assessment.executiveSummary}
              </p>
            </div>

            <button
              onClick={onProceedToNotices}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs flex items-center space-x-2 shadow-lg transition-all active:scale-95"
            >
              <span>Generate WhatsApp / Email Notice</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60">
              <span className="text-[11px] text-slate-400 font-medium">Original Deposit</span>
              <p className="text-lg font-extrabold font-mono text-white mt-0.5">
                ₹{report.depositAmount.toLocaleString('en-IN')}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-900/40">
              <span className="text-[11px] text-rose-300 font-medium">Landlord Claimed</span>
              <p className="text-lg font-extrabold font-mono text-rose-400 mt-0.5">
                ₹{assessment.totalClaimedDeductions.toLocaleString('en-IN')}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-900/40">
              <span className="text-[11px] text-emerald-300 font-medium">Amount Disputed & Saved</span>
              <p className="text-lg font-extrabold font-mono text-emerald-400 mt-0.5 flex items-center justify-center">
                <TrendingDown className="w-4 h-4 mr-1 text-emerald-400" />
                ₹{assessment.totalDisputedSavings.toLocaleString('en-IN')}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-brand-950/40 border border-brand-900/40">
              <span className="text-[11px] text-brand-300 font-medium">Legitimate Refund to Tenant</span>
              <p className="text-lg font-extrabold font-mono text-brand-400 mt-0.5">
                ₹{assessment.recommendedRefundAmount.toLocaleString('en-IN')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Deductions Breakdown Table */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Landlord Claimed Deductions ({deductions.length})</h3>
            <p className="text-xs text-slate-500">Cross-examined against Move-In baseline photos and Bangalore tenancy laws</p>
          </div>

          <button
            onClick={runDisputeVerification}
            disabled={verifying || deductions.length === 0}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-emerald-600 hover:from-brand-500 hover:to-emerald-500 text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm disabled:opacity-50 transition-all"
          >
            {verifying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Evaluating against Move-In Baseline...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Run Gemini Dispute Verification</span>
              </>
            )}
          </button>
        </div>

        {deductions.length > 0 ? (
          <div className="space-y-3">
            {deductions.map(item => {
              const verdict = assessment?.verdicts.find(v => v.deductionId === item.id);

              return (
                <div
                  key={item.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold text-slate-900">{item.title}</span>
                        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                          {item.category}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 italic">&ldquo;{item.landlordReason}&rdquo;</p>
                    </div>

                    <div className="flex items-center space-x-3">
                      <div className="text-right">
                        <span className="text-xs text-slate-400 block">Claimed Amount</span>
                        <span className="text-sm font-bold font-mono text-slate-900">
                          ₹{item.claimedAmount.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <button
                        onClick={() => handleDeleteDeduction(item.id)}
                        className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-slate-200 transition-colors"
                        title="Delete deduction"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* If verdict exists, show evaluation details */}
                  {verdict && (
                    <div className="mt-3 pt-3 border-t border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                      <div className="md:col-span-4">
                        {getVerdictBadge(verdict)}
                      </div>

                      <div className="md:col-span-5 text-xs text-slate-700 leading-relaxed">
                        <p className="font-semibold text-slate-900">{verdict.legalRationale}</p>
                        {verdict.evidenceBaselineRef && (
                          <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                            Ref: {verdict.evidenceBaselineRef}
                          </p>
                        )}
                      </div>

                      <div className="md:col-span-3 text-right">
                        <div className="text-xs">
                          <span className="text-slate-500">Fair Liability: </span>
                          <span className="font-bold text-slate-900 font-mono">₹{verdict.fairAmount.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="text-xs">
                          <span className="text-emerald-700 font-semibold">Saved: </span>
                          <span className="font-bold text-emerald-700 font-mono">₹{verdict.disputedAmount.toLocaleString('en-IN')}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-8 text-center text-slate-400">
            <p className="text-xs font-medium">No deductions added yet.</p>
          </div>
        )}

        {/* Add Deduction Form */}
        <form onSubmit={handleAddDeduction} className="mt-5 pt-4 border-t border-slate-100">
          <span className="block text-xs font-bold text-slate-800 mb-2">Add New Landlord Claim</span>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-4">
              <input
                type="text"
                placeholder="Deduction title (e.g. Painting, Tile Fix)"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              />
            </div>

            <div className="sm:col-span-3">
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as any)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              >
                <option value="Painting">Painting</option>
                <option value="Deep Cleaning">Deep Cleaning</option>
                <option value="Fixtures/Hardware">Fixtures/Hardware</option>
                <option value="Flooring/Tiles">Flooring/Tiles</option>
                <option value="Maintenance/Misc">Maintenance/Misc</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <input
                type="number"
                placeholder="Amount (₹)"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value ? Number(e.target.value) : '')}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center space-x-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Claim</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
