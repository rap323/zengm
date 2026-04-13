import type { PatentStatus, PatentType } from "./patent";

export interface SearchFilters {
  query?: string;
  cpcCodes?: string[];
  jurisdiction?: string[];
  priceMin?: number;
  priceMax?: number;
  status?: PatentStatus[];
  patentType?: PatentType[];
  filingDateFrom?: string;
  filingDateTo?: string;
  expiryDateFrom?: string;
  expiryDateTo?: string;
  tags?: string[];
  sortBy?: "relevance" | "price_asc" | "price_desc" | "date_newest" | "date_oldest" | "valuation";
  page?: number;
  pageSize?: number;
}

export interface SearchResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  facets?: {
    jurisdictions: { value: string; count: number }[];
    cpcCodes: { value: string; count: number }[];
    patentTypes: { value: string; count: number }[];
    priceRanges: { min: number; max: number; count: number }[];
  };
}

export interface SavedSearchInput {
  name: string;
  filters: SearchFilters;
  alertEnabled?: boolean;
}
