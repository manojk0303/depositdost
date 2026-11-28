# DepositDost — Architecture & Design Document

> **One-liner:** A move-in record that becomes evidence at move-out — protecting Indian renters from arbitrary security deposit deductions using a multi-model Gemini 4 architecture.

---

## 1. Hackathon Evaluation Alignment (Gemini 4 Builder Guide)

DepositDost is designed around the four judging criteria from the **Build with Gemini 4 Hackathon Builder Guide**:

1. **Concrete problem for a named person:** Urban Indian renters (starting with Bengaluru 2BHK tenants holding ₹1,00,000–₹3,50,000 deposits) who routinely lose 50–80% of their deposit to arbitrary repainting, pre-existing scuff, and society lift deductions.
2. **Work that genuinely requires Gemini 4 + Decisions API:**
   - **Stage 1 (`gemini-decision-1`, v1beta Decisions API, 0 output tokens billed):** Multimodal pre-screening over Move-In + Move-Out photos and deduction text evaluating **all 3 Decisions API question types** in a single forward pass:
     - `choice` (with explicit `other` catch-all key) → category routing + calibrated confidence
     - `noul` (Yes/No) → calibrated probability `P(overcharged)`
     - `score` (0–3 ordered rubric) → tenant legal dispute strength
   - **Confidence-Based Dynamic Escalation:** If any deduction has `confidence < 0.75` or routes to `other`, Stage 2 automatically escalates from **`gemini-4-hydrogen`** (fast workhorse) to **`gemini-4-neon`** (frontier reasoning).
   - **Complex Legal Synthesis (`gemini-4-neon`):** Pre-filled National Consumer Helpline (NCH) complaint, Karnataka Rent Authority petition, and 15-Day Formal Legal Demand Notice.
3. **Human-in-the-Loop Safety Control:**
   - Landlord acknowledgment requires explicit digital confirmation on `/report/[id]`.
   - External financial/legal communication (**Send via WhatsApp**) is gated behind an explicit **Human Approval** checkbox verifying deposit figures, dates, and photo evidence.
   - No automated payments, legal filings, or messages are dispatched without user confirmation.
4. **Live End-to-End in Under 3 Minutes:**
   - Pre-loaded Bengaluru case study (`Flat 402, Rohan Viti, Bellandur`, ₹1,00,000 deposit, ₹69,500 claimed deductions) with real move-in and move-out apartment photos, plus full custom upload support.

---

## 2. Gemini 4 Compliance & Engineering Guardrails

- **Centralized Model Registry** (`src/lib/gemini.ts`): `MODEL_IDS` holds verified identifiers (`gemini-4-hydrogen`, `gemini-4-neon`, `gemini-4-carbon`, `gemini-decision-1`).
- **No Prohibited Parameters:** Zero custom `temperature`, `top-p`, `top-k`, `minimal` thinking level, or legacy `thinking-budget` fields passed to Gemini 4 models.
- **Native Structured Outputs Everywhere:** All 5 API routes declare explicit `responseSchema` with `responseMimeType: 'application/json'`.
- **Resilience & Observability:** Every GenAI call is wrapped in `withGeminiRetry` (exponential backoff for transient `503`/`429` errors) and logged via `logGenAiCall` with inline base64 image data stripped.
- **Caveman Credit Saver Protocol:** Client-side canvas compression (max 1024px JPEG) + zero-output-token `gemini-decision-1` pre-screening + strict schema-only JSON outputs (~68% output token reduction).

---

## 3. Feature Map & File Structure

| Stage | Feature | Frontend | Backend API | Models |
| :--- | :--- | :--- | :--- | :--- |
| **0** | Day-0 Rental Agreement Risk Scanner | `src/components/AgreementScanner.tsx` | `POST /api/scan-agreement` | `gemini-4-hydrogen` |
| **1** | Move-In Baseline Vision Capture | `src/components/MoveInCapture.tsx` | `POST /api/analyze-room` | `gemini-4-hydrogen` |
| **1b** | Shared Landlord Acknowledgment Link | `src/app/report/[id]/page.tsx` | Client persisted baseline | — |
| **2** | Move-Out Deduction Verification + Market Benchmarks | `src/components/MoveOutChecker.tsx`, `src/lib/marketRates.ts` | `POST /api/verify-deductions` | `gemini-decision-1` → `gemini-4-hydrogen` / `gemini-4-neon` |
| **3a** | Multilingual Dispute Replies (EN / HI / KN / TA) | `src/components/DisputeNotice.tsx` | `POST /api/generate-notice` | `gemini-4-hydrogen` |
| **3b** | Legal Escalation Kit (NCH / Rent Authority / 15-Day Notice) | `src/components/DisputeNotice.tsx` | `POST /api/generate-escalation` | `gemini-4-neon` (fallback `gemini-4-hydrogen`) |
| **Ops** | Health & Architecture Telemetry | — | `GET /api/health` | Registry metadata |

---

## 4. 3-Minute Live Demo Script

1. **Tab 0 (Lease Scanner — 30s):** Click *Load Sample Bengaluru Lease* → *Scan Agreement for Red Flags* → Show illegal 100% repainting & 90-day notice flags automatically carried into Step 2.
2. **Tab 1 (Move-In Baseline — 45s):** Inspect Living Room / Kitchen photos → Click *Inspect with Gemini Vision* → Open *Share Baseline Link* (`/report/dd-blr-2024-8821`) showing Day-1 photos and Landlord Acknowledgment seal.
3. **Tab 2 (Check Deductions — 60s):** Show Bengaluru Fair Market Rate overquote badges (`3.4× overquoted`) + click a photo thumbnail for the **Side-by-Side Move-In vs. Move-Out Lightbox** → Click *Run Gemini Dispute Verification* → Highlight `gemini-decision-1` telemetry (`choice`, `P(overcharged)`, `Strength / 3`, latency ms, 0 output tokens) and dynamic routing to Hydrogen/Neon.
4. **Tab 3 (Notices & Escalation — 45s):** Toggle English / Hindi / Kannada / Tamil notices → Check the **Human Approval** gate to unlock *Send via WhatsApp* → Click *Generate Legal Escalation Kit* (`gemini-4-neon`) to display pre-filled NCH complaint, Rent Authority petition, and 15-Day Demand Notice.
