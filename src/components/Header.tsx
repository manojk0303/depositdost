'use client';

import React, { useState } from 'react';
import { ShieldCheck, Zap, Sparkles, Building2, Code2 } from 'lucide-react';
import { CavemanCreditModal } from './CavemanCreditModal';

export type AppTab = 'agreement' | 'move-in' | 'move-out' | 'notices';

interface HeaderProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  savingsCount?: number;
}

export function Header({ activeTab, setActiveTab, savingsCount = 68 }: HeaderProps) {
  const [showCavemanModal, setShowCavemanModal] = useState(false);

  return (
    <>
      <header className="no-print sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          {/* Logo & Product Title */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-700 via-brand-600 to-emerald-500 flex items-center justify-center text-white shadow-md shadow-brand-500/20">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-xl tracking-tight text-slate-900">DepositDost</span>
                <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                  Gemini 4 Sprint
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">A move-in record that becomes evidence at move-out</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="hidden md:flex items-center space-x-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setActiveTab('agreement')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'agreement'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              0. Lease Scanner
            </button>
            <button
              onClick={() => setActiveTab('move-in')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'move-in'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              1. Move-In Baseline
            </button>
            <button
              onClick={() => setActiveTab('move-out')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'move-out'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              2. Check Deductions
            </button>
            <button
              onClick={() => setActiveTab('notices')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'notices'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              3. Notices &amp; Escalation
            </button>
          </nav>

          {/* Action buttons & Caveman badge */}
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowCavemanModal(true)}
              className="flex items-center space-x-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200/80 hover:bg-amber-100 transition-colors shadow-sm"
              title="Caveman Token & Credit Saver Active"
            >
              <Zap className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
              <span className="font-semibold">Caveman Saver:</span>
              <span className="font-mono text-emerald-700 bg-emerald-100/80 px-1 rounded">-{savingsCount}% Tokens</span>
            </button>

            <a
              href="https://github.com/manojk0303/depositdost"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
              title="View on GitHub"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
            </a>
          </div>
        </div>

        {/* Mobile Navigation bar */}
        <div className="md:hidden flex border-t border-slate-200 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('agreement')}
            className={`flex-1 py-2 text-center border-b-2 ${
              activeTab === 'agreement' ? 'border-brand-600 text-brand-700 bg-brand-50/50' : 'border-transparent text-slate-600'
            }`}
          >
            0. Lease
          </button>
          <button
            onClick={() => setActiveTab('move-in')}
            className={`flex-1 py-2 text-center border-b-2 ${
              activeTab === 'move-in' ? 'border-brand-600 text-brand-700 bg-brand-50/50' : 'border-transparent text-slate-600'
            }`}
          >
            1. Move-In
          </button>
          <button
            onClick={() => setActiveTab('move-out')}
            className={`flex-1 py-2 text-center border-b-2 ${
              activeTab === 'move-out' ? 'border-brand-600 text-brand-700 bg-brand-50/50' : 'border-transparent text-slate-600'
            }`}
          >
            2. Deductions
          </button>
          <button
            onClick={() => setActiveTab('notices')}
            className={`flex-1 py-2 text-center border-b-2 ${
              activeTab === 'notices' ? 'border-brand-600 text-brand-700 bg-brand-50/50' : 'border-transparent text-slate-600'
            }`}
          >
            3. Replies
          </button>
        </div>
      </header>

      {showCavemanModal && <CavemanCreditModal onClose={() => setShowCavemanModal(false)} />}
    </>
  );
}
