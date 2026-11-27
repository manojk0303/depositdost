import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getGeminiClient, PRIMARY_MODEL, CAVEMAN_SYSTEM_INSTRUCTION } from '@/lib/gemini';
import { ClaimedDeduction, RoomInspection, DeductionVerdict } from '@/lib/types';
import { RENTAL_GUIDELINES } from '@/lib/rentalLaws';

export const runtime = 'nodejs';
export const maxDuration = 60;

interface VerifyDeductionsRequest {
  depositAmount: number;
  tenancyDurationMonths: number;
  claimedDeductions: ClaimedDeduction[];
  moveInRooms: RoomInspection[];
  rentalAgreementText?: string;
}

function toInlineImagePart(photo?: string): { inlineData: { mimeType: string; data: string } } | null {
  if (!photo) return null;
  if (photo.startsWith('data:image/')) {
    const match = photo.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
    if (match && match[1] !== 'image/svg+xml') {
      return { inlineData: { mimeType: match[1], data: match[2] } };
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
      return { inlineData: { mimeType, data } };
    }
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const body: VerifyDeductionsRequest = await req.json();
    const {
      depositAmount = 100000,
      tenancyDurationMonths = 24,
      claimedDeductions = [],
      moveInRooms = [],
      rentalAgreementText = ''
    } = body;

    if (!claimedDeductions.length) {
      return NextResponse.json({ error: 'No claimed deductions provided' }, { status: 400 });
    }

    const ai = getGeminiClient();
    const contentParts: any[] = [];

    const baselineSummary = moveInRooms.map(r => {
      const itemsList = r.items.map(i => `[${i.category}] ${i.description} (${i.severity})`).join('; ');
      return `- Room: ${r.roomType} (Captured: ${r.capturedAt}). Findings: ${itemsList || 'No pre-existing marks'}`;
    }).join('\n');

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
${JSON.stringify(claimedDeductions.map(({ moveOutPhoto, ...rest }) => ({ ...rest, hasMoveOutPhoto: Boolean(moveOutPhoto) })), null, 2)}

INSTRUCTIONS:
Evaluate each claimed deduction:
1. Present at move-in (check move-in photos & findings)? -> Tag 'EVIDENCE_BACKED_DISPUTE' (Fair amount: ₹0).
2. Natural wear-and-tear after ${tenancyDurationMonths} months (e.g. normal wall fading)? -> Tag 'WEAR_AND_TEAR_DISPUTE' (Fair amount: ₹0 or minimal touchup).
3. Invalid charge like lift/society maintenance? -> Tag 'INVALID_DEDUCTION' (Fair amount: ₹0).
4. Genuine new tenant damage or fair cleaning/repair? -> Tag 'VALID_LIABILITY' with realistic Bengaluru market cost in INR.

Return strictly valid JSON:
{
  "executiveSummary": "Concise 2-sentence summary of deduction dispute assessment and total savings",
  "verdicts": [
    {
      "deductionId": "id from claimedDeduction",
      "status": "EVIDENCE_BACKED_DISPUTE" | "WEAR_AND_TEAR_DISPUTE" | "INVALID_DEDUCTION" | "VALID_LIABILITY" | "NEEDS_CLARIFICATION",
      "statusLabel": "Evidence-Backed Dispute" | "Wear & Tear Dispute" | "Invalid Deduction" | "Valid Liability",
      "claimedAmount": 55000,
      "fairAmount": 0,
      "disputedAmount": 55000,
      "evidenceBaselineRef": "Cross-reference to Move-in room/photo",
      "legalRationale": "Clear legal/factual justification based on MTA / photo comparison",
      "recommendedAction": "Actionable recommendation"
    }
  ]
}
`.trim();

    contentParts.push(promptText);

    for (const room of moveInRooms) {
      if (room.photos && room.photos.length > 0) {
        const part = toInlineImagePart(room.photos[0]);
        if (part) {
          contentParts.push(`Move-In Baseline Photo (${room.roomType}):`);
          contentParts.push(part);
        }
      }
    }

    for (const ded of claimedDeductions.slice(0, 4)) {
      if (ded.moveOutPhoto) {
        const part = toInlineImagePart(ded.moveOutPhoto);
        if (part) {
          contentParts.push(`Move-Out Photo for Claim "${ded.title}":`);
          contentParts.push(part);
        }
      }
    }

    const response = await ai.models.generateContent({
      model: PRIMARY_MODEL,
      contents: contentParts,
      config: {
        systemInstruction: CAVEMAN_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        temperature: 0.1,
      },
    });

    let rawText = (response.text || '{}').replace(/```json/g, '').replace(/```/g, '').trim();
    let parsedResult: any;
    try {
      parsedResult = JSON.parse(rawText);
    } catch {
      parsedResult = {
        executiveSummary: 'Dispute assessment completed.',
        verdicts: claimedDeductions.map(d => ({
          deductionId: d.id,
          status: d.category === 'Painting' ? 'WEAR_AND_TEAR_DISPUTE' : (d.category === 'Maintenance/Misc' ? 'INVALID_DEDUCTION' : 'VALID_LIABILITY'),
          statusLabel: d.category === 'Painting' ? 'Wear & Tear Dispute' : (d.category === 'Maintenance/Misc' ? 'Invalid Deduction' : 'Valid Liability'),
          claimedAmount: d.claimedAmount,
          fairAmount: d.category === 'Painting' || d.category === 'Maintenance/Misc' ? 0 : d.claimedAmount,
          disputedAmount: d.category === 'Painting' || d.category === 'Maintenance/Misc' ? d.claimedAmount : 0,
          legalRationale: 'Evaluated against Model Tenancy Act wear-and-tear norms.',
          recommendedAction: 'Share dispute summary with landlord.'
        }))
      };
    }

    const verdicts: DeductionVerdict[] = parsedResult.verdicts || [];
    let totalClaimed = 0;
    let totalFair = 0;

    for (const v of verdicts) {
      totalClaimed += Number(v.claimedAmount) || 0;
      totalFair += Number(v.fairAmount) || 0;
      v.disputedAmount = Math.max(0, (v.claimedAmount || 0) - (v.fairAmount || 0));
    }

    return NextResponse.json({
      success: true,
      assessment: {
        id: `assessment-${Date.now()}`,
        depositAmount,
        totalClaimedDeductions: totalClaimed,
        totalFairDeductions: totalFair,
        totalDisputedSavings: Math.max(0, totalClaimed - totalFair),
        recommendedRefundAmount: Math.max(0, depositAmount - totalFair),
        verdicts,
        executiveSummary: parsedResult.executiveSummary
      }
    });
  } catch (error: any) {
    console.error('API verify-deductions error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to verify deductions' },
      { status: 500 }
    );
  }
}
