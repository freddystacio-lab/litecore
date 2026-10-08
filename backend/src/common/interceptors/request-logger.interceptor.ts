import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, catchError, tap, throwError } from 'rxjs';
import {
  RequestWithContext,
  getRequestId,
  getRequestMethod,
  getRequestPath,
} from '../http/request-context.types';

type ResponseWithStatus = {
  statusCode?: number;
};

@Injectable()
export class RequestLoggerInterceptor implements NestInterceptor {
  private readonly logger = new Logger(RequestLoggerInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const startedAt = Date.now();
    const http = context.switchToHttp();
    const request = http.getRequest<RequestWithContext>();
    const response = http.getResponse<ResponseWithStatus>();

    return next.handle().pipe(
      tap(() => {
        this.logger.log(
          this.formatLogLine(
            request,
            response.statusCode ?? 200,
            Date.now() - startedAt,
          ),
        );
      }),
      catchError((error: unknown) => {
        const statusCode =
          error instanceof HttpException ? error.getStatus() : 500;

        this.logger.warn(
          this.formatLogLine(request, statusCode, Date.now() - startedAt),
        );

        return throwError(() => error);
      }),
    );
  }

  private formatLogLine(
    request: RequestWithContext,
    statusCode: number,
    durationMs: number,
  ): string {
    return [
      getRequestMethod(request),
      getRequestPath(request),
      statusCode,
      `${durationMs}ms`,
      `requestId=${getRequestId(request)}`,
    ].join(' ');
  }
}

