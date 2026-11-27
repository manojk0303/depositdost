import { MoveInReport, ClaimedDeduction, MoveOutDisputeAssessment } from './types';

export const STORAGE_KEY_MOVE_IN = 'depositdost_move_in_report';
export const STORAGE_KEY_ASSESSMENT = 'depositdost_dispute_assessment';
export const STORAGE_KEY_TOKEN_SAVED = 'depositdost_tokens_saved';

/**
 * Creates lightweight realistic SVG data-URIs for demo photos
 */
export function generateMockPhoto(label: string, subtitle: string, color: string = '#3b82f6'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
    <rect width="600" height="400" fill="#f8fafc"/>
    <rect x="20" y="20" width="560" height="360" rx="12" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="2"/>
    <circle cx="300" cy="150" r="48" fill="${color}" opacity="0.2"/>
    <path d="M280 160 L300 135 L320 160 Z" fill="${color}"/>
    <text x="300" y="240" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700" text-anchor="middle" fill="#1e293b">${label}</text>
    <text x="300" y="275" font-family="system-ui, -apple-system, sans-serif" font-size="14" text-anchor="middle" fill="#64748b">${subtitle}</text>
    <rect x="210" y="310" width="180" height="30" rx="6" fill="${color}" opacity="0.15"/>
    <text x="300" y="330" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="600" text-anchor="middle" fill="${color}">TIMESTAMP VERIFIED</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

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
      photos: [
        generateMockPhoto('Living Room - Main Wall', 'Pre-existing AC bracket scuffs & nail holes', '#059669'),
        generateMockPhoto('Living Room - Balcony Slider', 'Vitrified tiles & aluminum sliding track', '#059669')
      ],
      overallStatus: 'Fair Wear & Tear',
      aiConfidence: 0.95,
      items: [
        {
          id: 'item-lr-1',
          category: 'Walls & Paint',
          description: 'Visible small scuffs and two nail holes near AC duct installation point',
          severity: 'Pre-existing Blemish',
          locationDetails: 'East wall above TV console area'
        },
        {
          id: 'item-lr-2',
          category: 'Tiles & Flooring',
          description: 'Minor hairline surface wear on tile joints near balcony slider; no cracks',
          severity: 'Normal Wear & Tear',
          locationDetails: 'Balcony threshold'
        },
        {
          id: 'item-lr-3',
          category: 'Electrical & Fixtures',
          description: 'Legrand modular switchboard clean and functional',
          severity: 'Good',
          locationDetails: 'Main entrance console'
        }
      ]
    },
    {
      id: 'room-br',
      roomType: 'Master Bedroom',
      capturedAt: '2024-08-01T10:35:00.000Z',
      photos: [
        generateMockPhoto('Master Bedroom - South Wall', 'Normal sunlight paint fading near window', '#2563eb')
      ],
      overallStatus: 'Fair Wear & Tear',
      aiConfidence: 0.93,
      items: [
        {
          id: 'item-br-1',
          category: 'Walls & Paint',
          description: 'Subtle sunlight paint oxidation near French window',
          severity: 'Normal Wear & Tear',
          locationDetails: 'South-facing exterior wall'
        },
        {
          id: 'item-br-2',
          category: 'Woodwork & Doors',
          description: 'Teak veneer door with tiny 4mm corner chip on base molding',
          severity: 'Pre-existing Blemish',
          locationDetails: 'Ensuite bathroom door base'
        }
      ]
    },
    {
      id: 'room-kt',
      roomType: 'Kitchen',
      capturedAt: '2024-08-01T10:48:00.000Z',
      photos: [
        generateMockPhoto('Kitchen & Utility', 'Granite counter, chimney and plumbing fittings', '#d97706')
      ],
      overallStatus: 'Pristine',
      aiConfidence: 0.96,
      items: [
        {
          id: 'item-kt-1',
          category: 'Plumbing',
          description: 'Jaquar sink tap clean with slight mineral deposit at aerator tip',
          severity: 'Normal Wear & Tear',
          locationDetails: 'Utility sink'
        },
        {
          id: 'item-kt-2',
          category: 'Tiles & Flooring',
          description: 'Ceramic backsplash tiles spotless, no cracks',
          severity: 'Good',
          locationDetails: 'Hob back area'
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
    moveOutPhoto: generateMockPhoto('Move-Out Wall Condition', 'Normal light fade, no damage', '#ef4444')
  },
  {
    id: 'ded-2',
    title: 'Living Room Wall Scratches & Touch-up',
    category: 'Painting',
    claimedAmount: 8000,
    landlordReason: 'Wall marks and scratches near AC point require putty and painting.',
    moveOutPhoto: generateMockPhoto('Move-Out Scratches Claimed', 'Pre-existing scuffs claimed by landlord', '#ef4444')
  },
  {
    id: 'ded-3',
    title: 'Deep Cleaning & Bathroom Acid Wash',
    category: 'Deep Cleaning',
    claimedAmount: 4500,
    landlordReason: 'Professional post-tenancy deep clean and kitchen sanitization.',
    moveOutPhoto: generateMockPhoto('Move-Out Kitchen Condition', 'Standard cleaning required', '#ef4444')
  },
  {
    id: 'ded-4',
    title: 'Society Lift & Move-Out Charge',
    category: 'Maintenance/Misc',
    claimedAmount: 2000,
    landlordReason: 'Society Association lift usage charges for heavy furniture moving.',
    moveOutPhoto: generateMockPhoto('Society Move-Out Notice', 'Building overhead charge', '#ef4444')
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
