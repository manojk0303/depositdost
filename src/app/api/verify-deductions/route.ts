/**
 * DepositDost — 2-Stage Multimodal Move-Out Deduction Verification API
 *
 * STAGE 1 (Gemini Decision 1 — v1beta Decisions API, 0 output tokens billed):
 *   Evaluates Move-In + Move-Out photos and deduction text across ALL 3 Decisions API
 *   question types in one forward pass:
 *   - `choice` (with explicit `other` catch-all): route category + confidence
 *   - `noul` (yes/no): calibrated probability P(overcharged / unjustified)
 *   - `score` (0–3 ordered rubric): tenant legal dispute strength
 *
 * CONFIDENCE-BASED ESCALATION (Gemini 4 Builder Guide pattern):
 *   If any deduction has confidence < 0.75 or routes to `other`, Stage 2 automatically
 *   escalates to Gemini 4 Neon for deeper legal/multimodal reasoning; otherwise fast-paths
 *   on Gemini 4 Hydrogen with native responseSchema structured outputs.
 */

import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import {
  getGeminiClient,
  getGeminiBetaClient,
  PRIMARY_MODEL,
  REASONING_MODEL,
  DECISIONS_MODEL,
  CAVEMAN_SYSTEM_INSTRUCTION,
  withGeminiRetry,
  logGenAiCall,
} from '@/lib/gemini';
import { ClaimedDeduction, RoomInspection, DeductionVerdict, DecisionGateResult } from '@/lib/types';
import { RENTAL_GUIDELINES } from '@/lib/rentalLaws';

export const runtime = 'nodejs';
export const maxDuration = 60;

const ESCALATION_CONFIDENCE_THRESHOLD = 0.75;

interface VerifyDeductionsRequest {
  depositAmount: number;
  tenancyDurationMonths: number;
  claimedDeductions: ClaimedDeduction[];
  moveInRooms: RoomInspection[];
  rentalAgreementText?: string;
}

const VERIFY_DEDUCTIONS_SCHEMA = {
  type: 'object',
  properties: {
    executiveSummary: { type: 'string' },
    verdicts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          deductionId: { type: 'string' },
          status: {
            type: 'string',
            enum: [
              'EVIDENCE_BACKED_DISPUTE',
              'WEAR_AND_TEAR_DISPUTE',
              'INVALID_DEDUCTION',
              'VALID_LIABILITY',
              'NEEDS_CLARIFICATION',
            ],
          },
          statusLabel: { type: 'string' },
          claimedAmount: { type: 'number' },
          fairAmount: { type: 'number' },
          disputedAmount: { type: 'number' },
          evidenceBaselineRef: { type: 'string' },
          legalRationale: { type: 'string' },
          recommendedAction: { type: 'string' },
        },
        required: [
          'deductionId',
          'status',
          'statusLabel',
          'claimedAmount',
          'fairAmount',
          'disputedAmount',
          'legalRationale',
          'recommendedAction',
        ],
      },
    },
  },
  required: ['executiveSummary', 'verdicts'],
};

function decodeImage(photo?: string): { mimeType: string; data: string } | null {
  if (!photo) return null;
  if (photo.startsWith('data:image/')) {
    const match = photo.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
    if (match && match[1] !== 'image/svg+xml') {
      return { mimeType: match[1], data: match[2] };
    }
    return null;
  }
  if (photo.startsWith('/demo-images/')) {
    const safeName = path.basename(photo);
    const filePath = path.join(process.cwd(), 'public', 'demo-images', safeName);
    if (fs.existsSync(filePath)) {
      const ext = path.extname(safeName).toLowerCase();
      const mimeType = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png';
      const data = fs.readFileSync(filePath).toString('base64');
      return { mimeType, data };
    }
  }
  return null;
}

/**
 * STAGE 1: Multimodal Gemini Decision 1 gate — evaluates choice, noul, and ordered score
 * across all deductions in a single zero-output-token forward pass.
 */
async function runDecisionsGate(
  deductions: ClaimedDeduction[],
  moveInRooms: RoomInspection[],
  tenancyMonths: number
): Promise<Record<string, DecisionGateResult>> {
  const betaClient = getGeminiBetaClient();

  const context = deductions
    .map((d) => `[${d.id}] "${d.title}" (${d.category}): ₹${d.claimedAmount} — Reason: ${d.landlordReason}`)
    .join('\n');

  const inputBlocks: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; data: string; mime_type: string }
  > = [
    {
      type: 'text',
      text: `Indian rental deposit dispute in Bengaluru. Tenancy duration: ${tenancyMonths} months.\nClaimed deductions:\n${context}`,
    },
  ];

  // Attach Move-In and Move-Out images so Decision 1 performs multimodal routing
  for (const room of moveInRooms.slice(0, 2)) {
    const img = decodeImage(room.photos?.[0]);
    if (img) {
      inputBlocks.push({ type: 'text', text: `Move-In Baseline Photo (${room.roomType}):` });
      inputBlocks.push({ type: 'image', data: img.data, mime_type: img.mimeType });
    }
  }
  for (const ded of deductions.slice(0, 3)) {
    const img = decodeImage(ded.moveOutPhoto);
    if (img) {
      inputBlocks.push({ type: 'text', text: `Move-Out Photo for [${ded.id}] "${ded.title}":` });
      inputBlocks.push({ type: 'image', data: img.data, mime_type: img.mimeType });
    }
  }

  const questions: Record<string, any> = {};
  for (const d of deductions) {
    questions[`route_${d.id}`] = {
      type: 'choice',
      instructions: `Classify deduction "${d.title}" (${d.category}, ₹${d.claimedAmount}) under Indian rental norms after ${tenancyMonths} months in Bengaluru.`,
      criteria: {
        pre_existing_blemish: 'Issue already existed at Move-In baseline; tenant owes ₹0.',
        wear_and_tear: 'Normal aging/fading that landlord must bear; cannot deduct full repainting.',
        invalid_charge: 'Society maintenance, lift usage, or building overhead disallowable from deposit.',
        valid_damage: 'Genuine new tenant-caused damage or fair cleaning/repair liability.',
        other: 'Ambiguous, insufficient visual evidence, or requires deeper legal review.',
      },
    };
    questions[`overcharged_${d.id}`] = {
      type: 'noul',
      instructions: `Is the claimed deduction of ₹${d.claimedAmount} for "${d.title}" unjustified or severely overquoted compared to Bengaluru fair market norms?`,
      criteria: {
        true_description: 'Claim is unjustified, pre-existing, wear-and-tear, invalid, or clearly inflated above market rates.',
        false_description: 'Claim reflects genuine tenant liability at a fair Bengaluru market rate.',
      },
    };
    questions[`strength_${d.id}`] = {
      type: 'score',
      instructions: `Rate the tenant's legal dispute strength for "${d.title}" (₹${d.claimedAmount}) under Karnataka Rent Control & Model Tenancy Act.`,
      criteria: [
        'Landlord claim is clearly valid and fairly priced.',
        'Mixed or unclear; requires receipts or closer inspection.',
        'Strong wear-and-tear or overquote dispute reducing liability significantly.',
        'Open-and-shut tenant dispute (pre-existing blemish or categorically invalid charge; ₹0 fair liability).',
      ],
    };
  }

  try {
    const decision = await withGeminiRetry('decisions-gate', () =>
      betaClient.decisions.create({
        model: DECISIONS_MODEL,
        input: inputBlocks as any,
        questions,
      })
    );

    const result: Record<string, DecisionGateResult> = {};
    for (const d of deductions) {
      const routeAns = decision.answers?.[`route_${d.id}`];
      const noulAns = decision.answers?.[`overcharged_${d.id}`];
      const scoreAns = decision.answers?.[`strength_${d.id}`];

      if (routeAns && 'choice' in routeAns) {
        const escalated =
          routeAns.confidence < ESCALATION_CONFIDENCE_THRESHOLD || routeAns.choice === 'other';
        result[d.id] = {
          choice: routeAns.choice,
          confidence: routeAns.confidence,
          overchargeProbability: noulAns && 'noul' in noulAns ? noulAns.noul : undefined,
          disputeStrengthScore: scoreAns && 'score' in scoreAns ? scoreAns.score : undefined,
          escalatedToNeon: escalated,
        };
      }
    }
    return result;
  } catch (err) {
    console.warn('[decisions-gate] Skipping (non-fatal):', err);
    return {};
  }
}

export async function POST(req: NextRequest) {
  try {
    const body: VerifyDeductionsRequest = await req.json();
    const {
      depositAmount = 100000,
      tenancyDurationMonths = 24,
      claimedDeductions = [],
      moveInRooms = [],
      rentalAgreementText = '',
    } = body;

    if (!claimedDeductions.length) {
      return NextResponse.json({ error: 'No claimed deductions provided' }, { status: 400 });
    }

    // STAGE 1: Multimodal Decisions API gate (choice + noul + score, zero output tokens)
    const gateStart = Date.now();
    const decisionResults = await runDecisionsGate(
      claimedDeductions,
      moveInRooms,
      tenancyDurationMonths
    );
    const decisionsLatencyMs = Date.now() - gateStart;
    const hasGateResults = Object.keys(decisionResults).length > 0;

    // Confidence-based routing: escalate to Gemini 4 Neon if any item is low-confidence or ambiguous
    const escalatedToNeon = Object.values(decisionResults).some((g) => g.escalatedToNeon);
    const stage2Model = escalatedToNeon ? REASONING_MODEL : PRIMARY_MODEL;

    const ai = getGeminiClient();
    const contentParts: object[] = [];

    const baselineSummary = moveInRooms
      .map((r) => {
        const itemsList = r.items
          .map((i) => `[${i.category}] ${i.description} (${i.severity})`)
          .join('; ');
        return `- Room: ${r.roomType} (Captured: ${r.capturedAt}). Findings: ${itemsList || 'No pre-existing marks'}`;
      })
      .join('\n');

    const decisionHints = claimedDeductions
      .map((d) => {
        const gate = decisionResults[d.id];
        if (!gate) return '';
        const overPct =
          gate.overchargeProbability !== undefined
            ? `, P(overcharged)=${(gate.overchargeProbability * 100).toFixed(0)}%`
            : '';
        const scoreTxt =
          gate.disputeStrengthScore !== undefined
            ? `, disputeStrength=${gate.disputeStrengthScore.toFixed(2)}/3`
            : '';
        return `  [${d.id}] Decision 1: ${gate.choice} (conf=${(gate.confidence * 100).toFixed(0)}%${overPct}${scoreTxt})`;
      })
      .filter(Boolean)
      .join('\n');

    const promptText = `
Task: Dispute Assessment of Landlord Deductions for Move-Out in Bengaluru, India.
Compare the attached Move-In Baseline photos against the Move-Out photos (when provided) and baseline findings.

CONTEXT & TENANCY DATA:
- Security Deposit Held: ₹${depositAmount}
- Tenancy Duration: ${tenancyDurationMonths} months
- Move-In Baseline Records:
${baselineSummary || 'Standard move-in condition report recorded.'}

LEGAL & MARKET NORMS (Bengaluru / Model Tenancy Act):
- ${RENTAL_GUIDELINES.wearAndTearDefinition}
- Painting: ${RENTAL_GUIDELINES.paintingRules.legalPosition}
- Society Maintenance / Lift: ${RENTAL_GUIDELINES.maintenanceCharges.societyMaintenance}
- Deep Cleaning Norm: ${RENTAL_GUIDELINES.maintenanceCharges.deepCleaning}
${rentalAgreementText ? `- Agreement Clause: "${rentalAgreementText}"` : ''}

LANDLORD CLAIMED DEDUCTIONS:
${JSON.stringify(
  claimedDeductions.map(({ moveOutPhoto, ...rest }) => ({
    ...rest,
    hasMoveOutPhoto: Boolean(moveOutPhoto),
  })),
  null,
  2
)}

DECISIONS API PRE-SCREENING (multimodal gate hints; your visual & legal comparison is authoritative):
${decisionHints || '(No pre-screen results available)'}

INSTRUCTIONS:
Evaluate each claimed deduction:
1. Present at move-in (check move-in photos & findings)? -> 'EVIDENCE_BACKED_DISPUTE' (Fair amount: ₹0).
2. Natural wear-and-tear after ${tenancyDurationMonths} months (e.g. normal wall fading)? -> 'WEAR_AND_TEAR_DISPUTE' (Fair amount: ₹0 or minimal touchup).
3. Invalid charge like lift/society maintenance? -> 'INVALID_DEDUCTION' (Fair amount: ₹0).
4. Genuine new tenant damage or fair cleaning/repair? -> 'VALID_LIABILITY' with realistic Bengaluru market cost in INR.
Provide a concise 2-sentence executiveSummary and one verdict per claimedDeduction.
`.trim();

    contentParts.push({ text: promptText });

    let imageCount = 0;
    for (const room of moveInRooms) {
      const img = decodeImage(room.photos?.[0]);
      if (img) {
        contentParts.push({ text: `Move-In Baseline Photo (${room.roomType}):` });
        contentParts.push({ inlineData: { mimeType: img.mimeType, data: img.data } });
        imageCount++;
      }
    }

    for (const ded of claimedDeductions.slice(0, 4)) {
      const img = decodeImage(ded.moveOutPhoto);
      if (img) {
        contentParts.push({ text: `Move-Out Photo for Claim "${ded.title}":` });
        contentParts.push({ inlineData: { mimeType: img.mimeType, data: img.data } });
        imageCount++;
      }
    }

    // STAGE 2: Confidence-routed Gemini 4 Hydrogen (fast-path) or Gemini 4 Neon (escalated)
    const stage2Start = Date.now();
    let finalStage2Model = stage2Model;
    let response;
    try {
      response = await withGeminiRetry('verify-deductions', () =>
        ai.models.generateContent({
          model: finalStage2Model,
          contents: [{ role: 'user', parts: contentParts }],
          config: {
            systemInstruction: CAVEMAN_SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema: VERIFY_DEDUCTIONS_SCHEMA,
          },
        })
      );
    } catch (err) {
      if (finalStage2Model !== PRIMARY_MODEL) {
        console.warn('[verify-deductions] Escalated model failed, falling back to primary:', err);
        finalStage2Model = PRIMARY_MODEL;
        response = await withGeminiRetry('verify-deductions-fallback', () =>
          ai.models.generateContent({
            model: PRIMARY_MODEL,
            contents: [{ role: 'user', parts: contentParts }],
            config: {
              systemInstruction: CAVEMAN_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: VERIFY_DEDUCTIONS_SCHEMA,
            },
          })
        );
      } else {
        throw err;
      }
    }

    const rawText = (response.text || '')
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();
    const parsedResult: { executiveSummary?: string; verdicts?: DeductionVerdict[] } =
      JSON.parse(rawText);

    const verdicts: DeductionVerdict[] = parsedResult.verdicts || [];
    let totalClaimed = 0;
    let totalFair = 0;

    for (const v of verdicts) {
      totalClaimed += Number(v.claimedAmount) || 0;
      totalFair += Number(v.fairAmount) || 0;
      v.disputedAmount = Math.max(0, (Number(v.claimedAmount) || 0) - (Number(v.fairAmount) || 0));
    }

    const usageMetadata = (response as any).usageMetadata || {};
    logGenAiCall({
      route: '/api/verify-deductions',
      model: finalStage2Model,
      latencyMs: Date.now() - stage2Start,
      imageCount,
      promptChars: promptText.length,
      usage: {
        promptTokenCount: usageMetadata.promptTokenCount,
        candidatesTokenCount: usageMetadata.candidatesTokenCount,
      },
      extra: {
        decisionsLatencyMs,
        escalatedToNeon,
        deductionCount: claimedDeductions.length,
      },
    });

    const modelsUsed = hasGateResults
      ? [DECISIONS_MODEL, finalStage2Model]
      : [finalStage2Model];

    return NextResponse.json({
      success: true,
      decisionsGate: decisionResults,
      assessment: {
        id: `assessment-${Date.now()}`,
        createdAt: new Date().toISOString(),
        depositAmount,
        totalClaimedDeductions: totalClaimed,
        totalFairDeductions: totalFair,
        totalDisputedSavings: Math.max(0, totalClaimed - totalFair),
        recommendedRefundAmount: Math.max(0, depositAmount - totalFair),
        verdicts,
        executiveSummary: parsedResult.executiveSummary || 'Dispute assessment completed.',
        decisionsGate: hasGateResults ? decisionResults : undefined,
        decisionsLatencyMs: hasGateResults ? decisionsLatencyMs : undefined,
        stage2Model: finalStage2Model,
        escalatedToNeon,
        modelsUsed,
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('[verify-deductions] Error:', msg);
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
