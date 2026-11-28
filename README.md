# DepositDost (डिपॉजिट दोस्त / ಡೆಪಾಸಿಟ್ ದೋಸ್ತ್ / டெபாசிட் தோஸ்த்)
> **A move-in record that becomes evidence at move-out.**  
> Built for **Google Gemini 4 Idea Sprints — Bangalore Edition** · Open Innovation Track

![DepositDost Cover](public/youtube-thumbnail.png)

- **Live App (Google Cloud Run):** https://depositdost-550875813766.asia-south1.run.app/
- **Demo Video (YouTube):** https://youtu.be/ppFGowLbLUs
- **Architecture & Design Doc:** [Design.md](Design.md)

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    U["Tenant Browser\n(Next.js 14 · Canvas Compression)"] --> A["Tab 0: Lease Scanner\nPOST /api/scan-agreement\n(gemini-4-hydrogen)"]
    U --> B["Tab 1: Move-In Baseline\nPOST /api/analyze-room\n(gemini-4-hydrogen)"]
    B --> R["Shared Landlord Link\n/report/[id]\n(Digital Acknowledgment)"]
    U --> C["Tab 2: Move-Out Checker\nPOST /api/verify-deductions"]
    C --> D["Stage 1: gemini-decision-1\n(v1beta Decisions API · 0 output tokens)\nchoice + noul + score"]
    D -- "conf ≥ 0.75" --> H["Stage 2 Fast-Path\ngemini-4-hydrogen\n(Multimodal + JSON Schema)"]
    D -- "conf < 0.75 or other" --> N["Stage 2 Escalation\ngemini-4-neon\n(Deep Legal Reasoning)"]
    H --> E["Tab 3: Replies & Escalation\nEN / HI / KN / TA Notices\n(Human Approval Gate)"]
    N --> E
    E --> K["Legal Escalation Kit\nPOST /api/generate-escalation\n(gemini-4-neon)"]
```

---

## 💡 The Problem
In urban India (especially Bengaluru, Mumbai, Pune, and Delhi NCR), security deposits are typically **6 to 10 months of rent** (₹1,00,000 – ₹3,50,000). At move-out, tenants routinely lose 50% to 80% of their deposit to arbitrary deductions:
- ₹55,000 charged for repainting a 2-year-old flat.
- ₹8,000 deducted for minor wall marks and nail holes that existed on day one.
- ₹2,000 billed for building elevator usage during shifting.

**The Root Gap:** Renters lose their deposit on day one, not at move-out, because there is no mutually acknowledged, dated baseline of the flat's condition when the lease begins.

---

## 🚀 The Solution
DepositDost creates **one shared property-condition record**, then uses it to systematically examine and challenge disputed deductions across a 4-stage tenant protection workflow:

0. **Day-0 Rental Agreement Risk Scanner:**
   - Paste lease clauses or upload a photo of your rental agreement before signing.
   - **Gemini 4 Hydrogen** flags illegal 100% repainting clauses, excessive deposits/lock-ins, and missing deposit refund timelines under Karnataka Rent Control & Model Tenancy Act — and carries flagged clauses directly into Move-Out verification.

1. **Move-In Baseline Protocol (< 5 Minutes, Browser-First):**
   - Tenant photographs each room directly in their phone browser (no app download needed).
   - **Gemini 4 Hydrogen Vision** drafts a dated, itemized condition report detecting pre-existing hairline cracks, scuffs, and fixture statuses.
   - Landlord receives a one-click digital acknowledgment link (`/report/[id]`) with room photos to confirm and seal the baseline on day one.

2. **Move-Out Dispute Checker + Fair Market Benchmarks:**
   - When a landlord submits a deduction claim, tenant uploads move-out photos for side-by-side Move-In vs. Move-Out comparison and automatic Bengaluru fair market rate overquote detection.
   - **2-Stage Gemini 4 Architecture**:
     - **Stage 1 (`gemini-decision-1` Decisions API)**: Sub-second pre-screening gate (zero output tokens billed) classifying each deduction with confidence scores.
     - **Stage 2 (`gemini-4-hydrogen` Multimodal)**: Cross-references Move-Out photos against the Move-In baseline, lease clauses, and statutory rental norms.
   - Generates an itemized verdict scorecard:
     - `EVIDENCE-BACKED DISPUTE`: Disproved by move-in photos (₹0 tenant liability).
     - `WEAR & TEAR DISPUTE`: Normal statutory aging; full repaint not chargeable.
     - `INVALID CHARGE`: Overhead charges like lift/society maintenance disallowable from deposit.
     - `VALID SETTLEMENT`: Fair, realistic repair estimate in INR.

3. **Multilingual Shareable Dispute Reply & Legal Escalation Kit:**
   - Instantly generates polite, assertive, legally grounded notices for landlords with one-click WhatsApp, copy, or clean print/PDF export in **English**, **Hindi (हिंदी)**, **Kannada (ಕನ್ನಡ)**, and **Tamil (தமிழ்)**.
   - If the landlord still refuses, **Gemini 4 Neon** drafts a pre-filled **Legal Escalation Kit** (NCH Consumer Helpline complaint, Karnataka Rent Authority petition, 15-Day Formal Legal Demand Notice, and day-by-day action timeline).

---

## ⚡ The "Caveman" Credit Saver Architecture
To manage Gemini API credits efficiently and prevent token exhaustion, DepositDost implements the **Caveman Protocol**:
- **Why use many tokens when few tokens do trick?**
- **Decisions API Pre-Screening (`gemini-decision-1`)**: Fast classification gate with zero output tokens billed.
- **Strict JSON-Only Generation**: Eliminates conversational fluff, greetings, and narration padding, cutting output tokens by **~68%**.
- **Client-Side Canvas Pre-processing**: Mobile camera uploads (8MB+) are compressed to 1024px maximum dimensions before dispatch to Gemini Vision, drastically reducing image token burn and upload latency.

---

## 🛠️ Tech Stack & Google Cloud Run Deployment
- **AI Engine**: Google Gemini 4 Stack via `@google/genai` (`gemini-4-hydrogen`, `gemini-decision-1`, `gemini-4-neon`)
- **Frontend & API**: Next.js 14 App Router, TypeScript, Tailwind CSS, Lucide Icons
- **Deployment**: Google Cloud Run (Containerized with multi-stage standalone Docker)

### Local Development
```bash
# 1. Clone repository
git clone git@github.com:manojk0303/depositdost.git
cd depositdost

# 2. Configure environment
cp .env.example .env
# Add your AI_API_KEY from Google AI Studio

# 3. Install dependencies and start dev server
npm install
npm run dev
# Open http://localhost:3000
```

### Deploy to Google Cloud Run
```bash
# Build and deploy directly to Cloud Run
gcloud run deploy depositdost \
  --source . \
  --platform managed \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars AI_API_KEY="your_api_key_here"
```

---

## 👥 Author
- **Manojkumar K** · [GitHub](https://github.com/manojk0303)
