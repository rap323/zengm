export interface ValuationSubScores {
  citationScore: number;   // 0-100: based on forward/backward citation count
  claimsScore: number;     // 0-100: breadth and number of independent claims
  marketScore: number;     // 0-100: comparable transactions in the sector
  remainingLife: number;   // 0-100: years until expiry, normalized
  sectorScore: number;     // 0-100: growth potential of the technology sector
}

export interface ValuationResult {
  id: string;
  patentId: string;
  overallScore: number;    // 0-100 weighted composite
  methodology: string;
  subScores: ValuationSubScores;
  citationCount: number;
  marketComps?: {
    patentNumber: string;
    salePrice: number;
    date: string;
    similarity: number;
  }[];
  notes?: string;
  generatedAt: Date;
}

export interface ValuationInput {
  patentId: string;
  citationCount?: number;
  forwardCitations?: number;
  backwardCitations?: number;
  independentClaimsCount?: number;
  totalClaimsCount?: number;
  remainingYears?: number;
  techSector?: string;
  comparableTransactions?: {
    price: number;
    similarity: number;
  }[];
}
