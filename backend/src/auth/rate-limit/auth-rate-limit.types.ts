export const AUTH_RATE_LIMIT_OPTIONS_KEY = 'authRateLimitOptions';

export type AuthRateLimitKeyType = 'email' | 'ip';

export type AuthRateLimitOptions = {
  keyType: AuthRateLimitKeyType;
};

export type AuthRateLimitDecision = {
  allowed: boolean;
  keyType: AuthRateLimitKeyType;
  limit: number;
  windowSeconds: number;
  attemptCount: number;
  retryAfterSeconds: number;
};
