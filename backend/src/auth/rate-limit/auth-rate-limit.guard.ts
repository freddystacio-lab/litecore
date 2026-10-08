import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SystemEventCategory, SystemEventSeverity } from '@prisma/client';
import {
  RequestWithContext,
  getRequestId,
  getRequestMethod,
  getRequestPath,
} from '../../common/http/request-context.types';
import { AppConfig, appConfig } from '../../config/app.config';
import { SystemEventsService } from '../../system-events/system-events.service';
import { AuthRateLimitService } from './auth-rate-limit.service';
import {
  AUTH_RATE_LIMIT_OPTIONS_KEY,
  AuthRateLimitKeyType,
  AuthRateLimitOptions,
} from './auth-rate-limit.types';

type ResponseWithHeaders = {
  setHeader?: (name: string, value: string) => void;
};

@Injectable()
export class AuthRateLimitGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly rateLimitService: AuthRateLimitService,
    private readonly systemEvents: SystemEventsService,
    @Inject(appConfig.KEY)
    private readonly config: AppConfig,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const options = this.getRateLimitOptions(context);

    if (!options || !this.config.rateLimit.enabled) {
      return true;
    }

    const http = context.switchToHttp();
    const request = http.getRequest<RequestWithContext>();
    const response = http.getResponse<ResponseWithHeaders>();
    const path = getRequestPath(request).split('?')[0] ?? 'unknown';
    const method = getRequestMethod(request);
    const resolvedKey = this.resolveKey(request, options.keyType);
    const decision = this.rateLimitService.consume({
      scope: `${method}:${path}`,
      keyType: resolvedKey.keyType,
      keyValue: resolvedKey.keyValue,
      limit: this.config.rateLimit.authMaxAttempts,
      windowSeconds: this.config.rateLimit.windowSeconds,
    });

    if (decision.allowed) {
      return true;
    }

    response.setHeader?.(
      'Retry-After',
      decision.retryAfterSeconds.toString(),
    );
    await this.recordRateLimitExceeded(request, decision);

    throw new HttpException(
      {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please try again later.',
        details: {
          retryAfterSeconds: decision.retryAfterSeconds,
          limit: decision.limit,
          windowSeconds: decision.windowSeconds,
        },
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }

  private getRateLimitOptions(
    context: ExecutionContext,
  ): AuthRateLimitOptions | undefined {
    return this.reflector.getAllAndOverride<AuthRateLimitOptions>(
      AUTH_RATE_LIMIT_OPTIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
  }

  private resolveKey(
    request: RequestWithContext,
    preferredKeyType: AuthRateLimitKeyType,
  ): {
    keyType: AuthRateLimitKeyType;
    keyValue: string;
  } {
    if (preferredKeyType === 'email') {
      const email = this.getBodyStringValue(request, 'email')
        ?.trim()
        .toLowerCase();

      if (email) {
        return {
          keyType: 'email',
          keyValue: email,
        };
      }
    }

    return {
      keyType: 'ip',
      keyValue: this.getClientIp(request),
    };
  }

  private getBodyStringValue(
    request: RequestWithContext,
    field: string,
  ): string | undefined {
    if (!request.body || typeof request.body !== 'object') {
      return undefined;
    }

    const value = (request.body as Record<string, unknown>)[field];
    return typeof value === 'string' ? value : undefined;
  }

  private getClientIp(request: RequestWithContext): string {
    const forwardedFor = this.getHeader(request, 'x-forwarded-for')
      ?.split(',')[0]
      ?.trim();

    return forwardedFor || request.ip || 'unknown';
  }

  private async recordRateLimitExceeded(
    request: RequestWithContext,
    decision: {
      keyType: AuthRateLimitKeyType;
      limit: number;
      windowSeconds: number;
      attemptCount: number;
      retryAfterSeconds: number;
    },
  ): Promise<void> {
    const path = getRequestPath(request);

    await this.systemEvents.record({
      category: SystemEventCategory.SECURITY,
      severity: SystemEventSeverity.WARNING,
      action: 'auth.rate_limit_exceeded',
      message: 'Auth rate limit exceeded.',
      actorUserId: request.user?.id,
      entityType: request.user ? 'User' : undefined,
      entityId: request.user?.id,
      layer: 'auth',
      module: 'auth',
      context: {
        requestId: getRequestId(request),
        ipAddress: request.ip,
        userAgent: this.getHeader(request, 'user-agent'),
      },
      metadata: {
        path,
        method: getRequestMethod(request),
        keyType: decision.keyType,
        limit: decision.limit,
        windowSeconds: decision.windowSeconds,
        attemptCount: decision.attemptCount,
        retryAfterSeconds: decision.retryAfterSeconds,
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
}
