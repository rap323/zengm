import type { ValuationInput, ValuationSubScores, ValuationResult } from "@/types/valuation";

const WEIGHTS = {
  citation: 0.25,
  claims: 0.20,
  market: 0.20,
  remainingLife: 0.20,
  sector: 0.15,
};

/**
 * Rules-based patent valuation engine (v1).
 *
 * Produces a composite score 0-100 from five sub-dimensions.
 * Designed to be replaced/augmented with ML once transaction data accumulates.
 */
export function computeValuation(input: ValuationInput): Omit<ValuationResult, "id" | "patentId" | "generatedAt"> {
  const subScores = computeSubScores(input);

  const overallScore =
    subScores.citationScore * WEIGHTS.citation +
    subScores.claimsScore * WEIGHTS.claims +
    subScores.marketScore * WEIGHTS.market +
    subScores.remainingLife * WEIGHTS.remainingLife +
    subScores.sectorScore * WEIGHTS.sector;

  return {
    overallScore: Math.round(overallScore * 10) / 10,
    methodology: "rules_v1",
    subScores,
    citationCount: (input.forwardCitations ?? 0) + (input.backwardCitations ?? 0),
    notes: generateNotes(subScores),
  };
}

function computeSubScores(input: ValuationInput): ValuationSubScores {
  return {
    citationScore: scoreCitations(input),
    claimsScore: scoreClaims(input),
    marketScore: scoreMarket(input),
    remainingLife: scoreRemainingLife(input),
    sectorScore: scoreSector(input),
  };
}

/**
 * Citation score: Forward citations are a strong signal of patent value.
 * Scale: 0 citations = 10, 5 = 30, 20 = 60, 50+ = 90+
 */
function scoreCitations(input: ValuationInput): number {
  const forward = input.forwardCitations ?? 0;
  const backward = input.backwardCitations ?? 0;
  const total = input.citationCount ?? forward + backward;

  // Forward citations are worth 3x backward
  const weighted = forward * 3 + backward;
  if (weighted === 0 && total === 0) return 10;

  const effective = weighted || total;
  // Logarithmic curve: score = 20 * ln(effective + 1), capped at 100
  return Math.min(100, Math.round(20 * Math.log(effective + 1)));
}

/**
 * Claims score: More independent claims = broader protection.
 * 1 independent claim = 30, 3 = 55, 5+ = 75+
 */
function scoreClaims(input: ValuationInput): number {
  const independent = input.independentClaimsCount ?? 1;
  const total = input.totalClaimsCount ?? independent;

  // Independent claims are the primary driver
  const independentScore = Math.min(80, independent * 15);
  // Bonus for total claim count (diminishing returns)
  const totalBonus = Math.min(20, Math.round(5 * Math.log(total + 1)));

  return Math.min(100, independentScore + totalBonus);
}

/**
 * Market score: Based on comparable transactions.
 * No comps = 30 (neutral), with comps scored by similarity-weighted average.
 */
function scoreMarket(input: ValuationInput): number {
  const comps = input.comparableTransactions;
  if (!comps || comps.length === 0) return 30;

  // Weight each comp by its similarity score
  let weightedSum = 0;
  let totalWeight = 0;
  for (const comp of comps) {
    weightedSum += comp.price * comp.similarity;
    totalWeight += comp.similarity;
  }

  if (totalWeight === 0) return 30;

  const avgPrice = weightedSum / totalWeight;
  // Normalize: $10K = 20, $100K = 50, $1M = 75, $10M+ = 95
  return Math.min(100, Math.round(15 * Math.log10(avgPrice + 1)));
}

/**
 * Remaining life score: Patents have a 20-year term.
 * 20 years = 100, 10 years = 60, 5 years = 35, expired = 0
 */
function scoreRemainingLife(input: ValuationInput): number {
  const years = input.remainingYears;
  if (years === undefined) return 50; // unknown = neutral
  if (years <= 0) return 0;
  return Math.min(100, Math.round(years * 5));
}

/**
 * Sector score: Technology sector growth potential.
 * Uses a lookup table for common sectors.
 */
function scoreSector(input: ValuationInput): number {
  const sector = input.techSector?.toLowerCase();
  if (!sector) return 50; // unknown = neutral

  const sectorScores: Record<string, number> = {
    "ai": 90, "artificial intelligence": 90, "machine learning": 90,
    "biotech": 85, "biotechnology": 85, "pharmaceuticals": 80,
    "semiconductor": 80, "quantum computing": 85,
    "clean energy": 80, "renewable energy": 80,
    "cybersecurity": 75, "fintech": 70,
    "robotics": 75, "iot": 65, "internet of things": 65,
    "telecom": 55, "telecommunications": 55,
    "manufacturing": 45, "agriculture": 50,
    "consumer electronics": 50, "automotive": 55,
  };

  // Check for partial matches
  for (const [key, score] of Object.entries(sectorScores)) {
    if (sector.includes(key) || key.includes(sector)) return score;
  }

  return 50; // unrecognized sector = neutral
}

function generateNotes(scores: ValuationSubScores): string {
  const notes: string[] = [];

  if (scores.citationScore >= 70) notes.push("Strong citation profile indicates high market relevance.");
  if (scores.citationScore < 30) notes.push("Low citation count; patent may have limited market traction.");
  if (scores.claimsScore >= 70) notes.push("Broad claim coverage provides strong protection.");
  if (scores.remainingLife < 25) notes.push("Limited remaining patent life may reduce value.");
  if (scores.sectorScore >= 75) notes.push("Technology sector shows strong growth potential.");

  return notes.join(" ") || "Standard valuation with no exceptional factors.";
}
