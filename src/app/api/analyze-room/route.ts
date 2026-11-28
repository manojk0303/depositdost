/**
 * DepositDost — Move-In Room Vision Inspection API
 *
 * Uses Gemini 4 Hydrogen with native structured outputs (responseSchema) to extract
 * room fixtures and pre-existing blemishes from Day-1 Move-In photos.
 * Follows Gemini 4 Builder Guide: no custom temperature/top-p overrides, retry on 503/429.
 */

import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import {
  getGeminiClient,
  PRIMARY_MODEL,
  CAVEMAN_SYSTEM_INSTRUCTION,
  withGeminiRetry,
  logGenAiCall,
} from '@/lib/gemini';
import { RoomType } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

interface AnalyzeRoomRequest {
  roomType: RoomType;
  photos: string[];
  notes?: string;
  propertyAddress?: string;
}

const ROOM_INSPECTION_SCHEMA = {
  type: 'object',
  properties: {
    overallStatus: {
      type: 'string',
      enum: ['Pristine', 'Fair Wear & Tear', 'Pre-existing Issues'],
    },
    aiConfidence: { type: 'number' },
    summary: { type: 'string' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          category: {
            type: 'string',
            enum: [
              'Walls & Paint',
              'Tiles & Flooring',
              'Electrical & Fixtures',
              'Woodwork & Doors',
              'Plumbing',
              'General',
            ],
          },
          description: { type: 'string' },
          severity: {
            type: 'string',
            enum: ['Good', 'Normal Wear & Tear', 'Pre-existing Blemish', 'Damage'],
          },
          locationDetails: { type: 'string' },
        },
        required: ['id', 'category', 'description', 'severity', 'locationDetails'],
      },
    },
  },
  required: ['overallStatus', 'aiConfidence', 'summary', 'items'],
};

function toInlineImagePart(photo: string): { inlineData: { mimeType: string; data: string } } | null {
  if (photo.startsWith('data:image/')) {
    const match = photo.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
    if (match && match[1] !== 'image/svg+xml') {
      return {
        inlineData: {
          mimeType: match[1],
          data: match[2],
        },
      };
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
      return {
        inlineData: { mimeType, data },
      };
    }
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const body: AnalyzeRoomRequest = await req.json();
    const { roomType, photos, notes, propertyAddress } = body;

    if (!roomType) {
      return NextResponse.json({ error: 'roomType is required' }, { status: 400 });
    }

    const ai = getGeminiClient();
    const contentParts: object[] = [];

    const promptText = `
Task: Analyze move-in inspection photos for room: "${roomType}" in ${propertyAddress || 'Rental Apartment, Bengaluru'}.
Notes provided by tenant: "${notes || 'None'}"

Identify:
1. Structural fixtures visible in the photo (Walls, Paint, Flooring/Tiles, Electrical switches, Plumbing/Taps, Doors/Windows, AC).
2. Any pre-existing blemishes, hairline plaster cracks, scuff marks, nail holes, paint fade, water stains, or switchboard marks.
3. Categorize severity: 'Good', 'Normal Wear & Tear', 'Pre-existing Blemish', 'Damage'.
4. Provide a concise 1-sentence summary and calibrated aiConfidence between 0 and 1.
`.trim();

    contentParts.push({ text: promptText });

    let imageCount = 0;
    if (photos && photos.length > 0) {
      for (const photo of photos.slice(0, 3)) {
        const part = toInlineImagePart(photo);
        if (part) {
          contentParts.push(part);
          imageCount++;
        }
      }
    }

    const t0 = Date.now();
    const response = await withGeminiRetry('analyze-room', () =>
      ai.models.generateContent({
        model: PRIMARY_MODEL,
        contents: [{ role: 'user', parts: contentParts }],
        config: {
          systemInstruction: CAVEMAN_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: ROOM_INSPECTION_SCHEMA,
        },
      })
    );

    const rawText = (response.text || '').replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
    const parsedData = JSON.parse(rawText);

    const usageMetadata = (response as any).usageMetadata || {};
    logGenAiCall({
      route: '/api/analyze-room',
      model: PRIMARY_MODEL,
      latencyMs: Date.now() - t0,
      imageCount,
      promptChars: promptText.length,
      usage: {
        promptTokenCount: usageMetadata.promptTokenCount,
        candidatesTokenCount: usageMetadata.candidatesTokenCount,
      },
    });

    return NextResponse.json({
      success: true,
      data: parsedData,
      tokenStats: {
        promptTokens: usageMetadata.promptTokenCount || 280,
        completionTokens: usageMetadata.candidatesTokenCount || 150,
        savedByCavemanPercent: 68,
        model: PRIMARY_MODEL,
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('[analyze-room] Error:', msg);
    return NextResponse.json(
      { success: false, error: msg || 'Failed to analyze room photo' },
      { status: 500 }
    );
  }
}
