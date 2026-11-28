'use client';

import React from 'react';
import { Sparkles, RotateCcw, Check, MapPin } from 'lucide-react';
import { BENGALURU_DEMO_REPORT, BENGALURU_DEMO_DEDUCTIONS } from '@/lib/storage';
import { MoveInReport, ClaimedDeduction } from '@/lib/types';

interface DemoPresetBarProps {
  onLoadDemo: (report: MoveInReport, deductions: ClaimedDeduction[]) => void;
  onReset: () => void;
  isDemoLoaded: boolean;
}

export function DemoPresetBar({ onLoadDemo, onReset, isDemoLoaded }: DemoPresetBarProps) {
  return (
    <div className="no-print bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-lg mb-8 border border-slate-800">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <span className="px-2 py-0.5 text-[11px] font-bold tracking-wide rounded bg-amber-400 text-slate-950 uppercase">
              Hackathon Evaluation Mode
            </span>
            <span className="flex items-center text-xs text-slate-300">
              <MapPin className="w-3.5 h-3.5 mr-1 text-rose-400" />
              Bengaluru Rental Dispute Scenario
            </span>
          </div>
          <p className="text-xs text-slate-300">
            Slide Deck Case Study: ₹1 Lakh Deposit · ₹55k Painting + ₹8k Touchups + ₹2k Lift = ₹69.5k Claimed Deductions.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {!isDemoLoaded ? (
            <button
              onClick={() => onLoadDemo(BENGALURU_DEMO_REPORT, BENGALURU_DEMO_DEDUCTIONS)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs flex items-center space-x-2 shadow-md transition-all active:scale-95"
            >
              <Sparkles className="w-4 h-4 fill-slate-950" />
              <span>Load Slide Deck Scenario</span>
            </button>
          ) : (
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-emerald-400 hidden sm:flex items-center">
                <Check className="w-4 h-4 mr-1" /> Demo Ready
              </span>
              <button
                onClick={() => onLoadDemo(BENGALURU_DEMO_REPORT, BENGALURU_DEMO_DEDUCTIONS)}
                className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-xs font-semibold text-emerald-200 flex items-center space-x-1 transition-colors"
                title="Reload sample Bengaluru data fresh (clears landlord seal, scan & verdicts)"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restart Fresh Demo</span>
              </button>
              <button
                onClick={onReset}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 flex items-center space-x-1 transition-colors"
                title="Clear everything to a blank form"
              >
                <span>Blank Form</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
