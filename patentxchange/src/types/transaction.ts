export type TransactionType = "SALE" | "LICENSE" | "EQUITY_SWAP";

export type TransactionStatus =
  | "OFFER_PENDING"
  | "COUNTER_OFFERED"
  | "ACCEPTED"
  | "ESCROWED"
  | "PAYMENT_RECEIVED"
  | "TRANSFER_PENDING"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED"
  | "DISPUTED";

export interface TransactionDetail {
  id: string;
  type: TransactionType;
  status: TransactionStatus;
  patentId: string;
  patentTitle: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  offerPrice: string;
  counterPrice?: string | null;
  finalPrice?: string | null;
  licenseTerms?: Record<string, unknown> | null;
  contractUrl?: string | null;
  offeredAt: Date;
  respondedAt?: Date | null;
  escrowedAt?: Date | null;
  completedAt?: Date | null;
  statusHistory: {
    fromStatus: TransactionStatus;
    toStatus: TransactionStatus;
    note?: string | null;
    changedAt: Date;
  }[];
}

export interface CreateOfferInput {
  patentId: string;
  type: TransactionType;
  offerPrice: number;
  licenseTerms?: Record<string, unknown>;
  message?: string;
}

export interface CounterOfferInput {
  counterPrice: number;
  licenseTerms?: Record<string, unknown>;
  message?: string;
}

/** Valid state transitions for the transaction state machine */
export type TransactionStatusTransition = {
  from: TransactionStatus;
  to: TransactionStatus;
  allowedRoles: ("buyer" | "seller" | "admin")[];
};
