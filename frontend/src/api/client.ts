const rawApiBaseUrl =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

export const API_BASE_URL = rawApiBaseUrl.replace(/\/$/, '');
export const SESSION_EXPIRED_EVENT = 'vetlite:session-expired';

export type ApiMeta = {
  timestamp: string;
  path: string;
  method: string;
  requestId: string;
};

export type ApiSuccessResponse<T> = {
  success: true;
  data: T;
  meta: ApiMeta;
};

export type ApiErrorPayload = {
  code: string;
  message: string;
  details?: unknown;
};

export type ApiErrorResponse = {
  success: false;
  error: ApiErrorPayload;
  meta?: ApiMeta;
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly meta?: ApiMeta;

  constructor(status: number, payload: ApiErrorPayload, meta?: ApiMeta) {
    super(payload.message);
    this.name = 'ApiError';
    this.status = status;
    this.code = payload.code;
    this.details = payload.details;
    this.meta = meta;
  }
}

type ApiFetchOptions = {
  body?: unknown;
  headers?: HeadersInit;
  method?: string;
  signal?: AbortSignal;
  token?: string;
};

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  const isFormDataBody =
    typeof FormData !== 'undefined' && options.body instanceof FormData;

  if (options.body !== undefined && !isFormDataBody) {
    headers.set('Content-Type', 'application/json');
  }

  if (options.token) {
    headers.set('Authorization', `Bearer ${options.token}`);
  }

  const requestBody: BodyInit | undefined =
    options.body === undefined
      ? undefined
      : isFormDataBody
        ? (options.body as FormData)
        : JSON.stringify(options.body);

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      body: requestBody,
      headers,
      method: options.method ?? 'GET',
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }

    throw new ApiError(0, {
      code: 'API_UNAVAILABLE',
      message: 'No fue posible conectar con la API.',
    });
  }

  const payload = (await response.json().catch(() => null)) as
    | ApiSuccessResponse<T>
    | ApiErrorResponse
    | null;

  if (!response.ok || payload?.success === false || !payload) {
    if (response.status === 401 && options.token) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }

    const errorPayload =
      payload && 'error' in payload
        ? payload.error
        : {
            code: response.statusText || 'REQUEST_FAILED',
            message: 'The API request failed.',
          };

    throw new ApiError(
      response.status,
      errorPayload,
      payload && 'meta' in payload ? payload.meta : undefined,
    );
  }

  return payload.data;
}
