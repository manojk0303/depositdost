'use client';

import React, { useState, useEffect } from 'react';
import { Header } from '@/components/Header';
import { DemoPresetBar } from '@/components/DemoPresetBar';
import { MoveInCapture } from '@/components/MoveInCapture';
import { MoveOutChecker } from '@/components/MoveOutChecker';
import { DisputeNotice } from '@/components/DisputeNotice';
import { 
  MoveInReport, 
  ClaimedDeduction, 
  MoveOutDisputeAssessment 
} from '@/lib/types';
import { 
  BENGALURU_DEMO_REPORT, 
  BENGALURU_DEMO_DEDUCTIONS, 
  getStoredMoveInReport, 
  saveMoveInReport,
  getStoredAssessment,
  saveAssessment
} from '@/lib/storage';

export default function Home() {
  const [activeTab, setActiveTab] = useState<'move-in' | 'move-out' | 'notices'>('move-in');
  const [report, setReport] = useState<MoveInReport>(BENGALURU_DEMO_REPORT);
  const [deductions, setDeductions] = useState<ClaimedDeduction[]>(BENGALURU_DEMO_DEDUCTIONS);
  const [assessment, setAssessment] = useState<MoveOutDisputeAssessment | null>(null);
  const [isDemoLoaded, setIsDemoLoaded] = useState(true);

  // Restore saved state from localStorage if available
  useEffect(() => {
    const savedRep = getStoredMoveInReport();
    if (savedRep) {
      setReport(savedRep);
    }
    const savedAssess = getStoredAssessment();
    if (savedAssess) {
      setAssessment(savedAssess);
    }
  }, []);

  const handleUpdateReport = (updated: MoveInReport) => {
    setReport(updated);
    saveMoveInReport(updated);
  };

  const handleUpdateDeductions = (updated: ClaimedDeduction[]) => {
    setDeductions(updated);
  };

  const handleAssessmentCompleted = (newAssessment: MoveOutDisputeAssessment) => {
    setAssessment(newAssessment);
    saveAssessment(newAssessment);
  };

  const handleLoadDemo = (demoReport: MoveInReport, demoDeductions: ClaimedDeduction[]) => {
    setReport(demoReport);
    setDeductions(demoDeductions);
    saveMoveInReport(demoReport);
    setIsDemoLoaded(true);
  };

  const handleReset = () => {
    const blankReport: MoveInReport = {
      id: `dd-prop-${Date.now()}`,
      propertyAddress: 'New Rental Property, Bengaluru',
      tenantName: 'Tenant Name',
      landlordName: 'Landlord Name',
      depositAmount: 100000,
      monthlyRent: 30000,
      leaseStartDate: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
      rooms: [],
      landlordAcknowledged: false,
    };
    setReport(blankReport);
    setDeductions([]);
    setAssessment(null);
    setIsDemoLoaded(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        savingsCount={report.tokenUsage?.savedByCavemanPercent || 68} 
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
        <DemoPresetBar
          onLoadDemo={handleLoadDemo}
          onReset={handleReset}
          isDemoLoaded={isDemoLoaded}
        />

        {activeTab === 'move-in' && (
          <MoveInCapture
            report={report}
            onUpdateReport={handleUpdateReport}
            onProceedToMoveOut={() => setActiveTab('move-out')}
          />
        )}

        {activeTab === 'move-out' && (
          <MoveOutChecker
            report={report}
            deductions={deductions}
            assessment={assessment}
            onUpdateDeductions={handleUpdateDeductions}
            onAssessmentCompleted={handleAssessmentCompleted}
            onProceedToNotices={() => setActiveTab('notices')}
          />
        )}

        {activeTab === 'notices' && assessment && (
          <DisputeNotice
            report={report}
            assessment={assessment}
            onBackToChecker={() => setActiveTab('move-out')}
          />
        )}

        {activeTab === 'notices' && !assessment && (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
            <h3 className="text-base font-bold text-slate-800">No Dispute Assessment Found</h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              Please evaluate landlord claimed deductions under the &apos;Check Deductions&apos; tab first.
            </p>
            <button
              onClick={() => setActiveTab('move-out')}
              className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold"
            >
              Go to Move-Out Checker
            </button>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>DepositDost · Built for Google Gemini 4 Idea Sprints (Open Innovation)</span>
          <span className="text-slate-400">Deployed on Google Cloud Run · Powered by @google/genai</span>
        </div>
      </footer>
    </div>
  );
}
