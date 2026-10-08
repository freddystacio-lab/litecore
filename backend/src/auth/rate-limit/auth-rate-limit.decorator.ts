import { SetMetadata, UseGuards, applyDecorators } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { AuthRateLimitGuard } from './auth-rate-limit.guard';
import {
  AUTH_RATE_LIMIT_OPTIONS_KEY,
  AuthRateLimitOptions,
} from './auth-rate-limit.types';

export function AuthRateLimit(options: AuthRateLimitOptions) {
  return applyDecorators(
    SetMetadata(AUTH_RATE_LIMIT_OPTIONS_KEY, options),
    UseGuards(AuthRateLimitGuard),
    ApiResponse({
      status: 429,
      description: 'Rate limit exceeded.',
    }),
  );
}

