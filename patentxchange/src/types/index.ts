// Re-export all types from domain modules
export type {
  UserRole,
  VerificationStatus,
  UserProfile,
  AuthTokens,
  RegisterInput,
  LoginInput,
} from "./auth";

export type {
  PatentStatus,
  PatentType,
  PatentListItem,
  PatentDetail,
  CreatePatentInput,
  UpdatePatentInput,
  PatentClaimInput,
} from "./patent";

export type {
  TransactionType,
  TransactionStatus,
  TransactionDetail,
  CreateOfferInput,
  CounterOfferInput,
  TransactionStatusTransition,
} from "./transaction";

export type {
  ValuationResult,
  ValuationSubScores,
  ValuationInput,
} from "./valuation";

export type {
  MessageThreadSummary,
  MessageDetail,
  SendMessageInput,
} from "./message";

export type {
  SearchFilters,
  SearchResult,
  SavedSearchInput,
} from "./search";
