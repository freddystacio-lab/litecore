import {
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { SystemEventCategory, SystemEventSeverity } from '@prisma/client';
import { AppConfig, appConfig } from '../../config/app.config';
import {
  RequestWithContext,
  getRequestId,
  getRequestMethod,
  getRequestPath,
} from '../../common/http/request-context.types';
import { SystemEventsService } from '../../system-events/system-events.service';
import { AuthService } from '../auth.service';
import { IS_PUBLIC_ROUTE_KEY } from '../decorators/public.decorator';

type PassportInfo = {
  message?: string;
  name?: string;
};

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(
    private readonly reflector: Reflector,
    private readonly systemEvents: SystemEventsService,
    private readonly authService: AuthService,
    @Inject(appConfig.KEY)
    private readonly config: AppConfig,
  ) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.isPublicRoute(context) || !this.config.auth.enabled) {
      return true;
    }

    const canActivateResult = await super.canActivate(context);
    const request = context.switchToHttp().getRequest<RequestWithContext>();

    if (
      request.user &&
      (await this.authService.isAccessTokenRevoked(
        request.user.accessTokenJti,
      ))
    ) {
      await this.recordRevokedTokenUsed(request);

      throw new UnauthorizedException({
        code: 'AUTH_TOKEN_REVOKED',
        message: 'Access token has been revoked.',
      });
    }

    return canActivateResult as boolean;
  }

  handleRequest<TUser = unknown>(
    error: unknown,
    user: TUser,
    info: PassportInfo | undefined,
    context: ExecutionContext,
  ): TUser {
    if (error || !user) {
      const request = context.switchToHttp().getRequest<RequestWithContext>();
      const reason = this.inferFailureReason(request, info);

      void this.recordAccessDenied(request, reason);

      throw new UnauthorizedException({
        code:
          reason === 'missing_token'
            ? 'AUTH_TOKEN_REQUIRED'
            : 'AUTH_INVALID_TOKEN',
        message:
          reason === 'missing_token'
            ? 'Authentication token is required.'
            : 'Invalid or expired access token.',
      });
    }

    return user;
  }

  private isPublicRoute(context: ExecutionContext): boolean {
    return this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_ROUTE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]) === true;
  }

  private inferFailureReason(
    request: RequestWithContext,
    info: PassportInfo | undefined,
  ): 'missing_token' | 'invalid_token' {
    if (!this.hasBearerAuthorization(request)) {
      return 'missing_token';
    }

    if (info?.name === 'TokenExpiredError') {
      return 'invalid_token';
    }

    return 'invalid_token';
  }

  private hasBearerAuthorization(request: RequestWithContext): boolean {
    const authorizationHeader = this.getHeader(request, 'authorization');
    return (
      authorizationHeader?.trim().toLowerCase().startsWith('bearer ') === true
    );
  }

  private async recordAccessDenied(
    request: RequestWithContext,
    reason: 'missing_token' | 'invalid_token',
  ): Promise<void> {
    await this.systemEvents.record({
      category: SystemEventCategory.SECURITY,
      severity: SystemEventSeverity.WARNING,
      action: 'auth.access_denied',
      message: 'Protected route access denied.',
      layer: 'auth',
      module: this.inferModuleFromPath(getRequestPath(request)),
      context: {
        requestId: getRequestId(request),
        ipAddress: request.ip,
        userAgent: this.getHeader(request, 'user-agent'),
      },
      metadata: {
        path: getRequestPath(request),
        method: getRequestMethod(request),
        reason,
      },
    });
  }

  private async recordRevokedTokenUsed(
    request: RequestWithContext,
  ): Promise<void> {
    const path = getRequestPath(request);

    await this.systemEvents.record({
      category: SystemEventCategory.SECURITY,
      severity: SystemEventSeverity.WARNING,
      action: 'auth.revoked_token_used',
      message: 'Revoked JWT access token was used.',
      actorUserId: request.user?.id,
      entityType: 'User',
      entityId: request.user?.id,
      layer: 'auth',
      module: this.inferModuleFromPath(path),
      context: {
        requestId: getRequestId(request),
        ipAddress: request.ip,
        userAgent: this.getHeader(request, 'user-agent'),
      },
      metadata: {
        path,
        method: getRequestMethod(request),
        reason: 'access_token_revoked',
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

  private inferModuleFromPath(path: string): string {
    return path.split('?')[0]?.split('/').filter(Boolean)[0] ?? 'api';
  }
}
