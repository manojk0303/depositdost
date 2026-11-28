'use client';

import React, { useState, useEffect } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Plus,
  Trash2,
  Scale,
  ArrowRight,
  TrendingDown,
  Loader2,
  X,
  Camera,
  TrendingUp,
  Zap,
  Maximize2
} from 'lucide-react';
import { MoveInReport, ClaimedDeduction, MoveOutDisputeAssessment, DeductionVerdict } from '@/lib/types';
import { analyzeMarketRate } from '@/lib/marketRates';

interface MoveOutCheckerProps {
  report: MoveInReport;
  deductions: ClaimedDeduction[];
  assessment: MoveOutDisputeAssessment | null;
  scannedAgreementText?: string;
  onUpdateDeductions: (deductions: ClaimedDeduction[]) => void;
  onAssessmentCompleted: (assessment: MoveOutDisputeAssessment) => void;
  onProceedToNotices: () => void;
}

function computeMonthsSince(dateStr: string): number {
  const start = new Date(dateStr);
  if (Number.isNaN(start.getTime())) return 24;
  const now = new Date();
  const months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  return Math.max(1, months);
}

function findMatchingMoveInPhoto(
  deduction: ClaimedDeduction,
  rooms: MoveInReport['rooms']
): { photo: string; roomType: string; capturedAt: string } | null {
  const text = `${deduction.title} ${deduction.landlordReason} ${deduction.category}`.toLowerCase();
  const roomsWithPhotos = rooms.filter(r => r.photos && r.photos.length > 0);
  if (roomsWithPhotos.length === 0) return null;

  const matchByKeyword = roomsWithPhotos.find(r => {
    const rt = r.roomType.toLowerCase();
    if (rt.includes('kitchen') && (text.includes('kitchen') || text.includes('tap') || text.includes('sink') || text.includes('grease') || text.includes('backsplash'))) return true;
    if (rt.includes('living') && (text.includes('living') || text.includes('ac') || text.includes('hall') || text.includes('paint') || text.includes('wall'))) return true;
    if (rt.includes('bedroom') && text.includes('bedroom')) return true;
    if (rt.includes('bathroom') && (text.includes('bath') || text.includes('toilet') || text.includes('geyser'))) return true;
    if (rt.includes('balcony') && text.includes('balcony')) return true;
    return false;
  });

  if (matchByKeyword) {
    return {
      photo: matchByKeyword.photos[0],
      roomType: matchByKeyword.roomType,
      capturedAt: matchByKeyword.capturedAt,
    };
  }
  return null;
}

export function MoveOutChecker({
  report,
  deductions,
  assessment,
  scannedAgreementText,
  onUpdateDeductions,
  onAssessmentCompleted,
  onProceedToNotices,
}: MoveOutCheckerProps) {
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tenancyMonths, setTenancyMonths] = useState<number>(() => computeMonthsSince(report.leaseStartDate));
  const [agreementClause, setAgreementClause] = useState(
    'Tenant stayed 2 years. Lease clause 12: Tenant shall hand over the flat in good tenantable order with reasonable wear and tear excepted.'
  );
  const [compareModal, setCompareModal] = useState<{
    title: string;
    moveInPhoto?: string;
    moveInLabel?: string;
    moveOutPhoto?: string;
  } | null>(null);

  useEffect(() => {
    setTenancyMonths(computeMonthsSince(report.leaseStartDate));
  }, [report.leaseStartDate]);

  useEffect(() => {
    if (scannedAgreementText) {
      setAgreementClause(scannedAgreementText);
    }
  }, [scannedAgreementText]);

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

  const handleMoveOutPhotoUpload = (deductionId: string, e: React.ChangeEvent<HTMLInputElement>) => {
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
          const compressed = canvas.toDataURL('image/jpeg', 0.82);
          onUpdateDeductions(
            deductions.map(d => d.id === deductionId ? { ...d, moveOutPhoto: compressed } : d)
          );
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const removeMoveOutPhoto = (deductionId: string) => {
    onUpdateDeductions(
      deductions.map(d => d.id === deductionId ? { ...d, moveOutPhoto: undefined } : d)
    );
  };

  const runDisputeVerification = async () => {
    setVerifying(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/verify-deductions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          depositAmount: report.depositAmount,
          tenancyDurationMonths: tenancyMonths,
          claimedDeductions: deductions,
          moveInRooms: report.rooms,
          rentalAgreementText: agreementClause,
        }),
      });

      const json = await res.json();
      if (json.success && json.assessment) {
        onAssessmentCompleted(json.assessment);
      } else {
        setErrorMsg(json.error || 'Failed to verify deductions');
      }
    } catch (err) {
      console.error('Failed to verify deductions:', err);
      setErrorMsg('Network error while verifying deductions.');
    } finally {
      setVerifying(false);
    }
  };

  const getVerdictBadge = (verdict?: DeductionVerdict) => {
    if (!verdict) return null;
    switch (verdict.status) {
      case 'EVIDENCE_BACKED_DISPUTE':
        return (
          <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 inline-flex items-center">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
            EVIDENCE-BACKED DISPUTE
          </span>
        );
      case 'WEAR_AND_TEAR_DISPUTE':
        return (
          <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300 inline-flex items-center">
            <AlertCircle className="w-3.5 h-3.5 mr-1 text-amber-600" />
            WEAR & TEAR DISPUTE
          </span>
        );
      case 'INVALID_DEDUCTION':
        return (
          <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300 inline-flex items-center">
            <AlertCircle className="w-3.5 h-3.5 mr-1 text-rose-600" />
            INVALID CHARGE
          </span>
        );
      case 'VALID_LIABILITY':
        return (
          <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-300 inline-flex items-center">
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
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-xs text-blue-900">
        <span className="font-bold">How Step 2 (Move-Out) Works: </span>
        <span>1. Review or add landlord deduction claims → 2. Upload current Move-Out photos for any claim (or remove demo photos with ×) → 3. Click <b>Run Gemini Dispute Verification</b> to compare Move-In vs Move-Out evidence.</span>
      </div>

      {assessment && (
        <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-xl border border-slate-800">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-800 pb-6 mb-6">
            <div>
              <div className="flex items-center flex-wrap gap-2 text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                <span className="inline-flex items-center space-x-1.5">
                  <Scale className="w-4 h-4" />
                  <span>
                    {assessment.escalatedToNeon
                      ? 'Decisions API → Escalated to Gemini 4 Neon'
                      : 'Decisions API → Fast-Path Gemini 4 Hydrogen'}
                  </span>
                </span>
                {assessment.decisionsLatencyMs !== undefined && (
                  <span className="text-[10px] font-mono normal-case px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 inline-flex items-center">
                    <Zap className="w-3 h-3 mr-1" />
                    gemini-decision-1 (choice+noul+score): {assessment.decisionsLatencyMs}ms · 0 output tokens
                  </span>
                )}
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
              <span>Step 3: Generate WhatsApp / Email Notice</span>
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

      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Landlord Claimed Deductions ({deductions.length})</h3>
            <p className="text-xs text-slate-500">Attach Move-Out photos to compare directly against your Move-In baseline</p>
          </div>

          <button
            onClick={runDisputeVerification}
            disabled={verifying || deductions.length === 0}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-emerald-600 hover:from-brand-500 hover:to-emerald-500 text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm disabled:opacity-50 transition-all"
          >
            {verifying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Comparing Move-In vs Move-Out...</span>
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
          <div className="space-y-4">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {errorMsg}
              </div>
            )}
            {deductions.map(item => {
              const verdict = assessment?.verdicts.find(v => v.deductionId === item.id);
              const gateInfo = assessment?.decisionsGate?.[item.id];
              const marketCheck = analyzeMarketRate(item.category, item.claimedAmount);
              const matchedMoveIn = findMatchingMoveInPhoto(item, report.rooms);

              return (
                <div
                  key={item.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                        <span className="text-xs font-bold text-slate-900">{item.title}</span>
                        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                          {item.category}
                        </span>
                        {marketCheck && marketCheck.isOverquoted && (
                          <span
                            className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200 inline-flex items-center"
                            title={`${marketCheck.benchmark.note} (Sources: ${marketCheck.benchmark.sources.join(', ')})`}
                          >
                            <TrendingUp className="w-3 h-3 mr-1" />
                            {marketCheck.overquoteLabel} · Fair: {marketCheck.fairEstimate}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1 italic">&ldquo;{item.landlordReason}&rdquo;</p>
                      {marketCheck && (
                        <p className="text-[11px] text-slate-500 mt-1">
                          Bengaluru Benchmark ({marketCheck.benchmark.unit}): <span className="font-semibold text-slate-700">{marketCheck.fairEstimate}</span> · {marketCheck.benchmark.note}
                        </p>
                      )}
                    </div>

                    {/* Side-by-Side Move-In vs Move-Out Visual Evidence */}
                    <div className="flex items-center space-x-2.5 flex-wrap gap-y-2">
                      {matchedMoveIn && (
                        <button
                          type="button"
                          onClick={() =>
                            setCompareModal({
                              title: item.title,
                              moveInPhoto: matchedMoveIn.photo,
                              moveInLabel: `${matchedMoveIn.roomType} (Day-1 Baseline)`,
                              moveOutPhoto: item.moveOutPhoto,
                            })
                          }
                          title="Click to compare Move-In vs Move-Out photos"
                          className="relative w-24 h-16 rounded-lg overflow-hidden border border-emerald-300 bg-slate-100 flex-shrink-0 group"
                        >
                          <img src={matchedMoveIn.photo} alt="Move-in baseline" className="w-full h-full object-cover" />
                          <span className="absolute bottom-0.5 left-0.5 text-[9px] font-mono bg-emerald-700/90 text-white px-1 rounded">
                            Move-In
                          </span>
                          <span className="absolute top-1 right-1 w-4 h-4 rounded bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <Maximize2 className="w-2.5 h-2.5" />
                          </span>
                        </button>
                      )}

                      {item.moveOutPhoto ? (
                        <div className="relative w-24 h-16 rounded-lg overflow-hidden border border-slate-300 bg-slate-100 flex-shrink-0 group">
                          <img
                            src={item.moveOutPhoto}
                            alt="Move-out evidence"
                            onClick={() =>
                              setCompareModal({
                                title: item.title,
                                moveInPhoto: matchedMoveIn?.photo,
                                moveInLabel: matchedMoveIn ? `${matchedMoveIn.roomType} (Day-1 Baseline)` : undefined,
                                moveOutPhoto: item.moveOutPhoto,
                              })
                            }
                            className="w-full h-full object-cover cursor-pointer"
                          />
                          <button
                            type="button"
                            onClick={() => removeMoveOutPhoto(item.id)}
                            title="Remove move-out photo"
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          <span className="absolute bottom-0.5 left-0.5 text-[9px] font-mono bg-black/70 text-white px-1 rounded">
                            Move-Out
                          </span>
                        </div>
                      ) : (
                        <label className="cursor-pointer px-2.5 py-1.5 rounded-lg border border-dashed border-slate-300 hover:border-brand-500 text-[11px] font-semibold text-slate-600 hover:text-brand-700 flex items-center space-x-1 bg-white">
                          <Camera className="w-3.5 h-3.5" />
                          <span>Add Move-Out Photo</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleMoveOutPhotoUpload(item.id, e)}
                            className="hidden"
                          />
                        </label>
                      )}

                      <div className="text-right min-w-[90px]">
                        <span className="text-xs text-slate-400 block">Claimed</span>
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

                  {verdict && (
                    <div className="mt-3 pt-3 border-t border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                      <div className="md:col-span-4 space-y-1.5">
                        {getVerdictBadge(verdict)}
                        {gateInfo && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            <span className="text-[10px] font-mono text-indigo-700 bg-indigo-50 border border-indigo-200 rounded px-1.5 py-0.5 inline-flex items-center">
                              <Zap className="w-2.5 h-2.5 mr-1 text-indigo-600" />
                              {gateInfo.choice} ({Math.round(gateInfo.confidence * 100)}%)
                            </span>
                            {gateInfo.overchargeProbability !== undefined && (
                              <span className="text-[10px] font-mono text-rose-700 bg-rose-50 border border-rose-200 rounded px-1.5 py-0.5">
                                P(overcharged): {Math.round(gateInfo.overchargeProbability * 100)}%
                              </span>
                            )}
                            {gateInfo.disputeStrengthScore !== undefined && (
                              <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5">
                                Strength: {gateInfo.disputeStrengthScore.toFixed(1)}/3
                              </span>
                            )}
                          </div>
                        )}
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

        <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-9">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Relevant Lease Clause {scannedAgreementText ? '(Auto-imported from Step 0 Lease Scanner)' : '(Optional — used by Gemini for legal cross-checking)'}
            </label>
            <input
              type="text"
              value={agreementClause}
              onChange={(e) => setAgreementClause(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Tenancy Duration (Months)
            </label>
            <input
              type="number"
              min={1}
              max={240}
              value={tenancyMonths}
              onChange={(e) => setTenancyMonths(Math.max(1, Number(e.target.value) || 1))}
              className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 font-mono"
            />
          </div>
        </div>

        <form onSubmit={handleAddDeduction} className="mt-5 pt-4 border-t border-slate-100">
          <span className="block text-xs font-bold text-slate-800 mb-2">Add New Landlord Claim</span>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-3">
              <input
                type="text"
                placeholder="Deduction title (e.g. Painting, Tile Fix)"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              />
            </div>

            <div className="sm:col-span-2">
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

            <div className="sm:col-span-2">
              <input
                type="number"
                placeholder="Amount (₹)"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value ? Number(e.target.value) : '')}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 font-mono"
              />
            </div>

            <div className="sm:col-span-3">
              <input
                type="text"
                placeholder="Landlord's stated reason (optional)"
                value={newReason}
                onChange={(e) => setNewReason(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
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

      {/* Side-by-Side Move-In vs Move-Out Lightbox */}
      {compareModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-sm"
          onClick={() => setCompareModal(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full p-5 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Visual Evidence Comparison</h3>
                <p className="text-xs text-slate-500">{compareModal.title}</p>
              </div>
              <button
                onClick={() => setCompareModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {compareModal.moveInPhoto && (
                <div className="space-y-1.5">
                  <span className="inline-block text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    Day-1 Move-In · {compareModal.moveInLabel}
                  </span>
                  <img
                    src={compareModal.moveInPhoto}
                    alt="Move-In Baseline"
                    className="w-full max-h-[55vh] object-contain rounded-xl border border-emerald-200 bg-slate-100"
                  />
                </div>
              )}
              {compareModal.moveOutPhoto && (
                <div className="space-y-1.5">
                  <span className="inline-block text-[11px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                    Move-Out Claim Photo
                  </span>
                  <img
                    src={compareModal.moveOutPhoto}
                    alt="Move-Out Claim"
                    className="w-full max-h-[55vh] object-contain rounded-xl border border-slate-200 bg-slate-100"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
