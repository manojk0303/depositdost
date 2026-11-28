import { NextResponse } from 'next/server';
import { PRIMARY_MODEL, REASONING_MODEL, DECISIONS_MODEL } from '@/lib/gemini';

export const runtime = 'nodejs';

export async function GET() {
  return NextResponse.json({
    status: 'healthy',
    service: 'DepositDost',
    version: '0.3.0',
    models: {
      primary: PRIMARY_MODEL,
      reasoning: REASONING_MODEL,
      decisions: DECISIONS_MODEL,
    },
    architecture: 'Multimodal Decisions API gate (noul+choice+score) → confidence-routed Gemini 4 Hydrogen / Neon → Human-approved notices',
    timestamp: new Date().toISOString(),
    deploymentTarget: 'Google Cloud Run',
  });
}
