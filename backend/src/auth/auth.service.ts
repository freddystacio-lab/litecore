import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  Prisma,
  SystemEventCategory,
  SystemEventSeverity,
} from '@prisma/client';
import { createHash, randomBytes, randomUUID } from 'crypto';
import * as argon2 from 'argon2';
import { AppConfig, appConfig } from '../config/app.config';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventsService } from '../system-events/system-events.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { AuthenticatedUser, JwtPayload } from './auth.types';
import { LoginDto } from './dto/login.dto';
import { LoginResponseDto } from './dto/login-response.dto';
import { LogoutResponseDto } from './dto/logout-response.dto';
import { PasswordResetConfirmDto } from './dto/password-reset-confirm.dto';
import { PasswordResetRequestDto } from './dto/password-reset-request.dto';
import {
  PasswordResetConfirmResponseDto,
  PasswordResetRequestResponseDto,
} from './dto/password-reset-response.dto';

const authUserSelect = {
  id: true,
  name: true,
  email: true,
  passwordHash: true,
  role: true,
  active: true,
  lastLoginAt: true,
} satisfies Prisma.UserSelect;

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  lastLoginAt: true,
} satisfies Prisma.UserSelect;

const passwordResetUserSelect = {
  id: true,
  email: true,
  active: true,
} satisfies Prisma.UserSelect;

const passwordResetTokenSelect = {
  id: true,
  userId: true,
  expiresAt: true,
  usedAt: true,
  user: {
    select: passwordResetUserSelect,
  },
} satisfies Prisma.PasswordResetTokenSelect;

const PASSWORD_RESET_TOKEN_BYTES = 32;
const PASSWORD_RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
const PASSWORD_RESET_REQUEST_MESSAGE =
  'If the email exists and is active, password reset instructions will be available.';
const PASSWORD_RESET_COMPLETED_MESSAGE = 'Password has been reset.';
const LOGOUT_MESSAGE = 'Logged out.';

type AuthUser = Prisma.UserGetPayload<{
  select: typeof authUserSelect;
}>;

type PublicUser = Prisma.UserGetPayload<{
  select: typeof publicUserSelect;
}>;

type PasswordResetUser = Prisma.UserGetPayload<{
  select: typeof passwordResetUserSelect;
}>;

type PasswordResetTokenRecord = Prisma.PasswordResetTokenGetPayload<{
  select: typeof passwordResetTokenSelect;
}>;

type PasswordResetFailureReason =
  | 'invalid_token'
  | 'expired_token'
  | 'token_already_used'
  | 'inactive_user'
  | 'token_unavailable';

type AuthLogoutReason = 'access_token_revoked' | 'auth_disabled';

type AuthHttpContext = SystemEventContext & {
  path?: string;
  method?: string;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly systemEvents: SystemEventsService,
    @Inject(appConfig.KEY)
    private readonly config: AppConfig,
  ) {}

  async login(
    input: LoginDto,
    context?: SystemEventContext,
  ): Promise<LoginResponseDto> {
    const user = await this.findUserByEmail(input.email);
    const passwordMatches =
      user?.active === true
        ? await this.verifyPassword(user.passwordHash, input.password)
        : false;

    if (!user || !user.active || !passwordMatches) {
      await this.recordLoginFailed(input.email, user, context);
      throw new UnauthorizedException({
        code: 'AUTH_INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      });
    }

    const loggedInUser = await this.prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        lastLoginAt: new Date(),
      },
      select: publicUserSelect,
    });

    const accessTokenJti = randomUUID();
    const accessToken = await this.jwtService.signAsync({
      sub: loggedInUser.id,
      email: loggedInUser.email,
      role: loggedInUser.role,
      jti: accessTokenJti,
    } satisfies JwtPayload);

    await this.recordLoginSuccess(loggedInUser, context);

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: this.config.jwt.expiresIn,
      user: loggedInUser,
    };
  }

  async logout(
    user: AuthenticatedUser | undefined,
    context?: AuthHttpContext,
  ): Promise<LogoutResponseDto> {
    if (!this.config.auth.enabled) {
      await this.recordLogout(user, 'auth_disabled', context);
      return {
        message: LOGOUT_MESSAGE,
      };
    }

    if (!user) {
      throw new UnauthorizedException({
        code: 'AUTH_TOKEN_REQUIRED',
        message: 'Authentication token is required.',
      });
    }

    await this.revokeAccessToken(user);
    await this.recordLogout(user, 'access_token_revoked', context);

    return {
      message: LOGOUT_MESSAGE,
    };
  }

  async isAccessTokenRevoked(accessTokenJti: string): Promise<boolean> {
    const revokedToken = await this.prisma.authRevokedToken.findUnique({
      where: {
        jtiHash: this.hashAccessTokenJti(accessTokenJti),
      },
      select: {
        expiresAt: true,
      },
    });

    return revokedToken !== null && revokedToken.expiresAt > new Date();
  }

  async requestPasswordReset(
    input: PasswordResetRequestDto,
    context?: SystemEventContext,
  ): Promise<PasswordResetRequestResponseDto> {
    const user = await this.findPasswordResetUserByEmail(input.email);
    const shouldCreateToken = user?.active === true;
    let devResetToken: string | undefined;

    if (shouldCreateToken) {
      devResetToken = await this.createPasswordResetToken(user.id);
    }

    await this.recordPasswordResetRequested(
      input.email,
      user,
      shouldCreateToken ? 'token_created' : 'not_found_or_inactive',
      context,
    );

    return {
      message: PASSWORD_RESET_REQUEST_MESSAGE,
      ...(this.shouldExposeDevResetToken() && devResetToken
        ? { devResetToken }
        : {}),
    };
  }

  async confirmPasswordReset(
    input: PasswordResetConfirmDto,
    context?: SystemEventContext,
  ): Promise<PasswordResetConfirmResponseDto> {
    const tokenHash = this.hashPasswordResetToken(input.token);
    const resetToken = await this.findPasswordResetToken(tokenHash);
    const now = new Date();

    if (!resetToken) {
      await this.recordPasswordResetFailed('invalid_token', undefined, context);
      this.throwInvalidPasswordResetToken();
    }

    if (resetToken.usedAt) {
      await this.recordPasswordResetFailed(
        'token_already_used',
        resetToken,
        context,
      );
      this.throwInvalidPasswordResetToken();
    }

    if (resetToken.expiresAt <= now) {
      await this.recordPasswordResetFailed('expired_token', resetToken, context);
      this.throwInvalidPasswordResetToken();
    }

    if (!resetToken.user.active) {
      await this.recordPasswordResetFailed('inactive_user', resetToken, context);
      this.throwInvalidPasswordResetToken();
    }

    const passwordHash = await argon2.hash(input.newPassword, {
      type: argon2.argon2id,
    });
    const transactionResult = await this.completePasswordReset(
      resetToken,
      passwordHash,
    );

    if (transactionResult !== 'completed') {
      await this.recordPasswordResetFailed(
        transactionResult,
        resetToken,
        context,
      );
      this.throwInvalidPasswordResetToken();
    }

    await this.recordPasswordResetCompleted(resetToken, context);

    return {
      message: PASSWORD_RESET_COMPLETED_MESSAGE,
    };
  }

  private findUserByEmail(email: string): Promise<AuthUser | null> {
    return this.prisma.user.findUnique({
      where: {
        email,
      },
      select: authUserSelect,
    });
  }

  private findPasswordResetUserByEmail(
    email: string,
  ): Promise<PasswordResetUser | null> {
    return this.prisma.user.findUnique({
      where: {
        email,
      },
      select: passwordResetUserSelect,
    });
  }

  private async createPasswordResetToken(userId: string): Promise<string> {
    const token = randomBytes(PASSWORD_RESET_TOKEN_BYTES).toString('base64url');
    const tokenHash = this.hashPasswordResetToken(token);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + PASSWORD_RESET_TOKEN_TTL_MS);

    await this.prisma.$transaction([
      this.prisma.passwordResetToken.updateMany({
        where: {
          userId,
          usedAt: null,
        },
        data: {
          usedAt: now,
        },
      }),
      this.prisma.passwordResetToken.create({
        data: {
          userId,
          tokenHash,
          expiresAt,
        },
      }),
    ]);

    return token;
  }

  private async revokeAccessToken(user: AuthenticatedUser): Promise<void> {
    const now = new Date();
    const jtiHash = this.hashAccessTokenJti(user.accessTokenJti);

    await this.prisma.authRevokedToken.upsert({
      where: {
        jtiHash,
      },
      create: {
        jtiHash,
        userId: user.id,
        expiresAt: user.accessTokenExpiresAt,
        revokedAt: now,
      },
      update: {
        userId: user.id,
        expiresAt: user.accessTokenExpiresAt,
        revokedAt: now,
      },
    });
  }

  private findPasswordResetToken(
    tokenHash: string,
  ): Promise<PasswordResetTokenRecord | null> {
    return this.prisma.passwordResetToken.findUnique({
      where: {
        tokenHash,
      },
      select: passwordResetTokenSelect,
    });
  }

  private completePasswordReset(
    resetToken: PasswordResetTokenRecord,
    passwordHash: string,
  ): Promise<'completed' | 'inactive_user' | 'token_unavailable'> {
    const completedAt = new Date();

    return this.prisma.$transaction(async (transaction) => {
      const claimedToken = await transaction.passwordResetToken.updateMany({
        where: {
          id: resetToken.id,
          usedAt: null,
          expiresAt: {
            gt: completedAt,
          },
        },
        data: {
          usedAt: completedAt,
        },
      });

      if (claimedToken.count !== 1) {
        return 'token_unavailable';
      }

      const updatedUser = await transaction.user.updateMany({
        where: {
          id: resetToken.userId,
          active: true,
        },
        data: {
          passwordHash,
        },
      });

      if (updatedUser.count !== 1) {
        return 'inactive_user';
      }

      await transaction.passwordResetToken.updateMany({
        where: {
          userId: resetToken.userId,
          usedAt: null,
        },
        data: {
          usedAt: completedAt,
        },
      });

      return 'completed';
    });
  }

  private hashPasswordResetToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private hashAccessTokenJti(jti: string): string {
    return createHash('sha256').update(jti).digest('hex');
  }

  private shouldExposeDevResetToken(): boolean {
    return this.config.env !== 'production';
  }

  private async verifyPassword(
    passwordHash: string,
    password: string,
  ): Promise<boolean> {
    try {
      return await argon2.verify(passwordHash, password);
    } catch {
      return false;
    }
  }

  private async recordLoginSuccess(
    user: PublicUser,
    context?: SystemEventContext,
  ): Promise<void> {
    await this.systemEvents.record({
      category: SystemEventCategory.SECURITY,
      severity: SystemEventSeverity.INFO,
      action: 'auth.login_success',
      message: 'User logged in.',
      actorUserId: user.id,
      entityType: 'User',
      entityId: user.id,
      layer: 'auth',
      module: 'auth',
      context,
      metadata: {
        email: user.email,
        role: user.role,
      },
    });
  }

  private async recordLoginFailed(
    email: string,
    user: AuthUser | null,
    context?: SystemEventContext,
  ): Promise<void> {
    await this.systemEvents.record({
      category: SystemEventCategory.SECURITY,
      severity: SystemEventSeverity.WARNING,
      action: 'auth.login_failed',
      message: 'Login failed.',
      entityType: user ? 'User' : undefined,
      entityId: user?.id,
      layer: 'auth',
      module: 'auth',
      context,
      metadata: {
        email,
        userFound: Boolean(user),
        activeUser: user?.active === true,
      },
    });
  }

  private async recordLogout(
    user: AuthenticatedUser | undefined,
    reason: AuthLogoutReason,
    context?: AuthHttpContext,
  ): Promise<void> {
    await this.systemEvents.record({
      category: SystemEventCategory.SECURITY,
      severity: SystemEventSeverity.INFO,
      action: 'auth.logout',
      message: 'User logged out.',
      actorUserId: user?.id,
      entityType: user ? 'User' : undefined,
      entityId: user?.id,
      layer: 'auth',
      module: 'auth',
      context,
      metadata: {
        reason,
        ...(context?.path ? { path: context.path } : {}),
        ...(context?.method ? { method: context.method } : {}),
      },
    });
  }

  private async recordPasswordResetRequested(
    emailNormalized: string,
    user: PasswordResetUser | null,
    reason: 'token_created' | 'not_found_or_inactive',
    context?: SystemEventContext,
  ): Promise<void> {
    await this.systemEvents.record({
      category: SystemEventCategory.SECURITY,
      severity: SystemEventSeverity.INFO,
      action: 'auth.password_reset_requested',
      message: 'Password reset requested.',
      entityType: user ? 'User' : undefined,
      entityId: user?.id,
      layer: 'auth',
      module: 'auth',
      context,
      metadata: {
        reason,
        emailNormalized,
      },
    });
  }

  private async recordPasswordResetCompleted(
    resetToken: PasswordResetTokenRecord,
    context?: SystemEventContext,
  ): Promise<void> {
    await this.systemEvents.record({
      category: SystemEventCategory.SECURITY,
      severity: SystemEventSeverity.INFO,
      action: 'auth.password_reset_completed',
      message: 'Password reset completed.',
      actorUserId: resetToken.userId,
      entityType: 'User',
      entityId: resetToken.userId,
      layer: 'auth',
      module: 'auth',
      context,
      metadata: {
        reason: 'token_accepted',
        emailNormalized: resetToken.user.email,
      },
    });
  }

  private async recordPasswordResetFailed(
    reason: PasswordResetFailureReason,
    resetToken: PasswordResetTokenRecord | undefined,
    context?: SystemEventContext,
  ): Promise<void> {
    await this.systemEvents.record({
      category: SystemEventCategory.SECURITY,
      severity: SystemEventSeverity.WARNING,
      action: 'auth.password_reset_failed',
      message: 'Password reset confirmation failed.',
      entityType: resetToken ? 'User' : undefined,
      entityId: resetToken?.userId,
      layer: 'auth',
      module: 'auth',
      context,
      metadata: {
        reason,
        ...(resetToken ? { emailNormalized: resetToken.user.email } : {}),
      },
    });
  }

  private throwInvalidPasswordResetToken(): never {
    throw new UnauthorizedException({
      code: 'AUTH_PASSWORD_RESET_TOKEN_INVALID',
      message: 'Invalid or expired password reset token.',
    });
  }
}
