/**
 * Bengaluru Fair Market Rate Benchmarks (2024-2025)
 * Sources: Urban Company, NoBroker service data, local contractor quotes
 * Used for client-side overquoting detection in verdict cards.
 */

export interface MarketRateBenchmark {
  category: string;
  unit: string;
  min: number;
  max: number;
  typical: number;
  note: string;
  sources: string[];
}

/** Benchmarks keyed by deduction category */
export const BENGALURU_MARKET_RATES: Record<string, MarketRateBenchmark> = {
  Painting: {
    category: 'Full Apartment Repainting (2BHK)',
    unit: 'per 2BHK (800–1100 sq ft)',
    min: 12000,
    max: 22000,
    typical: 16000,
    note: 'Includes labour + material (Asian Paints / Birla White putty). Distemper ₹10–14k. Premium emulsion ₹18–25k.',
    sources: ['Urban Company (2024)', 'NoBroker Home Services', 'Local painter quotes Whitefield/Koramangala'],
  },
  'Deep Cleaning': {
    category: 'Professional Deep Cleaning (2BHK)',
    unit: 'per 2BHK session',
    min: 2500,
    max: 4500,
    typical: 3000,
    note: 'Standard move-out deep clean including kitchen appliances, bathroom scrub, floor buffing.',
    sources: ['Urban Company (2024)', 'Housejoy', 'UrbanClap Bengaluru pricing'],
  },
  'Flooring/Tiles': {
    category: 'Tile Replacement / Grouting',
    unit: 'per tile (standard 2×2 ft)',
    min: 800,
    max: 2500,
    typical: 1500,
    note: 'Includes tile material + labour. Full floor retiling ₹60–120/sq ft.',
    sources: ['Local tile contractors Bengaluru', 'BuildoTech estimates'],
  },
  'Fixtures/Hardware': {
    category: 'Plumbing / Electrical Fixture Replacement',
    unit: 'per fixture',
    min: 500,
    max: 3500,
    typical: 1200,
    note: 'Tap: ₹600–2000. Fan: ₹1200–3000. Geyser: ₹5000–12000. Switchboard: ₹400–1200.',
    sources: ['Sulekha service quotes', 'UrbanCompany Bengaluru'],
  },
  'Maintenance/Misc': {
    category: 'Miscellaneous Repairs',
    unit: 'per visit (handyman)',
    min: 400,
    max: 1500,
    typical: 700,
    note: 'General handyman charges per visit. Carpenter/plumber ₹500–1500 for minor work.',
    sources: ['Local handyman market rates, Bengaluru 2024'],
  },
};

/**
 * Returns overquoting analysis for a given deduction.
 * @returns null if no benchmark available, or an object with analysis.
 */
export function analyzeMarketRate(
  category: string,
  claimedAmount: number
): {
  benchmark: MarketRateBenchmark;
  overquoteMultiplier: number;
  isOverquoted: boolean;
  overquoteLabel: string;
  fairEstimate: string;
} | null {
  const benchmark = BENGALURU_MARKET_RATES[category];
  if (!benchmark) return null;

  const multiplier = claimedAmount / benchmark.typical;
  const isOverquoted = claimedAmount > benchmark.max;

  let overquoteLabel = '';
  if (multiplier >= 3) overquoteLabel = `${multiplier.toFixed(1)}× overquoted (severely inflated)`;
  else if (multiplier >= 2) overquoteLabel = `${multiplier.toFixed(1)}× overquoted (significantly inflated)`;
  else if (multiplier >= 1.3) overquoteLabel = `${multiplier.toFixed(1)}× overquoted (inflated)`;
  else if (claimedAmount <= benchmark.max) overquoteLabel = 'Within market range';

  const fairEstimate = `₹${benchmark.min.toLocaleString('en-IN')}–₹${benchmark.max.toLocaleString('en-IN')}`;

  return { benchmark, overquoteMultiplier: multiplier, isOverquoted, overquoteLabel, fairEstimate };
}
