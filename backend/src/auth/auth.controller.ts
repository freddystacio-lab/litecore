import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  RequestWithContext,
  getRequestId,
  getRequestMethod,
  getRequestPath,
} from '../common/http/request-context.types';
import { SystemEventContext } from '../system-events/system-events.types';
import { AuthService } from './auth.service';
import { Public } from './decorators/public.decorator';
import { LoginDto } from './dto/login.dto';
import { LoginResponseDto } from './dto/login-response.dto';
import { LogoutResponseDto } from './dto/logout-response.dto';
import { PasswordResetConfirmDto } from './dto/password-reset-confirm.dto';
import { PasswordResetRequestDto } from './dto/password-reset-request.dto';
import {
  PasswordResetConfirmResponseDto,
  PasswordResetRequestResponseDto,
} from './dto/password-reset-response.dto';
import { AuthRateLimit } from './rate-limit/auth-rate-limit.decorator';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @Public()
  @AuthRateLimit({ keyType: 'email' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Login with email and password',
  })
  @ApiOkResponse({
    description: 'Returns a JWT bearer token and public user data.',
    type: LoginResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid login payload.',
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid email or password.',
  })
  login(@Body() input: LoginDto, @Req() request: RequestWithContext) {
    return this.authService.login(input, this.toEventContext(request));
  }

  @Post('logout')
  @AuthRateLimit({ keyType: 'ip' })
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('jwt')
  @ApiOperation({
    summary: 'Logout the current session',
    description:
      'Revokes the current JWT access token when authentication is enabled.',
  })
  @ApiOkResponse({
    description: 'Current access token revoked.',
    type: LogoutResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Missing, invalid, expired or revoked access token.',
  })
  logout(@Req() request: RequestWithContext) {
    return this.authService.logout(request.user, this.toAuthHttpContext(request));
  }

  @Post('password-reset/request')
  @Public()
  @AuthRateLimit({ keyType: 'email' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Request a password reset',
    description:
      'Public endpoint. The response does not reveal whether the email exists.',
  })
  @ApiOkResponse({
    description:
      'Generic password reset response. Development/test may include devResetToken.',
    type: PasswordResetRequestResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid password reset request payload.',
  })
  requestPasswordReset(
    @Body() input: PasswordResetRequestDto,
    @Req() request: RequestWithContext,
  ) {
    return this.authService.requestPasswordReset(
      input,
      this.toEventContext(request),
    );
  }

  @Post('password-reset/confirm')
  @Public()
  @AuthRateLimit({ keyType: 'ip' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Confirm a password reset',
    description:
      'Public endpoint. Validates the reset token and stores only a new Argon2 password hash.',
  })
  @ApiOkResponse({
    description: 'Password reset completed.',
    type: PasswordResetConfirmResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid password reset confirmation payload.',
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid, expired or already used password reset token.',
  })
  confirmPasswordReset(
    @Body() input: PasswordResetConfirmDto,
    @Req() request: RequestWithContext,
  ) {
    return this.authService.confirmPasswordReset(
      input,
      this.toEventContext(request),
    );
  }

  private toEventContext(request: RequestWithContext): SystemEventContext {
    return {
      requestId: getRequestId(request),
      ipAddress: request.ip,
      userAgent: this.getHeader(request, 'user-agent'),
    };
  }

  private toAuthHttpContext(request: RequestWithContext): SystemEventContext & {
    path: string;
    method: string;
  } {
    return {
      ...this.toEventContext(request),
      path: getRequestPath(request),
      method: getRequestMethod(request),
    };
  }

  private getHeader(
    request: RequestWithContext,
    name: string,
  ): string | undefined {
    const value = request.headers?.[name];
    return Array.isArray(value) ? value[0] : value;
  }
}
