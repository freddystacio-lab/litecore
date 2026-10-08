import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';
import { ApiSuccessResponse } from '../http/api-response.types';
import {
  RequestWithContext,
  getRequestId,
  getRequestMethod,
  getRequestPath,
} from '../http/request-context.types';

@Injectable()
export class ResponseEnvelopeInterceptor implements NestInterceptor {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiSuccessResponse<unknown>> {
    const request = context.switchToHttp().getRequest<RequestWithContext>();

    return next.handle().pipe(
      map((data: unknown) => ({
        success: true,
        data: data ?? null,
        meta: {
          timestamp: new Date().toISOString(),
          path: getRequestPath(request),
          method: getRequestMethod(request),
          requestId: getRequestId(request),
        },
      })),
    );
  }
}

