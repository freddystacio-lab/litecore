import { spawn, type ChildProcess } from 'child_process';

type StartedProcess = {
  child: ChildProcess;
  stderr: () => string;
};

async function main(): Promise<void> {
  await expectStartupFailure(
    'production requires authentication',
    {
      APP_ENV: 'production',
      AUTH_ENABLED: '0',
      RATE_LIMIT_ENABLED: '1',
      JWT_SECRET: 'qa-production-secret',
      PORT: '3191',
    },
    'AUTH_ENABLED=1 is required in production.',
  );

  await expectStartupFailure(
    'production requires rate limit',
    {
      APP_ENV: 'production',
      AUTH_ENABLED: '1',
      RATE_LIMIT_ENABLED: '0',
      JWT_SECRET: 'qa-production-secret',
      PORT: '3192',
    },
    'RATE_LIMIT_ENABLED=1 is required in production.',
  );

  await expectStartupFailure(
    'production requires JWT secret',
    {
      APP_ENV: 'production',
      AUTH_ENABLED: '1',
      RATE_LIMIT_ENABLED: '1',
      JWT_SECRET: '',
      PORT: '3193',
    },
    'JWT_SECRET is required in production.',
  );

  await expectStartupFailure(
    'boolean flags accept only 0 or 1',
    {
      APP_ENV: 'test',
      AUTH_ENABLED: 'yes',
      RATE_LIMIT_ENABLED: '1',
      PORT: '3194',
    },
    'AUTH_ENABLED must be 0 or 1.',
  );

  await verifyDemoMode();
  await expectStartupFailure(
    'unimplemented 2FA cannot be enabled even with a valid method',
    { APP_ENV: 'test', AUTH_ENABLED: '1', AUTH_REQUIRE_2FA: '1', AUTH_2FA_METHOD: 'totp', PORT: '3196' },
    'AUTH_REQUIRE_2FA=1 is not supported',
  );
  await expectStartupFailure(
    'unimplemented CAPTCHA cannot be enabled even with a valid provider',
    { APP_ENV: 'test', AUTH_ENABLED: '1', CAPTCHA_ENABLED: '1', CAPTCHA_PROVIDER: 'turnstile', PORT: '3197' },
    'CAPTCHA_ENABLED=1 is not supported',
  );
  console.log('Config safety summary: 7/7 passed.');
}

async function expectStartupFailure(
  title: string,
  environment: Record<string, string>,
  expectedMessage: string,
): Promise<void> {
  const process = start(environment);
  const exitCode = await waitForExit(process.child, 15_000);
  const output = process.stderr();

  if (exitCode === 0 || !output.includes(expectedMessage)) {
    throw new Error(
      `${title} failed. Expected non-zero exit with "${expectedMessage}", received exit=${exitCode}, stderr=${output.slice(0, 500)}`,
    );
  }

  console.log(`PASS CONFIG ${title}`);
}

async function verifyDemoMode(): Promise<void> {
  const port = 3195;
  const process = start({
    APP_ENV: 'development',
    AUTH_ENABLED: '0',
    RATE_LIMIT_ENABLED: '0',
    SWAGGER_ENABLED: '0',
    PORT: String(port),
  });

  try {
    await waitForHealth(port);
    const tutors = await fetch(`http://127.0.0.1:${port}/tutors`);
    if (tutors.status !== 200) {
      throw new Error(`demo mode expected GET /tutors 200, received ${tutors.status}`);
    }

    const swagger = await fetch(`http://127.0.0.1:${port}/api/docs-json`);
    if (swagger.status !== 404) {
      throw new Error(
        `SWAGGER_ENABLED=0 expected /api/docs-json 404, received ${swagger.status}`,
      );
    }

    console.log('PASS CONFIG demo mode and disabled Swagger');
  } finally {
    process.child.kill();
    await delay(250);
  }
}

function start(environment: Record<string, string>): StartedProcess {
  let stderr = '';
  const child = spawn('node', ['dist/main.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      AUTH_REQUIRE_2FA: '0',
      AUTH_2FA_METHOD: 'none',
      CAPTCHA_ENABLED: '0',
      CAPTCHA_PROVIDER: 'none',
      ...environment,
    },
    stdio: ['ignore', 'ignore', 'pipe'],
    windowsHide: true,
  });
  child.stderr?.on('data', (chunk: Buffer) => {
    stderr += chunk.toString('utf8');
  });
  return {
    child,
    stderr: () => stderr,
  };
}

async function waitForExit(
  child: ChildProcess,
  timeoutMs: number,
): Promise<number | null> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      child.kill();
      reject(new Error(`Process did not exit within ${timeoutMs} ms.`));
    }, timeoutMs);

    child.once('exit', (code) => {
      clearTimeout(timeout);
      resolve(code);
    });
  });
}

async function waitForHealth(port: number): Promise<void> {
  const timeoutAt = Date.now() + 15_000;
  while (Date.now() < timeoutAt) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/health`);
      if (response.ok) {
        return;
      }
    } catch {
      // API is still starting.
    }
    await delay(200);
  }
  throw new Error('Demo mode API did not start within 15 seconds.');
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
