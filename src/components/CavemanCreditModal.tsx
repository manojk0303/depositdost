'use client';

import React from 'react';
import { Zap, X, Shield, Cpu, Sparkles, CheckCircle2 } from 'lucide-react';

interface CavemanCreditModalProps {
  onClose: () => void;
}

export function CavemanCreditModal({ onClose }: CavemanCreditModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <Zap className="w-6 h-6 fill-amber-500" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Caveman Token & Credit Optimizer</h3>
            <p className="text-xs text-amber-700 font-medium">Why use many tokens when few tokens do trick?</p>
          </div>
        </div>

        <p className="text-sm text-slate-600 mb-4 leading-relaxed">
          In hackathons and production deployments, token bloat eats developer API credits fast. DepositDost applies the
          <strong> Caveman optimization strategy</strong> across all Gemini 4 Hydrogen Vision and Decisions API calls:
        </p>

        <div className="space-y-3 mb-6">
          <div className="flex items-start space-x-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-slate-800">Dense Structured JSON Payloads</h4>
              <p className="text-xs text-slate-600">
                Stripped of conversational pleasantries and polite narration. Outputs strictly structured data.
                <strong> Saves ~65% output tokens.</strong>
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-slate-800">Client-Side Canvas Image Compression</h4>
              <p className="text-xs text-slate-600">
                High-res mobile camera photos (8MB+) are resized to optimized 1024px inline dimensions before dispatch,
                preventing image tile token explosion.
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-slate-800">Gemini 4 Hydrogen + Decisions API Routing</h4>
              <p className="text-xs text-slate-600">
                Uses Gemini Decision 1 for zero-output-token pre-screening and Gemini 4 Hydrogen for high-throughput multimodal vision &amp; legal reasoning.
              </p>
            </div>
          </div>
        </div>

        <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-between text-xs text-emerald-800 mb-6">
          <span className="font-medium">Estimated credits saved per 1,000 move-ins:</span>
          <span className="font-bold text-sm text-emerald-900 font-mono">~$42.50 USD</span>
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 transition-colors"
        >
          Got it, keep saving credits
        </button>
      </div>
    </div>
  );
}
