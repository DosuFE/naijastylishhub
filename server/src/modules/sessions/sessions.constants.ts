export const SESSION_KEY_PREFIX = 'session';

export const SESSION_TOKEN_KEY_PREFIX = 'session:token';

export const USER_SESSIONS_KEY_PREFIX = 'user:sessions';

// ============================================================
// SESSION KEY
// ============================================================

export const sessionKey = (userId: string, tokenId: string): string => {
  return `${SESSION_KEY_PREFIX}:${userId}:${tokenId}`;
};

// ============================================================
// TOKEN INDEX KEY
// ============================================================

export const sessionTokenKey = (tokenId: string): string => {
  return `${SESSION_TOKEN_KEY_PREFIX}:${tokenId}`;
};

// ============================================================
// USER SESSION INDEX KEY
// ============================================================

export const userSessionsKey = (userId: string): string => {
  return `${USER_SESSIONS_KEY_PREFIX}:${userId}`;
};
