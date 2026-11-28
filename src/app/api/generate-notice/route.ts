/**
 * DepositDost — Multilingual Dispute Notice Generator API
 *
 * Uses Gemini 4 Hydrogen with native responseSchema structured outputs to generate
 * polite, legally grounded dispute notices in English, Hindi (हिंदी), Kannada (ಕನ್ನಡ), and Tamil (தமிழ்).
 * Follows Gemini 4 Builder Guide: no custom temperature overrides, retry on 503/429.
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  getGeminiClient,
  PRIMARY_MODEL,
  CAVEMAN_SYSTEM_INSTRUCTION,
  withGeminiRetry,
  logGenAiCall,
} from '@/lib/gemini';
import { MoveOutDisputeAssessment, ShareableNotice } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

interface GenerateNoticeRequest {
  assessment: MoveOutDisputeAssessment;
  tenantName: string;
  landlordName: string;
  propertyAddress: string;
  moveInDate?: string;
  moveOutDate?: string;
}

const NOTICES_SCHEMA = {
  type: 'object',
  properties: {
    notices: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          language: { type: 'string', enum: ['en', 'hi', 'kn', 'ta'] },
          languageName: { type: 'string' },
          channel: { type: 'string', enum: ['whatsapp', 'email', 'formal_notice'] },
          subject: { type: 'string' },
          body: { type: 'string' },
        },
        required: ['language', 'languageName', 'channel', 'subject', 'body'],
      },
    },
  },
  required: ['notices'],
};

export async function POST(req: NextRequest) {
  try {
    const body: GenerateNoticeRequest = await req.json();
    const {
      assessment,
      tenantName = 'Tenant',
      landlordName = 'Landlord',
      propertyAddress = 'Rental Flat, Bengaluru',
      moveInDate = 'Move-in Date',
      moveOutDate = 'Move-out Date',
    } = body;

    if (!assessment) {
      return NextResponse.json({ error: 'Assessment data is required' }, { status: 400 });
    }

    const ai = getGeminiClient();

    const promptText = `
Task: Draft polite, assertive, legally grounded dispute replies from a tenant to their landlord regarding security deposit deductions.

DATA:
- Tenant: ${tenantName}
- Landlord: ${landlordName}
- Property: ${propertyAddress}
- Tenancy: ${moveInDate} to ${moveOutDate}
- Deposit Held: ₹${assessment.depositAmount.toLocaleString('en-IN')}
- Landlord Claimed Deductions: ₹${assessment.totalClaimedDeductions.toLocaleString('en-IN')}
- Evidence-Backed Fair Deduction: ₹${assessment.totalFairDeductions.toLocaleString('en-IN')}
- Legitimate Refund Expected: ₹${assessment.recommendedRefundAmount.toLocaleString('en-IN')}
- Disputed Unjustified Amount: ₹${assessment.totalDisputedSavings.toLocaleString('en-IN')}

Itemized Verdicts:
${assessment.verdicts
  .map(
    (v) =>
      `- Claim: ₹${v.claimedAmount} | Verdict: ${v.statusLabel} | Fair: ₹${v.fairAmount} | Rationale: ${v.legalRationale}`
  )
  .join('\n')}

INSTRUCTIONS:
Generate 4 distinct versions:
1. "en" (English): Polished WhatsApp/Email message. Respectful tone, quotes move-in baseline record timestamps, mentions Karnataka Rent norms / Model Tenancy Act principles, requests release of legitimate balance ₹${assessment.recommendedRefundAmount.toLocaleString('en-IN')} within 7 working days.
2. "hi" (Hindi - हिंदी): Natural, courteous, assertive Hindi translation suitable for WhatsApp in India.
3. "kn" (Kannada - ಕನ್ನಡ): Natural, respectful, clear Kannada translation for Bengaluru landlords.
4. "ta" (Tamil - தமிழ்): Natural, respectful, clear Tamil translation suitable for Chennai/Bengaluru landlords on WhatsApp.
`.trim();

    const t0 = Date.now();
    const response = await withGeminiRetry('generate-notice', () =>
      ai.models.generateContent({
        model: PRIMARY_MODEL,
        contents: [{ role: 'user', parts: [{ text: promptText }] }],
        config: {
          systemInstruction: CAVEMAN_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: NOTICES_SCHEMA,
        },
      })
    );

    const rawText = (response.text || '')
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();

    const parsed = JSON.parse(rawText);
    const notices: ShareableNotice[] = parsed.notices || [];

    const usageMetadata = (response as any).usageMetadata || {};
    logGenAiCall({
      route: '/api/generate-notice',
      model: PRIMARY_MODEL,
      latencyMs: Date.now() - t0,
      promptChars: promptText.length,
      usage: {
        promptTokenCount: usageMetadata.promptTokenCount,
        candidatesTokenCount: usageMetadata.candidatesTokenCount,
      },
    });

    return NextResponse.json({
      success: true,
      notices,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('[generate-notice] Error:', msg);
    return NextResponse.json(
      { success: false, error: msg || 'Failed to generate notices' },
      { status: 500 }
    );
  }
}
