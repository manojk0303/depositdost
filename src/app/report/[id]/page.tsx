'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ShieldCheck, CheckCircle2, Lock, ArrowLeft } from 'lucide-react';
import { MoveInReport } from '@/lib/types';
import { BENGALURU_DEMO_REPORT, getStoredMoveInReport, saveMoveInReport } from '@/lib/storage';

export default function ShareableReportPage() {
  const params = useParams();
  const [report, setReport] = useState<MoveInReport>(BENGALURU_DEMO_REPORT);
  const [acknowledged, setAcknowledged] = useState(BENGALURU_DEMO_REPORT.landlordAcknowledged);
  const [ackNotes, setAckNotes] = useState(BENGALURU_DEMO_REPORT.acknowledgmentNotes || '');

  useEffect(() => {
    const saved = getStoredMoveInReport();
    if (saved) {
      setReport(saved);
      setAcknowledged(saved.landlordAcknowledged);
      setAckNotes(saved.acknowledgmentNotes || '');
    }
  }, []);

  const handleAcknowledge = () => {
    const updatedReport: MoveInReport = {
      ...report,
      landlordAcknowledged: true,
      acknowledgedAt: new Date().toISOString(),
      acknowledgmentNotes: ackNotes.trim() || 'Move-in baseline condition acknowledged digitally.',
    };
    setReport(updatedReport);
    setAcknowledged(true);
    saveMoveInReport(updatedReport);
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        {/* Banner */}
        <div className="bg-slate-900 text-white p-6 sm:p-8">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-6 h-6 text-emerald-400" />
              <span className="font-extrabold text-lg tracking-tight">DepositDost Shared Record</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-[11px] font-mono uppercase bg-slate-800 text-slate-300 px-2.5 py-1 rounded">
                ID: {params.id || report.id}
              </span>
              <Link
                href="/"
                className="text-[11px] font-semibold bg-white/10 hover:bg-white/20 text-white px-2.5 py-1 rounded inline-flex items-center space-x-1 transition-colors"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>Open App</span>
              </Link>
            </div>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold mt-4">{report.propertyAddress}</h1>
          <p className="text-xs text-slate-400 mt-1">
            Official Move-In Property Baseline Record · Both Sides Keep The Same Baseline
          </p>
        </div>

        {/* Property Metadata */}
        <div className="p-6 border-b border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-slate-400 block font-medium">Tenant</span>
            <span className="font-bold text-slate-800 text-sm">{report.tenantName}</span>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">Landlord</span>
            <span className="font-bold text-slate-800 text-sm">{report.landlordName}</span>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">Deposit Held</span>
            <span className="font-bold text-emerald-700 text-sm font-mono">
              ₹{report.depositAmount.toLocaleString('en-IN')}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">Move-In Date</span>
            <span className="font-bold text-slate-800 text-sm">{report.leaseStartDate}</span>
          </div>
        </div>

        {/* Room Inspection Baseline Findings */}
        <div className="p-6 space-y-6">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Room-By-Room Condition Baseline ({report.rooms.length} Rooms Scanned)
          </h2>

          <div className="space-y-4">
            {report.rooms.map(room => (
              <div key={room.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-slate-800">{room.roomType}</h3>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    room.overallStatus === 'Pristine'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {room.overallStatus}
                  </span>
                </div>

                {room.photos && room.photos.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-3">
                    {room.photos.map((photo, idx) => (
                      <div key={idx} className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                        <img
                          src={photo}
                          alt={`${room.roomType} move-in photo ${idx + 1}`}
                          className="w-full h-28 object-cover"
                        />
                        <span className="absolute bottom-1 left-1 text-[9px] font-mono bg-black/70 text-white px-1.5 py-0.5 rounded">
                          Day-1 #{idx + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-1.5">
                  {room.items.map(item => (
                    <div key={item.id} className="text-xs flex items-center justify-between py-1 border-b border-slate-100 last:border-0">
                      <span className="text-slate-700 font-medium">
                        [{item.category}] {item.description}
                      </span>
                      <span className="text-[10px] text-slate-500 font-semibold">{item.severity}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Landlord Confirmation Section */}
        <div className="p-6 bg-slate-50 border-t border-slate-200">
          {acknowledged ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center text-emerald-800">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-1.5" />
              <h3 className="text-sm font-bold">Move-In Baseline Formally Acknowledged</h3>
              <p className="text-xs text-emerald-700 mt-0.5">
                Mutual baseline established. Neither party can claim pre-existing blemishes as tenant move-out damage.
              </p>
              {report.acknowledgmentNotes && (
                <p className="text-xs text-emerald-900 mt-2 italic">
                  &ldquo;{report.acknowledgmentNotes}&rdquo;
                </p>
              )}
              {report.acknowledgedAt && (
                <p className="text-[10px] font-mono text-emerald-600 mt-1">
                  Sealed on {new Date(report.acknowledgedAt).toLocaleString('en-IN')}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Lock className="w-4 h-4 text-slate-500" />
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Landlord One-Click Acknowledgment
                </h3>
              </div>
              <p className="text-xs text-slate-600">
                By acknowledging this report, you confirm that these photos represent the apartment condition on day one.
              </p>
              <input
                type="text"
                value={ackNotes}
                onChange={(e) => setAckNotes(e.target.value)}
                placeholder="Optional landlord remarks (e.g. Noted pre-existing scuff near AC)"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
              <button
                onClick={handleAcknowledge}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-colors"
              >
                Acknowledge &amp; Seal Baseline
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
