export interface SessionContext {
  userAgent?: string | null;
  ipAddress?: string | null;
}

export interface CreateSessionData {
  userId: string;
  tokenId: string;

  createdAt: string;
  expiresAt: string;
  lastUsedAt: string;

  userAgent: string | null;
  ipAddress: string | null;

  rotatedFrom: string | null;
}

export interface SessionData extends CreateSessionData {
  revokedAt?: string | null;
}

export interface SessionSummary {
  tokenId: string;

  createdAt: string | null;
  expiresAt: string | null;
  lastUsedAt: string | null;

  userAgent: string | null;
  ipAddress: string | null;

  rotatedFrom: string | null;

  isCurrent: boolean;
}
