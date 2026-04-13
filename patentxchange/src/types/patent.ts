export type PatentStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "ACTIVE"
  | "UNDER_OFFER"
  | "SOLD"
  | "EXPIRED"
  | "WITHDRAWN";

export type PatentType = "UTILITY" | "DESIGN" | "PLANT" | "PROVISIONAL";

export interface PatentListItem {
  id: string;
  title: string;
  abstract: string;
  patentNumber?: string | null;
  jurisdiction: string;
  status: PatentStatus;
  patentType: PatentType;
  askingPrice?: string | null;
  filingDate?: Date | null;
  expiryDate?: Date | null;
  ownerName: string;
  tags: string[];
  cpcCodes: string[];
  viewCount: number;
  valuationScore?: number | null;
  createdAt: Date;
}

export interface PatentDetail extends PatentListItem {
  description?: string | null;
  grantDate?: Date | null;
  licenseTerms?: Record<string, unknown> | null;
  verified: boolean;
  ownerId: string;
  claims: PatentClaimInput[];
  documents: {
    id: string;
    fileName: string;
    fileUrl: string;
    fileSize: number;
    mimeType: string;
    docType: string;
    uploadedAt: Date;
  }[];
}

export interface CreatePatentInput {
  title: string;
  abstract: string;
  description?: string;
  patentNumber?: string;
  filingDate?: string;
  grantDate?: string;
  expiryDate?: string;
  jurisdiction?: string;
  patentType?: PatentType;
  askingPrice?: number;
  licenseTerms?: Record<string, unknown>;
  tags?: string[];
  cpcCodes?: { code: string; isPrimary?: boolean }[];
  claims?: PatentClaimInput[];
}

export interface UpdatePatentInput extends Partial<CreatePatentInput> {
  status?: PatentStatus;
}

export interface PatentClaimInput {
  claimNumber: number;
  claimText: string;
  isIndependent?: boolean;
}
