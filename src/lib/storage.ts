import { MoveInReport, ClaimedDeduction, MoveOutDisputeAssessment } from './types';

export const STORAGE_KEY_MOVE_IN = 'depositdost_move_in_report_v2';
export const STORAGE_KEY_ASSESSMENT = 'depositdost_dispute_assessment_v2';
export const STORAGE_KEY_TOKEN_SAVED = 'depositdost_tokens_saved_v2';

export const BENGALURU_DEMO_REPORT: MoveInReport = {
  id: 'dd-blr-2024-8821',
  propertyAddress: 'Flat 402, Rohan Viti, Bellandur Outer Ring Road, Bengaluru',
  tenantName: 'Manojkumar K',
  landlordName: 'Mr. Suresh Rao',
  depositAmount: 100000,
  monthlyRent: 35000,
  leaseStartDate: '2024-08-01',
  createdAt: '2024-08-01T10:15:00.000Z',
  landlordAcknowledged: true,
  acknowledgedAt: '2024-08-02T14:30:00.000Z',
  acknowledgmentNotes: 'Move-in condition report accepted. Noted pre-existing wall scuffs near AC point.',
  tokenUsage: {
    promptTokens: 412,
    completionTokens: 188,
    savedByCavemanPercent: 68
  },
  rooms: [
    {
      id: 'room-lr',
      roomType: 'Living Room',
      capturedAt: '2024-08-01T10:20:00.000Z',
      photos: ['/demo-images/movein-living-room.jpg'],
      overallStatus: 'Fair Wear & Tear',
      aiConfidence: 0.95,
      items: [
        {
          id: 'item-lr-1',
          category: 'Walls & Paint',
          description: 'Visible faint gray scuff and two small nail holes near AC pipe on off-white wall',
          severity: 'Pre-existing Blemish',
          locationDetails: 'Wall below split AC unit'
        },
        {
          id: 'item-lr-2',
          category: 'Tiles & Flooring',
          description: 'Cream vitrified floor tiles intact with no cracks near balcony sliding door',
          severity: 'Good',
          locationDetails: 'Balcony threshold'
        },
        {
          id: 'item-lr-3',
          category: 'Electrical & Fixtures',
          description: 'White modular switchboard and split AC casing clean and functional',
          severity: 'Good',
          locationDetails: 'Main living room wall'
        }
      ]
    },
    {
      id: 'room-kt',
      roomType: 'Kitchen',
      capturedAt: '2024-08-01T10:48:00.000Z',
      photos: ['/demo-images/movein-kitchen.jpg'],
      overallStatus: 'Pristine',
      aiConfidence: 0.96,
      items: [
        {
          id: 'item-kt-1',
          category: 'Plumbing',
          description: 'Stainless steel sink and chrome wall-mounted mixer tap clean, no mineral scale',
          severity: 'Good',
          locationDetails: 'Kitchen sink counter'
        },
        {
          id: 'item-kt-2',
          category: 'Tiles & Flooring',
          description: 'Cream ceramic backsplash tiles and black granite countertop clean, no chips',
          severity: 'Good',
          locationDetails: 'Backsplash & counter'
        }
      ]
    }
  ]
};

export const BENGALURU_DEMO_DEDUCTIONS: ClaimedDeduction[] = [
  {
    id: 'ded-1',
    title: 'Full Flat Repainting Charge',
    category: 'Painting',
    claimedAmount: 55000,
    landlordReason: 'Standard move-out clause: Full 2BHK repainting required after 2-year tenancy.',
    moveOutPhoto: '/demo-images/moveout-living-room.jpg'
  },
  {
    id: 'ded-2',
    title: 'Living Room Wall Scratches & Nail Holes near AC',
    category: 'Painting',
    claimedAmount: 8000,
    landlordReason: 'Wall marks, scuff and nail holes near AC point require putty and repainting.',
    moveOutPhoto: '/demo-images/moveout-living-room.jpg'
  },
  {
    id: 'ded-3',
    title: 'Kitchen Deep Cleaning & Tile Edge Repair',
    category: 'Deep Cleaning',
    claimedAmount: 4500,
    landlordReason: 'Hard-water deposits on tap, cooking grease on backsplash, and small chipped backsplash tile.',
    moveOutPhoto: '/demo-images/moveout-kitchen.jpg'
  },
  {
    id: 'ded-4',
    title: 'Society Lift & Move-Out Charge',
    category: 'Maintenance/Misc',
    claimedAmount: 2000,
    landlordReason: 'Society Association lift usage charges for shifting.',
  }
];

export function getStoredMoveInReport(): MoveInReport | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(STORAGE_KEY_MOVE_IN);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveMoveInReport(report: MoveInReport): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY_MOVE_IN, JSON.stringify(report));
}

export function getStoredAssessment(): MoveOutDisputeAssessment | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(STORAGE_KEY_ASSESSMENT);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveAssessment(assessment: MoveOutDisputeAssessment): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY_ASSESSMENT, JSON.stringify(assessment));
}

export function clearStoredAssessment(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY_ASSESSMENT);
}

export function clearStoredData(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY_MOVE_IN);
  localStorage.removeItem(STORAGE_KEY_ASSESSMENT);
  localStorage.removeItem(STORAGE_KEY_TOKEN_SAVED);
}
