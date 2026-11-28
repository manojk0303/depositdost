export type RoomType = 'Living Room' | 'Master Bedroom' | 'Bedroom 2' | 'Kitchen' | 'Bathroom' | 'Balcony' | 'Entrance';

export interface ConditionItem {
  id: string;
  category: 'Walls & Paint' | 'Tiles & Flooring' | 'Electrical & Fixtures' | 'Woodwork & Doors' | 'Plumbing' | 'General';
  description: string;
  severity: 'Good' | 'Normal Wear & Tear' | 'Pre-existing Blemish' | 'Damage';
  photoIndex?: number;
  locationDetails?: string;
}

export interface RoomInspection {
  id: string;
  roomType: RoomType;
  capturedAt: string;
  photos: string[]; // base64 or sample URLs
  notes?: string;
  items: ConditionItem[];
  overallStatus: 'Pristine' | 'Fair Wear & Tear' | 'Pre-existing Issues';
  aiConfidence: number;
}

export interface MoveInReport {
  id: string;
  propertyAddress: string;
  tenantName: string;
  landlordName: string;
  depositAmount: number;
  monthlyRent: number;
  leaseStartDate: string;
  createdAt: string;
  rooms: RoomInspection[];
  landlordAcknowledged: boolean;
  acknowledgedAt?: string;
  acknowledgmentNotes?: string;
  tokenUsage?: {
    promptTokens: number;
    completionTokens: number;
    savedByCavemanPercent: number;
  };
}

export type DisputeStatus = 
  | 'EVIDENCE_BACKED_DISPUTE' 
  | 'WEAR_AND_TEAR_DISPUTE' 
  | 'INVALID_DEDUCTION' 
  | 'VALID_LIABILITY' 
  | 'NEEDS_CLARIFICATION';

export interface ClaimedDeduction {
  id: string;
  title: string;
  category: 'Painting' | 'Deep Cleaning' | 'Fixtures/Hardware' | 'Flooring/Tiles' | 'Maintenance/Misc' | 'Other';
  claimedAmount: number;
  landlordReason: string;
  moveOutPhoto?: string;
}

export interface DeductionVerdict {
  deductionId: string;
  status: DisputeStatus;
  statusLabel: string;
  claimedAmount: number;
  fairAmount: number;
  disputedAmount: number;
  evidenceBaselineRef?: string;
  legalRationale: string;
  tenancyClauseRef?: string;
  recommendedAction: string;
}

export interface DecisionGateResult {
  choice: string;
  confidence: number;
  overchargeProbability?: number;
  disputeStrengthScore?: number; // 0 to 3 ordered rubric score
  escalatedToNeon?: boolean;
}

export interface MoveOutDisputeAssessment {
  id: string;
  moveInReportId: string;
  createdAt: string;
  depositAmount: number;
  totalClaimedDeductions: number;
  totalFairDeductions: number;
  totalDisputedSavings: number;
  recommendedRefundAmount: number;
  verdicts: DeductionVerdict[];
  executiveSummary: string;
  decisionsGate?: Record<string, DecisionGateResult>;
  decisionsLatencyMs?: number;
  stage2Model?: string;
  escalatedToNeon?: boolean;
  modelsUsed?: string[];
}

export type NoticeLanguage = 'en' | 'hi' | 'kn' | 'ta';

export interface ShareableNotice {
  language: NoticeLanguage;
  languageName: string;
  channel: 'whatsapp' | 'email' | 'formal_notice';
  subject?: string;
  body: string;
}
