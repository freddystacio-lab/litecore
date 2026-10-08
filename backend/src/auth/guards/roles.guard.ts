import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SystemEventCategory, SystemEventSeverity } from '@prisma/client';
import { AppConfig, appConfig } from '../../config/app.config';
import {
  RequestWithContext,
  getRequestId,
  getRequestMethod,
  getRequestPath,
} from '../../common/http/request-context.types';
import { SystemEventsService } from '../../system-events/system-events.service';
import { AuthRole } from '../auth.types';
import { IS_PUBLIC_ROUTE_KEY } from '../decorators/public.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly systemEvents: SystemEventsService,
    @Inject(appConfig.KEY)
    private readonly config: AppConfig,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    if (this.isPublicRoute(context) || !this.config.auth.enabled) {
      return true;
    }

    const requiredRoles = this.getRequiredRoles(context);

    if (requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithContext>();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException({
        code: 'AUTH_TOKEN_REQUIRED',
        message: 'Authentication token is required.',
      });
    }

    if (requiredRoles.includes(user.role)) {
      return true;
    }

    void this.recordRoleDenied(request, requiredRoles);

    throw new ForbiddenException({
      code: 'AUTH_ROLE_DENIED',
      message: 'User role is not allowed to perform this action.',
    });
  }

  private getRequiredRoles(context: ExecutionContext): AuthRole[] {
    return (
      this.reflector.getAllAndOverride<AuthRole[]>(ROLES_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? []
    );
  }

  private isPublicRoute(context: ExecutionContext): boolean {
    return this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_ROUTE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]) === true;
  }

  private async recordRoleDenied(
    request: RequestWithContext,
    requiredRoles: AuthRole[],
  ): Promise<void> {
    const path = getRequestPath(request);

    await this.systemEvents.record({
      category: SystemEventCategory.SECURITY,
      severity: SystemEventSeverity.WARNING,
      action: 'auth.role_denied',
      message: 'User role denied by route policy.',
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
        requiredRoles,
        userRole: request.user?.role,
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
