export type UserRole = "INVENTOR" | "BUYER" | "BROKER" | "ADMIN";

export type VerificationStatus = "UNVERIFIED" | "PENDING" | "VERIFIED";

export interface UserProfile {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  organization?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  verificationStatus: VerificationStatus;
  emailVerified: boolean;
  createdAt: Date;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface RegisterInput {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  organization?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}
