import { NextRequest, NextResponse } from 'next/server';
import { getGeminiClient, PRIMARY_MODEL, CAVEMAN_SYSTEM_INSTRUCTION } from '@/lib/gemini';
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

export async function POST(req: NextRequest) {
  try {
    const body: GenerateNoticeRequest = await req.json();
    const { 
      assessment, 
      tenantName = 'Tenant', 
      landlordName = 'Landlord', 
      propertyAddress = 'Rental Flat, Bengaluru',
      moveInDate = 'Move-in Date',
      moveOutDate = 'Move-out Date'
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
${assessment.verdicts.map(v => `- Claim: ₹${v.claimedAmount} | Verdict: ${v.statusLabel} | Fair: ₹${v.fairAmount} | Rationale: ${v.legalRationale}`).join('\n')}

INSTRUCTIONS:
Generate 3 distinct versions:
1. "en" (English): Polished WhatsApp/Email message. Respectful tone, quotes move-in baseline record timestamps, mentions Karnataka Rent norms / Model Tenancy Act principles, requests release of legitimate balance ₹${assessment.recommendedRefundAmount.toLocaleString('en-IN')} within 7 working days.
2. "hi" (Hindi - हिंदी): Natural, courteous, assertive Hindi translation suitable for WhatsApp in India.
3. "kn" (Kannada - ಕನ್ನಡ): Natural, respectful, clear Kannada translation for Bengaluru landlords.

Return strictly valid JSON:
{
  "notices": [
    {
      "language": "en",
      "languageName": "English",
      "channel": "whatsapp",
      "subject": "Regarding Security Deposit Settlement - ${propertyAddress}",
      "body": "Full message text..."
    },
    {
      "language": "hi",
      "languageName": "Hindi (हिंदी)",
      "channel": "whatsapp",
      "subject": "सिक्योरिटी डिपॉजिट सेटलमेंट के संदर्भ में",
      "body": "नमस्ते [Landlord] जी, आशा है आप सकुशल हैं..."
    },
    {
      "language": "kn",
      "languageName": "Kannada (ಕನ್ನಡ)",
      "channel": "whatsapp",
      "subject": "ಸೆಕ್ಯೂರಿಟಿ ಡೆಪಾಸಿಟ್ ಇತ್ಯರ್ಥದ ಬಗ್ಗೆ",
      "body": "ನಮಸ್ಕಾರ [Landlord] ಅವರೇ..."
    }
  ]
}
`.trim();

    const response = await ai.models.generateContent({
      model: PRIMARY_MODEL,
      contents: promptText,
      config: {
        systemInstruction: CAVEMAN_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    let rawText = response.text || '{}';
    rawText = rawText.replace(/```json/g, '').replace(/```/g, '').trim();

    let parsed = JSON.parse(rawText);
    const notices: ShareableNotice[] = parsed.notices || [];

    return NextResponse.json({
      success: true,
      notices
    });

  } catch (error: any) {
    console.error('API generate-notice error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to generate notices' },
      { status: 500 }
    );
  }
}
