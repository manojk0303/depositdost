# DepositDost (डिपॉजिट दोस्त / ಡೆಪಾಸಿಟ್ ದೋಸ್ತ್)
> **A move-in record that becomes evidence at move-out.**  
> Built for **Google Gemini 4 Idea Sprints** · Open Innovation Track

---

## 💡 The Problem
In urban India (especially Bengaluru, Mumbai, Pune, and Delhi NCR), security deposits are typically **6 to 10 months of rent** (₹1,00,000 – ₹3,50,000). At move-out, tenants routinely lose 50% to 80% of their deposit to arbitrary deductions:
- ₹55,000 charged for repainting a 2-year-old flat.
- ₹8,000 deducted for minor wall marks and nail holes that existed on day one.
- ₹2,000 billed for building elevator usage during shifting.

**The Root Gap:** Renters lose their deposit on day one, not at move-out, because there is no mutually acknowledged, dated baseline of the flat's condition when the lease begins.

---

## 🚀 The Solution
DepositDost creates **one shared property-condition record**, then uses it to systematically examine and challenge disputed deductions:

1. **Move-In Baseline Protocol (< 5 Minutes, Browser-First):**
   - Tenant photographs each room directly in their phone browser (no app download needed).
   - **Gemini 3.8 Flash Vision** drafts a dated, itemized condition report detecting pre-existing hairline cracks, scuffs, and fixture statuses.
   - Landlord receives a one-click digital acknowledgment link to confirm the baseline on day one.

2. **Move-Out Dispute Checker:**
   - When a landlord submits a deduction claim, tenant uploads move-out photos and claimed amounts.
   - **Gemini Multimodal Reasoning** cross-references the Move-Out claim against the Move-In baseline and statutory rental norms (Model Tenancy Act / Karnataka Rent Control).
   - Generates an itemized verdict scorecard:
     - `EVIDENCE-BACKED DISPUTE`: Disproved by move-in photos (₹0 tenant liability).
     - `WEAR & TEAR DISPUTE`: Normal statutory aging; full repaint not chargeable.
     - `INVALID CHARGE`: Overhead charges like lift/society maintenance disallowable from deposit.
     - `VALID SETTLEMENT`: Fair, realistic repair estimate in INR.

3. **Multilingual Shareable Dispute Reply:**
   - Instantly generates polite, assertive, legally grounded notices for landlords.
   - One-click copy for WhatsApp or Email in **English**, **Hindi (हिंदी)**, and **Kannada (ಕನ್ನಡ)**.

---

## ⚡ The "Caveman" Credit Saver Architecture
To manage Gemini API credits efficiently and prevent token exhaustion, DepositDost implements the **Caveman Protocol**:
- **Why use many tokens when few tokens do trick?**
- **Strict JSON-Only Generation**: Eliminates conversational fluff, greetings, and narration padding, cutting output tokens by **~68%**.
- **Client-Side Canvas Pre-processing**: Mobile camera uploads (8MB+) are compressed to 1024px maximum dimensions before dispatch to Gemini Vision, drastically reducing image token burn and upload latency.
- **High-Throughput Gemini 3.8 Flash Engine**: Delivers sub-second vision inference at minimum credit cost.

---

## 🛠️ Tech Stack & Google Cloud Run Deployment
- **AI Engine**: Google Gemini 3.8 Flash (`@google/genai` official SDK)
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
