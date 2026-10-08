import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Prisma, SystemEventCategory, SystemEventSeverity } from '@prisma/client';
import { ApiErrorResponse } from '../http/api-response.types';
import {
  RequestWithContext,
  getRequestId,
  getRequestMethod,
  getRequestPath,
} from '../http/request-context.types';
import { SystemEventsService } from '../../system-events/system-events.service';
import { SystemEventLayer } from '../../system-events/system-events.types';

type ResponseWithJson = {
  status: (statusCode: number) => {
    json: (body: ApiErrorResponse) => void;
  };
};

type NormalizedError = {
  statusCode: number;
  code: string;
  message: string;
  details?: unknown;
};

@Catch()
@Injectable()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  constructor(private readonly systemEvents: SystemEventsService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const request = http.getRequest<RequestWithContext>();
    const response = http.getResponse<ResponseWithJson>();
    const normalizedError = this.normalizeError(exception);

    this.logError(exception, request, normalizedError);
    this.recordServerError(exception, request, normalizedError);

    response.status(normalizedError.statusCode).json({
      success: false,
      error: {
        code: normalizedError.code,
        message: normalizedError.message,
        details: normalizedError.details,
      },
      meta: {
        timestamp: new Date().toISOString(),
        path: getRequestPath(request),
        method: getRequestMethod(request),
        requestId: getRequestId(request),
      },
    });
  }

  private normalizeError(exception: unknown): NormalizedError {
    if (exception instanceof HttpException) {
      return this.normalizeHttpException(exception);
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.normalizePrismaError(exception);
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Unexpected server error.',
    };
  }

  private normalizeHttpException(exception: HttpException): NormalizedError {
    const response = exception.getResponse();
    const statusCode = exception.getStatus();

    if (typeof response === 'string') {
      return {
        statusCode,
        code: this.codeFromStatus(statusCode),
        message: response,
      };
    }

    const responseBody = response as Record<string, unknown>;
    const messageValue = responseBody.message;

    return {
      statusCode,
      code:
        typeof responseBody.code === 'string'
          ? responseBody.code
          : this.codeFromStatus(statusCode),
      message:
        typeof messageValue === 'string'
          ? messageValue
          : exception.message || 'Request failed.',
      details: responseBody.details,
    };
  }

  private normalizePrismaError(
    exception: Prisma.PrismaClientKnownRequestError,
  ): NormalizedError {
    if (exception.code === 'P2002') {
      return {
        statusCode: HttpStatus.CONFLICT,
        code: 'UNIQUE_CONSTRAINT_FAILED',
        message: 'A record with this value already exists.',
      };
    }

    if (exception.code === 'P2025') {
      return {
        statusCode: HttpStatus.NOT_FOUND,
        code: 'RECORD_NOT_FOUND',
        message: 'The requested record was not found.',
      };
    }

    if (exception.code === 'P2003') {
      return {
        statusCode: HttpStatus.CONFLICT,
        code: 'FOREIGN_KEY_CONSTRAINT_FAILED',
        message: 'The request references a record that does not exist.',
      };
    }

    return {
      statusCode: HttpStatus.BAD_REQUEST,
      code: 'DATABASE_REQUEST_FAILED',
      message: 'The database rejected this request.',
    };
  }

  private logError(
    exception: unknown,
    request: RequestWithContext,
    normalizedError: NormalizedError,
  ) {
    const message = [
      getRequestMethod(request),
      getRequestPath(request),
      normalizedError.statusCode,
      normalizedError.code,
      `requestId=${getRequestId(request)}`,
    ].join(' ');

    if (normalizedError.statusCode >= 500) {
      const stack = exception instanceof Error ? exception.stack : undefined;
      this.logger.error(message, stack);
      return;
    }

    this.logger.warn(message);
  }

  private recordServerError(
    exception: unknown,
    request: RequestWithContext,
    normalizedError: NormalizedError,
  ) {
    if (normalizedError.statusCode < 500) {
      return;
    }

    void this.systemEvents.record({
      category: SystemEventCategory.SYSTEM,
      severity: SystemEventSeverity.ERROR,
      action: 'api.error',
      message: normalizedError.message,
      layer: this.inferLayer(exception, normalizedError),
      module: this.inferModuleFromPath(getRequestPath(request)),
      context: {
        requestId: getRequestId(request),
        ipAddress: request.ip,
        userAgent: this.getHeader(request, 'user-agent'),
      },
      metadata: {
        path: getRequestPath(request),
        method: getRequestMethod(request),
        errorName: exception instanceof Error ? exception.name : 'UnknownError',
        errorCode: normalizedError.code,
      },
    });
  }

  private getHeader(
    request: RequestWithContext,
    name: string,
  ): string | undefined {
    const value = request.headers?.[name];
    return Array.isArray(value) ? value[0] : value;
  }

  private inferLayer(
    exception: unknown,
    normalizedError: NormalizedError,
  ): SystemEventLayer {
    if (normalizedError.code === 'VALIDATION_ERROR') {
      return 'validation';
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return 'prisma';
    }

    if (exception instanceof HttpException) {
      return 'http';
    }

    return 'system';
  }

  private inferModuleFromPath(path: string): string {
    return path.split('/').filter(Boolean)[0] ?? 'api';
  }

  private codeFromStatus(statusCode: number): string {
    return HttpStatus[statusCode] ?? 'REQUEST_FAILED';
  }
}
