import type { AuthenticatedUser } from '../../auth/auth.types';

export type RequestWithContext = {
  method?: string;
  originalUrl?: string;
  url?: string;
  ip?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
  requestId?: string;
  user?: AuthenticatedUser;
};

export function getRequestPath(request: RequestWithContext): string {
  return request.originalUrl ?? request.url ?? 'unknown';
}

export function getRequestId(request: RequestWithContext): string {
  return request.requestId ?? 'unknown';
}

export function getRequestMethod(request: RequestWithContext): string {
  return request.method ?? 'UNKNOWN';
}
