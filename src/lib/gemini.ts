/**
 * DepositDost — Centralized Gemini 4 Model Registry, Clients & Observability
 *
 * Follows the Google Gemini 4 Hackathon Builder Guide (Nov 2026):
 * - Stable v1 client for Gemini 4 Hydrogen / Neon / Carbon model calls
 * - v1beta client for Gemini Decision 1 (Decisions API) & Managed Agents
 * - No custom temperature / top-p / top-k / legacy thinking-budget overrides
 * - Built-in exponential backoff retry for 503/429 transient errors
 * - Structured GenAI call logging with inline image base64 stripped
 */

import { GoogleGenAI } from '@google/genai';

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY || process.env.AI_API_KEY || '';
  return key.replace(/["'\r\n]/g, '').trim();
}

/**
 * Verified Model Identifiers from the Gemini 4 Hackathon Builder Guide (Nov 2026)
 */
export const MODEL_IDS = {
  frontierDeep: 'gemini-4-carbon',
  frontierFast: 'gemini-4-neon',
  fastWorkhorse: 'gemini-4-hydrogen',
  decisions: 'gemini-decision-1',
} as const;

export const PRIMARY_MODEL = process.env.GEMINI_MODEL || MODEL_IDS.fastWorkhorse;
export const REASONING_MODEL = process.env.GEMINI_REASONING_MODEL || MODEL_IDS.frontierFast;
export const DECISIONS_MODEL = MODEL_IDS.decisions;

/**
 * Stable v1 Gemini client for Gemini 4 model calls (multimodal / structured outputs)
 */
export function getGeminiClient() {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('Missing GEMINI_API_KEY or AI_API_KEY in environment variables');
  }
  return new GoogleGenAI({ apiKey });
}

/**
 * v1beta client — required for Decisions API (gemini-decision-1) and Managed Agents
 */
export function getGeminiBetaClient() {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('Missing GEMINI_API_KEY or AI_API_KEY in environment variables');
  }
  return new GoogleGenAI({ apiKey, httpOptions: { apiVersion: 'v1beta' } });
}

/**
 * Retry wrapper with exponential backoff for transient 503 / 429 / overloaded errors
 */
export async function withGeminiRetry<T>(
  operationName: string,
  fn: () => Promise<T>,
  maxAttempts = 3
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable =
        msg.includes('503') ||
        msg.includes('429') ||
        msg.toLowerCase().includes('overloaded') ||
        msg.toLowerCase().includes('unavailable') ||
        msg.toLowerCase().includes('resource exhausted');

      if (!isRetryable || attempt === maxAttempts) {
        throw err;
      }

      const delayMs = 600 * Math.pow(2, attempt - 1);
      console.warn(`[genai:${operationName}] Transient error (attempt ${attempt}/${maxAttempts}), retrying in ${delayMs}ms: ${msg}`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

/**
 * Structured observability log for every GenAI call (inline base64 data stripped)
 */
export function logGenAiCall(meta: {
  route: string;
  model: string;
  latencyMs: number;
  imageCount?: number;
  promptChars?: number;
  usage?: { promptTokenCount?: number; candidatesTokenCount?: number };
  extra?: Record<string, unknown>;
}) {
  console.info(
    JSON.stringify({
      event: 'genai_call',
      timestamp: new Date().toISOString(),
      ...meta,
    })
  );
}

/**
 * Caveman Prompting Strategy:
 * Eliminates conversational preamble, hedges, and polite filler.
 * Paired with native responseSchema structured outputs to save ~60-75% output tokens.
 */
export const CAVEMAN_SYSTEM_INSTRUCTION = `
You are DepositDost AI: an expert Indian property inspector and tenant-landlord deposit dispute adjudicator.
RULES:
1. Caveman efficiency: Output strictly structured data matching the declared schema. Zero filler, zero preamble.
2. Fact-based: Distinguish normal wear-and-tear from tenant damage under Indian rental norms (Model Tenancy Act / Karnataka Rent Control precedents).
3. Evidence-driven: Every dispute finding must cite specific visible photo features (e.g. wall marks, tile chips, paint fading).
4. Fair outcome: Estimate realistic local Bengaluru repair costs (INR). Never inflate.
`.trim();
