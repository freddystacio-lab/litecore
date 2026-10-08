import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Prisma, SystemEventCategory, SystemEventSeverity } from '@prisma/client';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AppConfig, appConfig } from '../../config/app.config';
import { PrismaService } from '../../prisma/prisma.service';
import { SystemEventsService } from '../../system-events/system-events.service';
import { AuthenticatedUser, JwtPayload } from '../auth.types';

const jwtUserSelect = {
  id: true,
  email: true,
  role: true,
  active: true,
} satisfies Prisma.UserSelect;

type JwtUser = Prisma.UserGetPayload<{
  select: typeof jwtUserSelect;
}>;

type JwtPayloadWithSession = JwtPayload & {
  jti: string;
  exp: number;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemEvents: SystemEventsService,
    @Inject(appConfig.KEY)
    config: AppConfig,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.jwt.secret,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    if (!this.hasRequiredSessionClaims(payload)) {
      await this.recordInvalidClaims(payload);
      this.throwInvalidAccessToken();
    }

    const user = await this.findActiveUser(payload.sub);

    if (!user || user.email !== payload.email || user.role !== payload.role) {
      await this.recordInvalidSubject(payload);
      this.throwInvalidAccessToken();
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      accessTokenJti: payload.jti,
      accessTokenExpiresAt: new Date(payload.exp * 1000),
    };
  }

  private hasRequiredSessionClaims(
    payload: JwtPayload,
  ): payload is JwtPayloadWithSession {
    return (
      typeof payload.sub === 'string' &&
      payload.sub.trim() !== '' &&
      typeof payload.email === 'string' &&
      payload.email.trim() !== '' &&
      typeof payload.jti === 'string' &&
      payload.jti.trim() !== '' &&
      typeof payload.exp === 'number' &&
      Number.isFinite(payload.exp)
    );
  }

  private findActiveUser(userId: string): Promise<JwtUser | null> {
    return this.prisma.user.findFirst({
      where: {
        id: userId,
        active: true,
      },
      select: jwtUserSelect,
    });
  }

  private async recordInvalidSubject(payload: JwtPayload): Promise<void> {
    await this.systemEvents.record({
      category: SystemEventCategory.SECURITY,
      severity: SystemEventSeverity.WARNING,
      action: 'auth.token_subject_invalid',
      message: 'JWT subject did not match an active user.',
      entityType: 'User',
      entityId: payload.sub,
      layer: 'auth',
      module: 'auth',
      metadata: {
        email: payload.email,
        role: payload.role,
      },
    });
  }

  private async recordInvalidClaims(payload: JwtPayload): Promise<void> {
    await this.systemEvents.record({
      category: SystemEventCategory.SECURITY,
      severity: SystemEventSeverity.WARNING,
      action: 'auth.token_claims_invalid',
      message: 'JWT did not include required session claims.',
      layer: 'auth',
      module: 'auth',
      metadata: {
        reason: 'missing_required_claims',
        hasSubject: typeof payload.sub === 'string' && payload.sub !== '',
        hasEmail: typeof payload.email === 'string' && payload.email !== '',
        hasJti: typeof payload.jti === 'string' && payload.jti !== '',
        hasExp: typeof payload.exp === 'number',
      },
    });
  }

  private throwInvalidAccessToken(): never {
    throw new UnauthorizedException({
      code: 'AUTH_INVALID_TOKEN',
      message: 'Invalid or expired access token.',
    });
  }
}
