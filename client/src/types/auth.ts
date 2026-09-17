export type Role = "customer" | "designer" | "admin" | "super_admin";

export type AuthProvider = "local" | "google" | "facebook";

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
  avatarUrl: string | null;
  isEmailVerified: boolean;
}

export interface AuthSession {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: "Bearer";
}

export interface UserProfile extends AuthUser {
  fullName: string;
  phone: string | null;
  provider: AuthProvider;
  gender: "male" | "female" | "other" | "undisclosed";
  dateOfBirth: string | null;
  isPhoneVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface DeviceSession {
  tokenId: string;
  createdAt: string;
  expiresAt: string;
  lastUsedAt: string;
  userAgent: string | null;
  ipAddress: string | null;
  isCurrent: boolean;
}
