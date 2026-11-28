import { NextRequest, NextResponse } from 'next/server';
import {
  getGeminiClient,
  PRIMARY_MODEL,
  CAVEMAN_SYSTEM_INSTRUCTION,
  withGeminiRetry,
  logGenAiCall,
} from '@/lib/gemini';

export const runtime = 'nodejs';
export const maxDuration = 60;

function toInlineImagePart(dataUri: string) {
  const match = dataUri.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  const mimeType = match[1];
  if (mimeType === 'image/svg+xml') return null;
  return {
    inlineData: {
      mimeType,
      data: match[2],
    },
  };
}

export async function POST(req: NextRequest) {
  try {
    const { imageData, documentText } = await req.json();

    if (!imageData && !documentText) {
      return NextResponse.json({ success: false, error: 'No image or text provided' }, { status: 400 });
    }

    const ai = getGeminiClient();

    const schema = {
      type: 'object',
      properties: {
        overallRiskLevel: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'VERY_HIGH'] },
        summary: { type: 'string' },
        clauses: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              clauseTitle: { type: 'string' },
              clauseText: { type: 'string' },
              riskLevel: { type: 'string', enum: ['OK', 'CAUTION', 'RISKY', 'ILLEGAL'] },
              riskLabel: { type: 'string' },
              explanation: { type: 'string' },
              tenantRights: { type: 'string' },
              recommendedAction: { type: 'string' },
            },
            required: ['id', 'clauseTitle', 'clauseText', 'riskLevel', 'riskLabel', 'explanation', 'tenantRights', 'recommendedAction'],
          },
        },
        missingProtections: {
          type: 'array',
          items: { type: 'string' },
        },
        keyDates: {
          type: 'object',
          properties: {
            depositRefundDays: { type: 'number' },
            noticePeriodDays: { type: 'number' },
            lockInMonths: { type: 'number' },
          },
        },
      },
      required: ['overallRiskLevel', 'summary', 'clauses', 'missingProtections'],
    };

    const contents: object[] = [];

    if (imageData) {
      const imagePart = toInlineImagePart(imageData);
      if (imagePart) {
        contents.push(imagePart);
      }
    }

    contents.push({
      text: `${documentText ? `DOCUMENT TEXT:\n${documentText}\n\n` : ''}
TASK: Analyze this Indian rental/lease agreement for tenant-unfriendly clauses. Focus on Bengaluru/Karnataka jurisdiction.

Scan for:
1. Painting/repair liability clauses (unfair if tenant pays 100% after 1+ years)
2. Excessive deposit (>3 months rent is unusual in Karnataka)
3. Lock-in period (penalizes tenant for leaving early)
4. Notice period (30 days standard; >60 days tenant-unfriendly)
5. Automatic renewal / rent escalation clauses without notice
6. Blanket damage clauses (landlord can deduct "any damage" without proof)
7. Arbitrary eviction rights without due process
8. Missing protections: no mention of deposit refund timeline, no wear-and-tear exception

For each risky clause: explain WHY it's risky, what the tenant's legal rights are under Karnataka Rent Control / Model Tenancy Act, and recommend what the tenant should do (negotiate, add note, refuse to sign, seek legal help).

Output JSON matching schema exactly. clauseText should be the ACTUAL text from the agreement or a close paraphrase.`,
    });

    const t0 = Date.now();
    const response = await withGeminiRetry('scan-agreement', () =>
      ai.models.generateContent({
        model: PRIMARY_MODEL,
        contents: [{ role: 'user', parts: contents }],
        config: {
          systemInstruction: CAVEMAN_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: schema,
        },
      })
    );

    let raw = response.text || '';
    raw = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
    const result = JSON.parse(raw);

    const usageMetadata = (response as any).usageMetadata || {};
    logGenAiCall({
      route: '/api/scan-agreement',
      model: PRIMARY_MODEL,
      latencyMs: Date.now() - t0,
      imageCount: imageData ? 1 : 0,
      promptChars: (documentText || '').length,
      usage: {
        promptTokenCount: usageMetadata.promptTokenCount,
        candidatesTokenCount: usageMetadata.candidatesTokenCount,
      },
    });

    return NextResponse.json({ success: true, analysis: result });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[scan-agreement] Error:', msg);
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
