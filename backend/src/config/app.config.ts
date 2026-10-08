import { ConfigType, registerAs } from '@nestjs/config';

export const appEnvValues = ['development', 'test', 'production'] as const;
export type AppEnv = (typeof appEnvValues)[number];

export const authTwoFactorMethodValues = ['none', 'email', 'totp'] as const;
export type AuthTwoFactorMethod =
  (typeof authTwoFactorMethodValues)[number];

export const captchaProviderValues = ['none', 'turnstile', 'recaptcha'] as const;
export type CaptchaProvider = (typeof captchaProviderValues)[number];

const DEFAULT_CORS_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
];

export const appConfig = registerAs('app', () => {
  const env = readEnum(
    'APP_ENV',
    process.env.APP_ENV,
    appEnvValues,
    'development',
  );
  const authEnabled = readBooleanFlag(
    'AUTH_ENABLED',
    process.env.AUTH_ENABLED,
    false,
  );
  const authRequireTwoFactor = readBooleanFlag(
    'AUTH_REQUIRE_2FA',
    process.env.AUTH_REQUIRE_2FA,
    false,
  );
  const authTwoFactorMethod = readEnum(
    'AUTH_2FA_METHOD',
    process.env.AUTH_2FA_METHOD,
    authTwoFactorMethodValues,
    'none',
  );
  const captchaEnabled = readBooleanFlag(
    'CAPTCHA_ENABLED',
    process.env.CAPTCHA_ENABLED,
    false,
  );
  const captchaProvider = readEnum(
    'CAPTCHA_PROVIDER',
    process.env.CAPTCHA_PROVIDER,
    captchaProviderValues,
    'none',
  );
  const rateLimitEnabled = readBooleanFlag(
    'RATE_LIMIT_ENABLED',
    process.env.RATE_LIMIT_ENABLED,
    true,
  );
  const rateLimitWindowSeconds = readPositiveInteger(
    'RATE_LIMIT_WINDOW_SECONDS',
    process.env.RATE_LIMIT_WINDOW_SECONDS,
    60,
  );
  const rateLimitAuthMaxAttempts = readPositiveInteger(
    'RATE_LIMIT_AUTH_MAX_ATTEMPTS',
    process.env.RATE_LIMIT_AUTH_MAX_ATTEMPTS,
    5,
  );

  assertValidFeatureFlags({
    env,
    authEnabled,
    authRequireTwoFactor,
    authTwoFactorMethod,
    captchaEnabled,
    captchaProvider,
    rateLimitEnabled,
  });

  return {
    env,
    port: readInteger('PORT', process.env.PORT, 3000),
    auth: {
      enabled: authEnabled,
      requireTwoFactor: authRequireTwoFactor,
      twoFactorMethod: authTwoFactorMethod,
    },
    jwt: {
      secret: readJwtSecret(process.env.JWT_SECRET, env),
      expiresIn: readRequiredString(
        'JWT_EXPIRES_IN',
        process.env.JWT_EXPIRES_IN,
        '1h',
      ),
    },
    captcha: {
      enabled: captchaEnabled,
      provider: captchaProvider,
      afterFailedLogins: readInteger(
        'CAPTCHA_AFTER_FAILED_LOGINS',
        process.env.CAPTCHA_AFTER_FAILED_LOGINS,
        5,
      ),
    },
    rateLimit: {
      enabled: rateLimitEnabled,
      windowSeconds: rateLimitWindowSeconds,
      authMaxAttempts: rateLimitAuthMaxAttempts,
    },
    swagger: {
      enabled: readBooleanFlag(
        'SWAGGER_ENABLED',
        process.env.SWAGGER_ENABLED,
        true,
      ),
    },
    cors: {
      origins: readStringList(
        'CORS_ORIGINS',
        process.env.CORS_ORIGINS,
        DEFAULT_CORS_ORIGINS,
      ),
    },
  };
});

export type AppConfig = ConfigType<typeof appConfig>;

function readBooleanFlag(
  name: string,
  value: string | undefined,
  defaultValue: boolean,
): boolean {
  if (value === undefined || value.trim() === '') {
    return defaultValue;
  }

  const normalizedValue = value.trim();

  if (normalizedValue === '1') {
    return true;
  }

  if (normalizedValue === '0') {
    return false;
  }

  throw new Error(`${name} must be 0 or 1.`);
}

function readInteger(
  name: string,
  value: string | undefined,
  defaultValue: number,
): number {
  if (value === undefined || value.trim() === '') {
    return defaultValue;
  }

  const parsed = Number(value.trim());

  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`${name} must be a non-negative integer.`);
  }

  return parsed;
}

function readPositiveInteger(
  name: string,
  value: string | undefined,
  defaultValue: number,
): number {
  const parsed = readInteger(name, value, defaultValue);

  if (parsed < 1) {
    throw new Error(`${name} must be a positive integer.`);
  }

  return parsed;
}

function readRequiredString(
  name: string,
  value: string | undefined,
  defaultValue: string,
): string {
  if (value === undefined || value.trim() === '') {
    return defaultValue;
  }

  return value.trim();
}

function readJwtSecret(value: string | undefined, env: AppEnv): string {
  if (value !== undefined && value.trim() !== '') {
    return value.trim();
  }

  if (env === 'production') {
    throw new Error('JWT_SECRET is required in production.');
  }

  return 'dev-only-jwt-secret-change-me';
}

function readEnum<TValue extends string>(
  name: string,
  value: string | undefined,
  allowedValues: readonly TValue[],
  defaultValue: TValue,
): TValue {
  if (value === undefined || value.trim() === '') {
    return defaultValue;
  }

  const normalizedValue = value.trim();

  if (allowedValues.includes(normalizedValue as TValue)) {
    return normalizedValue as TValue;
  }

  throw new Error(`${name} must be one of: ${allowedValues.join(', ')}.`);
}

function readStringList(
  name: string,
  value: string | undefined,
  defaultValue: string[],
): string[] {
  if (value === undefined || value.trim() === '') {
    return defaultValue;
  }

  const values = value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (values.length === 0) {
    throw new Error(`${name} must include at least one value.`);
  }

  return values;
}

function assertValidFeatureFlags(input: {
  env: AppEnv;
  authEnabled: boolean;
  authRequireTwoFactor: boolean;
  authTwoFactorMethod: AuthTwoFactorMethod;
  captchaEnabled: boolean;
  captchaProvider: CaptchaProvider;
  rateLimitEnabled: boolean;
}): void {
  if (input.env === 'production' && !input.authEnabled) {
    throw new Error('AUTH_ENABLED=1 is required in production.');
  }

  if (input.env === 'production' && !input.rateLimitEnabled) {
    throw new Error('RATE_LIMIT_ENABLED=1 is required in production.');
  }

  if (input.authRequireTwoFactor && !input.authEnabled) {
    throw new Error('AUTH_REQUIRE_2FA=1 requires AUTH_ENABLED=1.');
  }

  if (input.authRequireTwoFactor && input.authTwoFactorMethod === 'none') {
    throw new Error(
      'AUTH_REQUIRE_2FA=1 requires AUTH_2FA_METHOD=email or totp.',
    );
  }

  if (input.captchaEnabled && input.captchaProvider === 'none') {
    throw new Error(
      'CAPTCHA_ENABLED=1 requires CAPTCHA_PROVIDER=turnstile or recaptcha.',
    );
  }
}
