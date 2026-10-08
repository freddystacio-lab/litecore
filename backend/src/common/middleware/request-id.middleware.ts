import { randomUUID } from 'crypto';
import { RequestWithContext } from '../http/request-context.types';

type ResponseWithHeaders = {
  setHeader: (name: string, value: string) => void;
};

type NextFunction = () => void;

function getIncomingRequestId(
  value: string | string[] | undefined,
): string | undefined {
  const requestId = Array.isArray(value) ? value[0] : value;

  if (!requestId) {
    return undefined;
  }

  const isSafeRequestId = /^[a-zA-Z0-9._:-]{1,128}$/.test(requestId);
  return isSafeRequestId ? requestId : undefined;
}

export function requestIdMiddleware(
  request: RequestWithContext,
  response: ResponseWithHeaders,
  next: NextFunction,
) {
  const requestId =
    getIncomingRequestId(request.headers?.['x-request-id']) ?? randomUUID();

  request.requestId = requestId;
  response.setHeader('x-request-id', requestId);

  next();
}

