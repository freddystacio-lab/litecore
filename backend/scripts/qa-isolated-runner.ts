import { PrismaClient } from '@prisma/client';
import { randomBytes } from 'crypto';
import { spawn, type ChildProcess } from 'child_process';
import * as path from 'path';

const QA_DATABASE_PATTERN = /^litecore_qa_[0-9]{13}_[a-f0-9]{12}$/;
const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

let activeChild: ChildProcess | undefined;
let interruptedSignal: NodeJS.Signals | undefined;

async function main(): Promise<void> {
  const sourceUrl = validateSourceUrl(process.env.DATABASE_URL);
  const sourceDatabase = databaseName(sourceUrl);
  const qaDatabase = generateQaDatabaseName();
  const qaUrl = new URL(sourceUrl.toString());
  qaUrl.pathname = `/${qaDatabase}`;
  qaUrl.searchParams.set('schema', 'public');

  const admin = new PrismaClient({
    datasourceUrl: sourceUrl.toString(),
  });
  let databaseCreated = false;
  let primaryError: unknown;
  let cleanupError: unknown;

  installSignalHandlers();

  console.log(
    `QA isolation: local PostgreSQL ${sourceUrl.hostname}:${sourceUrl.port || '5432'}, source database ${sourceDatabase}.`,
  );
  console.log(`QA isolation: generated temporary database ${qaDatabase}.`);

  try {
    await admin.$executeRawUnsafe(`CREATE DATABASE "${qaDatabase}"`);
    databaseCreated = true;

    const qaEnvironment: NodeJS.ProcessEnv = {
      ...process.env,
      DATABASE_URL: qaUrl.toString(),
      LITECORE_QA_DATABASE: qaDatabase,
      LITECORE_QA_RUNNER: '1',
    };

    await run('apply project migrations', process.execPath, npxArgs(['prisma', 'migrate', 'deploy']), qaEnvironment);

    if (process.env.LITECORE_QA_TEST_FAILURE === 'after-migrations') {
      throw new Error('Controlled QA failure requested after migrations.');
    }

    await run('backend lint', process.execPath, npmArgs(['run', 'lint']), qaEnvironment);
    await run('backend build', process.execPath, npmArgs(['run', 'build']), qaEnvironment);
    await run('business day checks', process.execPath, npmArgs(['run', 'test:business-day']), qaEnvironment);
    await run('database check', process.execPath, npmArgs(['run', 'db:check']), qaEnvironment);
    await run('Prisma validate', process.execPath, npxArgs(['prisma', 'validate']), qaEnvironment);
    await run('Prisma migration status', process.execPath, npxArgs(['prisma', 'migrate', 'status']), qaEnvironment);
    await run('frontend lint', process.execPath, npmArgs(['--prefix', '../frontend', 'run', 'lint']), qaEnvironment);
    await run('frontend build', process.execPath, npmArgs(['--prefix', '../frontend', 'run', 'build']), qaEnvironment);
    await run('functional regression', process.execPath, npmArgs(['run', 'test:regression']), qaEnvironment);
    await run('configuration safety', process.execPath, npmArgs(['run', 'test:config-safety']), qaEnvironment);

    console.log('QA isolation: all checks passed.');
  } catch (error) {
    primaryError = error;
  } finally {
    activeChild = undefined;
    if (databaseCreated) {
      try {
        await dropQaDatabase(admin, qaDatabase);
        console.log(`QA isolation: removed temporary database ${qaDatabase}.`);
      } catch (error) {
        cleanupError = error;
      }
    }
    await admin.$disconnect().catch((error: unknown) => {
      cleanupError ??= error;
    });
  }

  if (cleanupError) {
    console.error(`QA isolation cleanup failed: ${safeError(cleanupError, sourceUrl)}`);
  }
  if (primaryError) {
    throw primaryError;
  }
  if (cleanupError) {
    throw new Error('The temporary QA database could not be removed safely.');
  }
}

function validateSourceUrl(rawUrl: string | undefined): URL {
  if (!rawUrl) {
    throw new Error('DATABASE_URL is required for isolated QA.');
  }

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL URL.');
  }

  if (!['postgres:', 'postgresql:'].includes(url.protocol)) {
    throw new Error('Isolated QA accepts only PostgreSQL URLs.');
  }
  if (!LOCAL_HOSTS.has(url.hostname.toLowerCase())) {
    throw new Error('Isolated QA accepts only local loopback PostgreSQL hosts.');
  }
  if (process.env.APP_ENV?.toLowerCase() === 'production') {
    throw new Error('Isolated QA is disabled when APP_ENV=production.');
  }

  const port = Number(url.port || '5432');
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DATABASE_URL contains an invalid PostgreSQL port.');
  }

  const sourceDatabase = databaseName(url);
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,62}$/.test(sourceDatabase)) {
    throw new Error('DATABASE_URL contains an unsupported database name.');
  }
  if (sourceDatabase.startsWith('litecore_qa_')) {
    throw new Error('DATABASE_URL must point to the normal local database, not a QA database.');
  }

  return url;
}

function databaseName(url: URL): string {
  const encodedName = url.pathname.slice(1);
  if (!encodedName || encodedName.includes('/')) {
    throw new Error('DATABASE_URL must identify exactly one database.');
  }
  try {
    return decodeURIComponent(encodedName);
  } catch {
    throw new Error('DATABASE_URL contains an invalid database name encoding.');
  }
}

function generateQaDatabaseName(): string {
  const name = `litecore_qa_${Date.now()}_${randomBytes(6).toString('hex')}`;
  assertQaDatabaseName(name);
  return name;
}

function npmArgs(args: string[]): string[] {
  return [npmCliPath(), ...args];
}

function npxArgs(args: string[]): string[] {
  return [path.join(path.dirname(npmCliPath()), 'npx-cli.js'), ...args];
}

function npmCliPath(): string {
  const npmExecPath = process.env.npm_execpath;
  if (!npmExecPath) {
    throw new Error('The QA runner must be started with npm.cmd run test:qa.');
  }
  return npmExecPath;
}

function assertQaDatabaseName(name: string): void {
  if (!QA_DATABASE_PATTERN.test(name)) {
    throw new Error('Refusing destructive operation: invalid generated QA database name.');
  }
}

async function dropQaDatabase(admin: PrismaClient, qaDatabase: string): Promise<void> {
  assertQaDatabaseName(qaDatabase);
  await admin.$queryRawUnsafe(
    `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '${qaDatabase}' AND pid <> pg_backend_pid()`,
  );
  assertQaDatabaseName(qaDatabase);
  await admin.$executeRawUnsafe(`DROP DATABASE "${qaDatabase}"`);
}

function run(
  label: string,
  command: string,
  args: string[],
  environment: NodeJS.ProcessEnv,
): Promise<void> {
  if (interruptedSignal) {
    return Promise.reject(new Error(`QA interrupted by ${interruptedSignal}.`));
  }

  console.log(`\nQA isolation: ${label}.`);
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: process.cwd(),
      env: environment,
      stdio: 'inherit',
      windowsHide: true,
    });
    activeChild = child;

    child.once('error', () => {
      activeChild = undefined;
      reject(new Error(`${label} could not start.`));
    });
    child.once('exit', (code, signal) => {
      activeChild = undefined;
      if (code === 0 && !signal) {
        resolve();
        return;
      }
      reject(
        new Error(
          interruptedSignal
            ? `QA interrupted by ${interruptedSignal}.`
            : `${label} failed with exit code ${code ?? 'none'}${signal ? ` (${signal})` : ''}.`,
        ),
      );
    });
  });
}

function installSignalHandlers(): void {
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
      interruptedSignal = signal;
      activeChild?.kill(signal);
    });
  }
}

function safeError(error: unknown, sourceUrl: URL): string {
  const message = error instanceof Error ? error.message : String(error);
  let safeMessage = message.replaceAll(sourceUrl.toString(), '[redacted database URL]');
  for (const secret of [sourceUrl.password, decodeURIComponent(sourceUrl.password)]) {
    if (secret) {
      safeMessage = safeMessage.replaceAll(secret, '***');
    }
  }
  return safeMessage;
}

void main().catch((error) => {
  let sourceUrl: URL | undefined;
  try {
    sourceUrl = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : undefined;
  } catch {
    sourceUrl = undefined;
  }
  console.error(
    `QA isolated runner failed: ${sourceUrl ? safeError(error, sourceUrl) : error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = interruptedSignal === 'SIGINT' ? 130 : 1;
});
