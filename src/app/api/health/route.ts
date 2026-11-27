import { NextResponse } from 'next/server';
import { PRIMARY_MODEL } from '@/lib/gemini';

export const runtime = 'nodejs';

export async function GET() {
  return NextResponse.json({
    status: 'healthy',
    service: 'DepositDost',
    version: '0.1.0',
    geminiModel: PRIMARY_MODEL,
    timestamp: new Date().toISOString(),
    deploymentTarget: 'Google Cloud Run'
  });
}
