import { NextRequest, NextResponse } from 'next/server';
import {
  getGeminiClient,
  PRIMARY_MODEL,
  REASONING_MODEL,
  CAVEMAN_SYSTEM_INSTRUCTION,
  withGeminiRetry,
  logGenAiCall,
} from '@/lib/gemini';
import { MoveOutDisputeAssessment, MoveInReport } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const {
      report,
      assessment,
    }: { report: MoveInReport; assessment: MoveOutDisputeAssessment } = await req.json();

    if (!assessment || !report) {
      return NextResponse.json({ success: false, error: 'Missing assessment or report' }, { status: 400 });
    }

    const ai = getGeminiClient();

    const verdictSummary = assessment.verdicts
      .map(
        (v) =>
          `- ${v.deductionId}: ${v.status} | Claimed ₹${v.claimedAmount} | Fair ₹${v.fairAmount} | Disputed ₹${v.disputedAmount}\n  Rationale: ${v.legalRationale}`
      )
      .join('\n');

    const schema = {
      type: 'object',
      properties: {
        nchComplaint: {
          type: 'object',
          properties: {
            subject: { type: 'string' },
            body: { type: 'string' },
            portalUrl: { type: 'string' },
            filingInstructions: { type: 'string' },
          },
          required: ['subject', 'body', 'portalUrl', 'filingInstructions'],
        },
        rentAuthorityPetition: {
          type: 'object',
          properties: {
            subject: { type: 'string' },
            body: { type: 'string' },
            whereTofFile: { type: 'string' },
            courtFee: { type: 'string' },
          },
          required: ['subject', 'body', 'whereTofFile', 'courtFee'],
        },
        legalNoticeDraft: {
          type: 'object',
          properties: {
            subject: { type: 'string' },
            body: { type: 'string' },
            legalBasis: { type: 'string' },
          },
          required: ['subject', 'body', 'legalBasis'],
        },
        escalationTimeline: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              day: { type: 'string' },
              action: { type: 'string' },
              details: { type: 'string' },
            },
            required: ['day', 'action', 'details'],
          },
        },
        keyLegalPoints: {
          type: 'array',
          items: { type: 'string' },
        },
      },
      required: ['nchComplaint', 'rentAuthorityPetition', 'legalNoticeDraft', 'escalationTimeline', 'keyLegalPoints'],
    };

    const prompt = `
TENANT: ${report.tenantName}
LANDLORD: ${report.landlordName}
PROPERTY: ${report.propertyAddress}
DEPOSIT: ₹${report.depositAmount.toLocaleString('en-IN')}
MONTHLY RENT: ₹${report.monthlyRent.toLocaleString('en-IN')}
LEASE START: ${report.leaseStartDate}

DISPUTE SUMMARY:
Total claimed deductions: ₹${assessment.totalClaimedDeductions.toLocaleString('en-IN')}
Fair deductions: ₹${assessment.totalFairDeductions.toLocaleString('en-IN')}
Disputed / overcharged: ₹${assessment.totalDisputedSavings.toLocaleString('en-IN')}
Recommended refund: ₹${assessment.recommendedRefundAmount.toLocaleString('en-IN')}

VERDICT DETAILS:
${verdictSummary}

TASK: Generate pre-filled legal escalation documents for this Indian tenant in Bengaluru, Karnataka.

1. NCH Complaint (National Consumer Helpline 1800-11-4000 / consumerhelpline.gov.in): pre-filled complaint text with all case facts.
2. Rent Authority Petition: Under Karnataka Rent Control Act - petition to Rent Authority/Small Causes Court for deposit recovery.
3. Formal Legal Notice: 15-day demand notice from tenant to landlord citing Section 108 Transfer of Property Act and Model Tenancy Act provisions.
4. Escalation Timeline: Day-by-day action plan from today (Day 0) to filing.
5. Key Legal Points: Bullet list of strongest legal arguments tenant has.

Make all documents highly specific with real case facts. Use formal legal language for the petition and notice. Use simple language for NCH complaint.
`;

    const t0 = Date.now();
    let modelUsed = REASONING_MODEL;
    let response;
    try {
      response = await withGeminiRetry('generate-escalation-neon', () =>
        ai.models.generateContent({
          model: REASONING_MODEL,
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          config: {
            systemInstruction: CAVEMAN_SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema: schema,
          },
        })
      );
    } catch (neonErr) {
      console.warn('[generate-escalation] Falling back to primary model:', neonErr);
      modelUsed = PRIMARY_MODEL;
      response = await withGeminiRetry('generate-escalation-fallback', () =>
        ai.models.generateContent({
          model: PRIMARY_MODEL,
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          config: {
            systemInstruction: CAVEMAN_SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema: schema,
          },
        })
      );
    }

    let raw = response.text || '';
    raw = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
    const result = JSON.parse(raw);

    const usageMetadata = (response as any).usageMetadata || {};
    logGenAiCall({
      route: '/api/generate-escalation',
      model: modelUsed,
      latencyMs: Date.now() - t0,
      promptChars: prompt.length,
      usage: {
        promptTokenCount: usageMetadata.promptTokenCount,
        candidatesTokenCount: usageMetadata.candidatesTokenCount,
      },
    });

    return NextResponse.json({ success: true, escalation: result, modelUsed });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[generate-escalation] Error:', msg);
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
