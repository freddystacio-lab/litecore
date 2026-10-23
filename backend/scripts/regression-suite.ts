import {
  ActivityLogEntityType,
  AppointmentStatus,
  AttachmentEntityType,
  CashMovementType,
  CashSessionStatus,
  InventoryMovementReason,
  InventoryMovementSourceType,
  InventoryMovementType,
  NotificationCategory,
  NotificationSeverity,
  NotificationStatus,
  PaymentMethod,
  Prisma,
  PrismaClient,
  ProductUnitOfMeasure,
  QuoteCreationMode,
  QuoteStatus,
  PrivacyRequestStatus,
  PrivacyRequestType,
  ReminderStatus,
  SaleItemStockHandling,
  SaleSourceType,
  SaleStatus,
  TutorPrivacyStatus,
  UserRole,
  WorkSessionStatus,
} from '@prisma/client';
import * as argon2 from 'argon2';
import { spawn, type ChildProcess } from 'child_process';
import { mkdir, unlink, writeFile } from 'fs/promises';
import * as path from 'path';
import {
  CANONICAL_PERMISSIONS,
  PERMISSIONS,
  assertRolePermission,
  getPermissionPresentation,
  getRolePermissions,
  roleHasPermission,
  rolePermissionsAreCanonical,
} from '../src/auth/permissions';
import {
  DEFAULT_BUSINESS_TIME_ZONE,
  businessDateOf,
  businessDatePart,
  businessDayRange,
  resolveBusinessTimeZone,
} from '../src/common/time/business-day';
import { NotificationRulesService } from '../src/notifications/notification-rules.service';
import { isConstraintViolation } from '../src/prisma/constraint-violation';
import { NotificationsService } from '../src/notifications/notifications.service';
import { SystemEventsService } from '../src/system-events/system-events.service';

type TestStatus = 'PASSED' | 'FAILED';

type TestResult = {
  id: string;
  module: string;
  title: string;
  expected: string;
  actual: string;
  status: TestStatus;
  durationMs: number;
};

type ApiResponse<T = unknown> = {
  success?: boolean;
  data?: T;
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
  meta?: {
    requestId?: string;
  };
};

type RequestOptions = {
  body?: unknown;
  form?: FormData;
  token?: string;
};

const prisma = new PrismaClient();
const runId = `qa-${Date.now()}`;
const apiPort = 3101;
const baseUrl = `http://127.0.0.1:${apiPort}`;
const initialPassword = 'VetLite-QA-Initial-123!';
const resetPassword = 'VetLite-QA-Reset-456!';
const results: TestResult[] = [];
const entityIds = new Set<string>();
const createdTemplateIds = new Set<string>();
const createdDocumentIds = new Set<string>();
let requestSequence = 0;
let apiProcess: ChildProcess | undefined;
let originalBusinessSettings: Prisma.BusinessSettingsGetPayload<object> | null =
  null;
let adminUserId = '';
let staffUserId = '';
let inactiveUserId = '';
let adminToken = '';
let staffToken = '';
let managedUserId = '';

const sensitiveClinicalText = `${runId}-private-clinical-content`;
const sensitiveCustomValue = `${runId}-private-custom-value`;
const sensitivePrescriptionText = `${runId}-private-prescription-content`;
const sensitiveCancellationReason = `${runId}-private-cancellation-reason`;

async function main(): Promise<void> {
  try {
    await prepareQaData();
    await startApi();

    await runPermissionRegistryTests();
    await runFoundationAndAuthTests();
    await runBusinessSettingsTests();
    await runUserAdministrationTests();
    const entities = await runCrudTests();
    await runWorkSessionTests(entities);
    await runCustomFieldTests(entities);
    await runAttachmentTests(entities.petId);
    await runDocumentTests(entities.petId, entities.clinicalRecordId);
    await runInventoryTests();
    await runQuoteProductTests();
    await runSalesTests();
    await runDiscountTests();
    await runNotificationTests();
    await runNotificationRuleTests();
    await runReportsDashboardTests();
    await runIntegrityConstraintTests();
    await runPrivacyRequestTests();
    await runPrivacyAndAuditTests();
    await runPasswordResetAndLogoutTests();
    await runRateLimitTest();

    await writeReport();
    printSummary();

    if (results.some((result) => result.status === 'FAILED')) {
      process.exitCode = 1;
    }
  } finally {
    await stopApi();
    await cleanupQaData();
    await prisma.$disconnect();
  }
}

async function prepareQaData(): Promise<void> {
  originalBusinessSettings = await prisma.businessSettings.findUnique({
    where: { id: 'default' },
  });

  const passwordHash = await argon2.hash(initialPassword, {
    type: argon2.argon2id,
  });

  const admin = await prisma.user.create({
    data: {
      name: 'QA Regression Admin',
      email: `${runId}-admin@vetlite.local`,
      passwordHash,
      role: UserRole.ADMIN,
    },
  });
  const staff = await prisma.user.create({
    data: {
      name: 'QA Regression Staff',
      email: `${runId}-staff@vetlite.local`,
      passwordHash,
      role: UserRole.STAFF,
    },
  });
  const inactive = await prisma.user.create({
    data: {
      name: 'QA Regression Inactive',
      email: `${runId}-inactive@vetlite.local`,
      passwordHash,
      role: UserRole.STAFF,
      active: false,
    },
  });

  adminUserId = admin.id;
  staffUserId = staff.id;
  inactiveUserId = inactive.id;
}

async function startApi(): Promise<void> {
  apiProcess = spawn('node', ['dist/main.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      APP_ENV: 'test',
      PORT: String(apiPort),
      AUTH_ENABLED: '1',
      RATE_LIMIT_ENABLED: '1',
      RATE_LIMIT_WINDOW_SECONDS: '60',
      RATE_LIMIT_AUTH_MAX_ATTEMPTS: '5',
      SWAGGER_ENABLED: '1',
      JWT_SECRET: `${runId}-jwt-secret-for-regression-only`,
      JWT_EXPIRES_IN: '1h',
      CORS_ORIGINS: 'http://127.0.0.1:5173',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  apiProcess.stdout?.on('data', () => undefined);
  apiProcess.stderr?.on('data', () => undefined);

  const timeoutAt = Date.now() + 20_000;
  while (Date.now() < timeoutAt) {
    try {
      const response = await fetch(`${baseUrl}/health`);
      if (response.ok) {
        return;
      }
    } catch {
      // API is still starting.
    }
    await delay(200);
  }

  throw new Error('Regression API did not start within 20 seconds.');
}

async function runPermissionRegistryTests(): Promise<void> {
  await check('PERM-001', 'Permissions', 'ADMIN includes critical permissions', 'ADMIN has users/settings/inventory/cash/payment sensitive permissions', async () => {
    const criticalPermissions = [
      PERMISSIONS.usersManage,
      PERMISSIONS.settingsManage,
      PERMISSIONS.inventoryAdjust,
      PERMISSIONS.cashClose,
      PERMISSIONS.paymentsVoid,
    ];

    for (const permission of criticalPermissions) {
      assertRolePermission(UserRole.ADMIN, permission);
    }

    return 'ADMIN includes all critical permissions';
  });

  await check('PERM-002', 'Permissions', 'STAFF excludes administrative permissions', 'STAFF lacks users/settings/inventory/cash/payment/export sensitive permissions', async () => {
    const blockedPermissions = [
      PERMISSIONS.usersManage,
      PERMISSIONS.settingsManage,
      PERMISSIONS.inventoryAdjust,
      PERMISSIONS.cashClose,
      PERMISSIONS.paymentsVoid,
      PERMISSIONS.exportsPersonalData,
    ];

    for (const permission of blockedPermissions) {
      assert(!roleHasPermission(UserRole.STAFF, permission), `STAFF must not include ${permission}`);
    }

    return 'STAFF excludes administrative permissions';
  });

  await check('PERM-003', 'Permissions', 'STAFF keeps operational permissions', 'STAFF can read/write operational records and create payments/sales', async () => {
    const operationalPermissions = [
      PERMISSIONS.customersRead,
      PERMISSIONS.customersWrite,
      PERMISSIONS.subjectsRead,
      PERMISSIONS.subjectsWrite,
      PERMISSIONS.bookingsRead,
      PERMISSIONS.bookingsWrite,
      PERMISSIONS.workSessionsManage,
      PERMISSIONS.productsRead,
      PERMISSIONS.inventoryRead,
      PERMISSIONS.quotesManage,
      PERMISSIONS.salesCreate,
      PERMISSIONS.paymentsCreate,
      PERMISSIONS.cashRead,
      PERMISSIONS.documentsGenerate,
    ];

    for (const permission of operationalPermissions) {
      assertRolePermission(UserRole.STAFF, permission);
    }

    return 'STAFF includes expected operational permissions';
  });

  await check('PERM-004', 'Permissions', 'Role permission maps expose only canonical permissions', 'ADMIN and STAFF permissions are subsets of the canonical registry', async () => {
    assert(rolePermissionsAreCanonical(UserRole.ADMIN), 'ADMIN permissions must be canonical');
    assert(rolePermissionsAreCanonical(UserRole.STAFF), 'STAFF permissions must be canonical');
    assert(
      getRolePermissions(UserRole.ADMIN).length === CANONICAL_PERMISSIONS.length,
      'ADMIN must map to every canonical permission',
    );
    return 'Role permission maps are canonical';
  });

  await check('PERM-005', 'Permissions', 'Canonical permissions have safe presentation metadata', 'Every permission has module and label only', async () => {
    for (const permission of CANONICAL_PERMISSIONS) {
      const presentation = getPermissionPresentation(permission);
      assert(presentation.key === permission, `${permission} presentation key must match`);
      assert(presentation.module.trim().length > 0, `${permission} module must be present`);
      assert(presentation.label.trim().length > 0, `${permission} label must be present`);
      assert(!JSON.stringify(presentation).includes('passwordHash'), `${permission} presentation must not expose secrets`);
    }

    return 'All canonical permissions have presentation metadata';
  });
}

async function stopApi(): Promise<void> {
  if (!apiProcess || apiProcess.killed) {
    return;
  }

  apiProcess.kill();
  await delay(300);
}

async function runFoundationAndAuthTests(): Promise<void> {
  await check('FND-001', 'Foundation', 'Health endpoint is public', '200 success envelope with requestId', async () => {
    const response = await api('GET', '/health');
    assertStatus(response.status, 200);
    assert(response.json.success === true, 'success must be true');
    assert(Boolean(response.json.meta?.requestId), 'requestId must be present');
    assert(response.headers.get('x-powered-by') === null, 'x-powered-by must be disabled');
    assert(Boolean(response.headers.get('x-request-id')), 'x-request-id header must be present');
    return '200, envelope and security headers present';
  });

  await check('FND-002', 'Foundation', 'Unknown route uses standard error envelope', '404 NOT_FOUND without stack trace', async () => {
    const response = await api('GET', '/route-that-does-not-exist');
    assertStatus(response.status, 404);
    assert(response.json.success === false, 'success must be false');
    assert(response.json.error?.code === 'NOT_FOUND', 'error code must be NOT_FOUND');
    assert(!JSON.stringify(response.json).includes('stack'), 'response must not expose stack');
    return '404 NOT_FOUND without stack';
  });

  await check('AUTH-001', 'Auth', 'Protected route rejects missing token', '401 AUTH_TOKEN_REQUIRED', async () => {
    const response = await api('GET', '/tutors');
    assertError(response, 401, 'AUTH_TOKEN_REQUIRED');
    return '401 AUTH_TOKEN_REQUIRED';
  });

  await check('AUTH-002', 'Auth', 'Invalid login is rejected', '401 AUTH_INVALID_CREDENTIALS', async () => {
    const response = await api('POST', '/auth/login', {
      body: {
        email: `${runId}-admin@vetlite.local`,
        password: 'wrong-password',
      },
    });
    assertError(response, 401, 'AUTH_INVALID_CREDENTIALS');
    return '401 AUTH_INVALID_CREDENTIALS';
  });

  await check('AUTH-003', 'Auth', 'ADMIN and STAFF can login', '200 with JWT and correct roles', async () => {
    const admin = await login(`${runId}-admin@vetlite.local`, initialPassword);
    const staff = await login(`${runId}-staff@vetlite.local`, initialPassword);
    adminToken = admin.accessToken;
    staffToken = staff.accessToken;
    assert(admin.user.role === 'ADMIN', 'admin role must be ADMIN');
    assert(staff.user.role === 'STAFF', 'staff role must be STAFF');
    return 'ADMIN and STAFF JWT issued';
  });

  await check('AUTH-004', 'Auth', 'Invalid JWT is rejected', '401 AUTH_INVALID_TOKEN', async () => {
    const response = await api('GET', '/tutors', { token: 'not-a-valid-jwt' });
    assertError(response, 401, 'AUTH_INVALID_TOKEN');
    return '401 AUTH_INVALID_TOKEN';
  });

  await check('FND-003', 'Foundation', 'Swagger documents current modules', '200 and required paths present', async () => {
    const response = await api<Record<string, unknown>>('GET', '/api/docs-json');
    assertStatus(response.status, 200);
    const serialized = JSON.stringify(response.json.data ?? response.json);
    for (const route of [
      '/auth/login',
      '/tutors',
      '/customers',
      '/pets',
      '/subjects',
      '/appointments',
      '/bookings',
      '/work-sessions/direct',
      '/work-sessions/from-appointment/{appointmentId}',
      '/work-sessions',
      '/work-sessions/{id}',
      '/work-sessions/{id}/cancel',
      '/work-sessions/{id}/complete',
      '/work-sessions/{id}/services',
      '/work-sessions/{id}/services/{serviceId}',
      '/work-sessions/{id}/products',
      '/work-sessions/{id}/products/{workSessionProductId}',
      '/users',
      '/users/professionals',
      '/services',
      '/clinical-records',
      '/subject-records',
      '/reminders',
      '/business-settings',
      '/custom-fields/definitions',
      '/attachments/entity/{entityType}/{entityId}',
      '/activity/{entityType}/{entityId}',
      '/products',
      '/products/{id}',
      '/products/categories',
      '/products/categories/{id}',
      '/products/suppliers',
      '/products/suppliers/{id}',
      '/inventory/summary',
      '/inventory/stock-in',
      '/inventory/adjustments',
      '/inventory/products/{productId}/movements',
      '/documents/generate',
      '/sales',
      '/sales/{id}',
      '/sales/{id}/payments',
      '/payments/{id}/void',
      '/cash-sessions/current',
      '/cash-sessions',
      '/cash-sessions/{id}',
      '/cash-sessions/open',
      '/cash-sessions/{id}/close',
      '/cash-sessions/{id}/movements',
      '/cash-sessions/{id}/report',
      '/cash-movements/{id}/void',
      '/notifications',
      '/notifications/{id}',
      '/notifications/{id}/read',
      '/notifications/{id}/dismiss',
      '/reports/dashboard',
      '/privacy-requests',
      '/privacy-requests/{id}',
      '/privacy-requests/{id}/export',
      '/privacy-requests/{id}/block-customer',
      '/privacy-requests/{id}/anonymize-customer',
    ]) {
      assert(serialized.includes(route), `Swagger must include ${route}`);
    }
    return 'Swagger contains all current module routes';
  });
}

async function runBusinessSettingsTests(): Promise<void> {
  await check('SET-SEC-001', 'Business settings', 'Unavailable security flags cannot be enabled', '400 and no partial updates', async () => {
    const before = await prisma.businessSettings.findUnique({ where: { id: 'default' } });
    for (const security of [{ twoFactorRequired: true }, { captchaRequired: true }, { twoFactorRequired: true, captchaRequired: true }]) {
      const response = await api('PATCH', '/business-settings', {
        token: adminToken,
        body: { businessName: 'Must not persist', security },
      });
      assertError(response, 400, 'SECURITY_FEATURE_UNAVAILABLE');
    }
    const after = await prisma.businessSettings.findUnique({ where: { id: 'default' } });
    assert(JSON.stringify(before) === JSON.stringify(after), 'Rejected settings must not partially persist');
    return 'Both flags rejected before persistence';
  });

  await check('SET-SEC-002', 'Business settings', 'Legacy security flags report actual state and allow explicit cleanup', 'Read-only warning, ADMIN cleanup, STAFF denied', async () => {
    const before = await prisma.businessSettings.upsert({
      where: { id: 'default' }, update: {}, create: { id: 'default' },
    });
    try {
      await prisma.businessSettings.update({ where: { id: 'default' }, data: { twoFactorRequired: true, captchaRequired: true } });
      const legacy = await prisma.businessSettings.findUniqueOrThrow({ where: { id: 'default' } });
      type SecurityResponse = { security: { twoFactorRequired: boolean; captchaRequired: boolean; unsupportedConfiguredFeatures: string[] } };
      for (const token of [adminToken, staffToken]) {
        const response = await api<SecurityResponse>('GET', '/business-settings', { token });
        assertStatus(response.status, 200);
        const security = response.json.data?.security;
        assert(security?.twoFactorRequired === false && security?.captchaRequired === false, 'API must never claim unsupported protection');
        assert(security?.unsupportedConfiguredFeatures.includes('twoFactorRequired') && security?.unsupportedConfiguredFeatures.includes('captchaRequired'), 'Legacy flags must be reported');
      }
      assert(JSON.stringify(legacy) === JSON.stringify(await prisma.businessSettings.findUniqueOrThrow({ where: { id: 'default' } })), 'Reading must not silently change legacy configuration');
      const body = { security: { twoFactorRequired: false, captchaRequired: false } };
      assertError(await api('PATCH', '/business-settings', { token: staffToken, body }), 403, 'AUTH_ROLE_DENIED');
      const cleaned = await api<SecurityResponse>('PATCH', '/business-settings', { token: adminToken, body });
      assertStatus(cleaned.status, 200);
      assert(cleaned.json.data?.security.unsupportedConfiguredFeatures.length === 0, 'Cleanup must clear warning');
      const saved = await prisma.businessSettings.findUniqueOrThrow({ where: { id: 'default' } });
      assert(!saved.twoFactorRequired && !saved.captchaRequired, 'Explicit cleanup must persist');
    } finally {
      await prisma.businessSettings.update({ where: { id: 'default' }, data: { twoFactorRequired: before.twoFactorRequired, captchaRequired: before.captchaRequired } });
    }
    return 'Legacy data remains until an ADMIN explicitly disables it';
  });

  await check('SET-001', 'Business settings', 'Authenticated user can read settings', '200 without technical secrets', async () => {
    const response = await api<{
      privacySettings?: {
        activePurposes?: unknown[];
        communicationChannels?: unknown[];
        externalProviders?: unknown[];
      };
    }>('GET', '/business-settings', {
      token: adminToken,
    });
    assertStatus(response.status, 200);
    const serialized = JSON.stringify(response.json);
    assert(!serialized.includes('JWT_SECRET'), 'settings must not expose JWT_SECRET');
    assert(!serialized.includes('DATABASE_URL'), 'settings must not expose DATABASE_URL');
    assert(
      Array.isArray(response.json.data?.privacySettings?.activePurposes),
      'privacy settings defaults must include activePurposes array',
    );
    assert(
      Array.isArray(response.json.data?.privacySettings?.externalProviders),
      'privacy settings defaults must include externalProviders array',
    );
    assert(
      Array.isArray(
        response.json.data?.privacySettings?.communicationChannels,
      ),
      'privacy settings defaults must include communicationChannels array',
    );
    return '200, privacy defaults and no runtime secrets';
  });

  await check('SET-002', 'Business settings', 'STAFF cannot edit settings', '403 AUTH_ROLE_DENIED', async () => {
    const response = await api('PATCH', '/business-settings', {
      token: staffToken,
      body: { labels: { pet: 'Animal QA' } },
    });
    assertError(response, 403, 'AUTH_ROLE_DENIED');
    return '403 AUTH_ROLE_DENIED';
  });

  await check('SET-003', 'Business settings', 'ADMIN edits labels and flags', '200 and values persist', async () => {
    const response = await api<{ labels: { pet: string }; modules: { documents: boolean } }>(
      'PATCH',
      '/business-settings',
      {
        token: adminToken,
        body: {
          labels: { pet: 'Animal QA' },
          modules: {
            agenda: true,
            customFields: true,
            documents: true,
          },
        },
      },
    );
    assertStatus(response.status, 200);
    assert(response.json.data?.labels.pet === 'Animal QA', 'pet label must persist');
    assert(response.json.data?.modules.documents === true, 'documents flag must persist');
    return 'Label and flag persisted';
  });

  await check('SET-004', 'Business settings', 'Invalid branding color is rejected', '400 VALIDATION_ERROR', async () => {
    const response = await api('PATCH', '/business-settings', {
      token: adminToken,
      body: { branding: { primaryColor: 'red' } },
    });
    assertError(response, 400, 'VALIDATION_ERROR');
    return '400 VALIDATION_ERROR';
  });

  await check('SET-005', 'Business settings', 'Disabled modules reject direct API access', '409 BUSINESS_MODULE_DISABLED for agenda aliases, custom fields, documents, sales, payments and cash', async () => {
    const disabled = await api('PATCH', '/business-settings', {
      token: adminToken,
      body: {
        modules: {
          agenda: false,
          customFields: false,
          documents: false,
          sales: false,
        },
      },
    });
    assertStatus(disabled.status, 200);

    try {
      for (const route of [
        '/appointments',
        '/bookings',
        '/custom-fields/definitions',
        '/documents/templates',
        '/sales',
        '/cash-sessions',
      ]) {
        const response = await api('GET', route, { token: adminToken });
        assertError(response, 409, 'BUSINESS_MODULE_DISABLED');
      }
      for (const route of [
        '/payments/00000000-0000-4000-8000-000000000000/void',
        '/cash-movements/00000000-0000-4000-8000-000000000000/void',
      ]) {
        const response = await api('POST', route, {
          token: adminToken,
          body: { reason: 'Sales module disabled check' },
        });
        assertError(response, 409, 'BUSINESS_MODULE_DISABLED');
      }
    } finally {
      const restored = await api('PATCH', '/business-settings', {
        token: adminToken,
        body: {
          modules: {
            agenda: true,
            customFields: true,
            documents: true,
            sales: true,
          },
        },
      });
      assertStatus(restored.status, 200);
    }

    return 'Disabled modules blocked by backend and restored for remaining tests';
  });

  await check('SET-009', 'Business settings', 'Removed payments and password reset flags are gone from the contract', 'GET omits them; PATCH with them returns 400 without partial updates', async () => {
    const read = await api<{ modules: Record<string, boolean>; security: Record<string, unknown> }>('GET', '/business-settings', { token: adminToken });
    assertStatus(read.status, 200);
    assert(!('payments' in (read.json.data?.modules ?? {})), 'modules.payments must not be exposed');
    assert(!('passwordResetEnabled' in (read.json.data?.security ?? {})), 'security.passwordResetEnabled must not be exposed');
    const before = await prisma.businessSettings.findUniqueOrThrow({ where: { id: 'default' } });
    for (const body of [
      { businessName: 'Must not persist', modules: { payments: true } },
      { businessName: 'Must not persist', security: { passwordResetEnabled: false } },
    ]) {
      const response = await api('PATCH', '/business-settings', { token: adminToken, body });
      assertError(response, 400, 'VALIDATION_ERROR');
    }
    const after = await prisma.businessSettings.findUniqueOrThrow({ where: { id: 'default' } });
    assert(JSON.stringify(before) === JSON.stringify(after), 'Rejected settings must not partially persist');
    return 'Removed flags are neither exposed nor accepted';
  });

  await check('SET-006', 'Business settings', 'ADMIN edits privacy settings', '200 and privacy values persist', async () => {
    const privacyContactEmail = `${runId}-privacy@vetlite.local`;
    const sensitivePrivacyText = `${runId}-privacy-sensitive-policy-text`;
    const response = await api<{
      privacySettings: {
        activePurposes: Array<{ name: string }>;
        communicationChannels: Array<{ name: string }>;
        externalProviders: Array<{ name: string }>;
        privacyContactEmail: string | null;
        retentionSummary: string | null;
      };
    }>('PATCH', '/business-settings', {
      token: adminToken,
      body: {
        privacySettings: {
          activePurposes: [
            {
              active: true,
              description: 'Agenda y seguimiento operativo.',
              name: 'Gestion de citas',
            },
          ],
          communicationChannels: [
            {
              active: true,
              name: 'Email',
              purpose: 'Avisos operativos.',
            },
          ],
          externalProviders: [
            {
              active: true,
              dataCategories: 'Email de contacto.',
              name: 'Proveedor declarado QA',
              purpose: 'Comunicaciones operativas.',
            },
          ],
          policyLastUpdatedAt: '2026-07-03',
          policyVersion: 'qa-v1',
          privacyContactEmail,
          privacyContactName: 'Responsable QA',
          retentionSummary: sensitivePrivacyText,
          rightsRequestInstructions:
            'Solicitudes al contacto de privacidad indicado.',
        },
      },
    });
    assertStatus(response.status, 200);
    assert(
      response.json.data?.privacySettings.privacyContactEmail ===
        privacyContactEmail,
      'privacy contact email must persist',
    );
    assert(
      response.json.data?.privacySettings.activePurposes.length === 1,
      'privacy purposes must persist',
    );

    const persisted = await api<{
      privacySettings: {
        retentionSummary: string | null;
      };
    }>('GET', '/business-settings', {
      token: adminToken,
    });
    assertStatus(persisted.status, 200);
    assert(
      persisted.json.data?.privacySettings.retentionSummary ===
        sensitivePrivacyText,
      'privacy settings must persist after reload',
    );

    const auditEvent = await prisma.systemEvent.findFirst({
      where: {
        action: 'business_settings.privacy_updated',
        entityType: 'BusinessSettings',
        entityId: 'default',
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    const auditMetadata = JSON.stringify(auditEvent?.metadata ?? {});
    assert(Boolean(auditEvent), 'privacy update audit event must be recorded');
    assert(
      auditMetadata.includes('purposesCount'),
      'privacy audit metadata must include counts',
    );
    assert(
      !auditMetadata.includes(privacyContactEmail),
      'privacy audit metadata must not store full email',
    );
    assert(
      !auditMetadata.includes(sensitivePrivacyText),
      'privacy audit metadata must not store long text',
    );
    return 'Privacy settings persisted and audit metadata stayed minimal';
  });

  await check('SET-007', 'Business settings', 'Invalid privacy email is rejected', '400 VALIDATION_ERROR', async () => {
    const response = await api('PATCH', '/business-settings', {
      token: adminToken,
      body: {
        privacySettings: {
          privacyContactEmail: 'not-an-email',
        },
      },
    });
    assertError(response, 400, 'VALIDATION_ERROR');
    return '400 VALIDATION_ERROR';
  });

  await check('SET-008', 'Business settings', 'Invalid privacy payload is rejected', '400 VALIDATION_ERROR for long text and unknown keys', async () => {
    const tooLong = 'x'.repeat(1001);
    const longResponse = await api('PATCH', '/business-settings', {
      token: adminToken,
      body: {
        privacySettings: {
          retentionSummary: tooLong,
        },
      },
    });
    assertError(longResponse, 400, 'VALIDATION_ERROR');

    const unknownKeyResponse = await api('PATCH', '/business-settings', {
      token: adminToken,
      body: {
        privacySettings: {
          activePurposes: [
            {
              active: true,
              name: 'Gestion de citas',
              secretToken: 'must-not-pass',
            },
          ],
        },
      },
    });
    assertError(unknownKeyResponse, 400, 'VALIDATION_ERROR');
    return 'Long payload and unknown nested keys rejected';
  });
}

async function runUserAdministrationTests(): Promise<void> {
  const temporaryPassword = 'VetLite-QA-Temp-789!';

  await check('USR-001', 'Users', 'ADMIN can list users without passwordHash', '200 users and no credential hashes', async () => {
    const response = await api<Array<{ id: string }>>('GET', '/users', {
      token: adminToken,
    });
    assertStatus(response.status, 200);
    const serialized = JSON.stringify(response.json);
    assert(response.json.data?.some((user) => user.id === adminUserId) === true, 'admin must be listed');
    assert(!serialized.includes('passwordHash'), 'users response must not expose passwordHash');
    return 'ADMIN listed users safely';
  });

  await check('USR-002', 'Users', 'STAFF cannot administer users', '403 AUTH_ROLE_DENIED', async () => {
    const response = await api('GET', '/users', { token: staffToken });
    assertError(response, 403, 'AUTH_ROLE_DENIED');
    return 'STAFF blocked from /users';
  });

  await check('USR-003', 'Users', 'ADMIN can read role permission matrix', '200 ADMIN/STAFF matrix from canonical permissions', async () => {
    const response = await api<{
      permissions: Array<{ key: string; label: string; module: string }>;
      rolePermissions: Array<{ permissions: string[]; role: string }>;
      roles: Array<{ role: string }>;
    }>('GET', '/users/role-permissions', {
      token: adminToken,
    });
    assertStatus(response.status, 200);

    const matrix = required(response.json.data, 'role permissions matrix');
    const canonical = new Set<string>(CANONICAL_PERMISSIONS);
    const adminPermissions = required(
      matrix.rolePermissions.find((item) => item.role === 'ADMIN')?.permissions,
      'ADMIN permissions',
    );
    const staffPermissions = required(
      matrix.rolePermissions.find((item) => item.role === 'STAFF')?.permissions,
      'STAFF permissions',
    );

    assert(matrix.roles.some((role) => role.role === 'ADMIN'), 'ADMIN role must be listed');
    assert(matrix.roles.some((role) => role.role === 'STAFF'), 'STAFF role must be listed');
    assert(adminPermissions.includes(PERMISSIONS.usersManage), 'ADMIN must include users.manage');
    assert(staffPermissions.includes(PERMISSIONS.customersRead), 'STAFF must include customers.read');
    assert(!staffPermissions.includes(PERMISSIONS.usersManage), 'STAFF must not include users.manage');
    assert(
      matrix.permissions.every((permission) => canonical.has(permission.key)),
      'permission metadata must only include canonical permissions',
    );
    assert(
      [...adminPermissions, ...staffPermissions].every((permission) => canonical.has(permission)),
      'role permissions must only include canonical permissions',
    );
    assert(!JSON.stringify(response.json).includes('passwordHash'), 'matrix must not expose passwordHash');
    assert(!JSON.stringify(response.json).includes('storageKey'), 'matrix must not expose storageKey');
    assert(!JSON.stringify(response.json).includes(initialPassword), 'matrix must not expose passwords');
    return 'ADMIN read canonical read-only role permission matrix';
  });

  await check('USR-004', 'Users', 'STAFF cannot read role permission matrix', '403 AUTH_ROLE_DENIED', async () => {
    const response = await api('GET', '/users/role-permissions', {
      token: staffToken,
    });
    assertError(response, 403, 'AUTH_ROLE_DENIED');
    return 'STAFF blocked from role permission matrix';
  });

  await check('USR-005', 'Users', 'ADMIN can create STAFF with temporary password', '201 created, Argon2 hash stored, login works', async () => {
    const response = await api<{ id: string; email: string; role: string }>('POST', '/users', {
      token: adminToken,
      body: {
        name: 'QA Managed Staff',
        email: `${runId}-managed@vetlite.local`,
        role: 'STAFF',
        temporaryPassword,
      },
    });
    assertStatus(response.status, 201);
    managedUserId = required(response.json.data?.id, 'managed user id');
    assert(response.json.data?.role === 'STAFF', 'created role must be STAFF');
    assert(!JSON.stringify(response.json).includes('passwordHash'), 'create response must not expose hash');

    const stored = await prisma.user.findUnique({ where: { id: managedUserId } });
    assert(stored?.passwordHash.startsWith('$argon2id$') === true, 'stored password must be Argon2id');
    await login(`${runId}-managed@vetlite.local`, temporaryPassword);
    return 'Created STAFF with hashed temporary password and usable login';
  });

  await check('USR-006', 'Users', 'ADMIN can edit, deactivate and reactivate user', '200 updates and audit actions recorded', async () => {
    const edited = await api<{ name: string; role: string }>('PATCH', `/users/${managedUserId}`, {
      token: adminToken,
      body: { name: 'QA Managed Admin', role: 'ADMIN' },
    });
    assertStatus(edited.status, 200);
    assert(edited.json.data?.name === 'QA Managed Admin', 'name must update');
    assert(edited.json.data?.role === 'ADMIN', 'role must update');

    const deactivated = await api<{ active: boolean }>('PATCH', `/users/${managedUserId}`, {
      token: adminToken,
      body: { active: false },
    });
    assertStatus(deactivated.status, 200);
    assert(deactivated.json.data?.active === false, 'user must be inactive');
    assertError(
      await api('POST', '/auth/login', {
        body: { email: `${runId}-managed@vetlite.local`, password: temporaryPassword },
      }),
      401,
      'AUTH_INVALID_CREDENTIALS',
    );

    const reactivated = await api<{ active: boolean }>('PATCH', `/users/${managedUserId}`, {
      token: adminToken,
      body: { active: true },
    });
    assertStatus(reactivated.status, 200);
    assert(reactivated.json.data?.active === true, 'user must reactivate');

    const actions = await prisma.systemEvent.findMany({
      where: {
        entityId: managedUserId,
        action: { in: ['user.updated', 'user.deactivated', 'user.activated'] },
      },
      select: { action: true },
    });
    for (const action of ['user.updated', 'user.deactivated', 'user.activated']) {
      assert(actions.some((event) => event.action === action), `${action} must be audited`);
    }
    return 'Edited, deactivated, reactivated and audited';
  });

  await check('USR-007', 'Users', 'Professionals endpoint returns only active selectable users', '200 active users only; inactive excluded; STAFF can read', async () => {
    await api('PATCH', `/users/${managedUserId}`, {
      token: adminToken,
      body: { active: false },
    });

    const adminView = await api<Array<{ active: boolean; id: string }>>('GET', '/users/professionals', {
      token: adminToken,
    });
    assertStatus(adminView.status, 200);
    assert(adminView.json.data?.every((user) => user.active) === true, 'professionals must all be active');
    assert(adminView.json.data?.some((user) => user.id === inactiveUserId) === false, 'seed inactive user must be excluded');
    assert(adminView.json.data?.some((user) => user.id === managedUserId) === false, 'deactivated managed user must be excluded');
    assert(!JSON.stringify(adminView.json).includes('passwordHash'), 'professionals must not expose hashes');

    const staffView = await api('GET', '/users/professionals', { token: staffToken });
    assertStatus(staffView.status, 200);
    return 'Only active professionals returned and STAFF may read selector endpoint';
  });

  await check('USR-008', 'Users', 'User validation and unique email are enforced', '400 invalid role/password and 409 duplicate email', async () => {
    const invalid = await api('POST', '/users', {
      token: adminToken,
      body: {
        name: 'Invalid',
        email: `${runId}-invalid@vetlite.local`,
        role: 'OWNER',
        temporaryPassword: 'short',
      },
    });
    assertError(invalid, 400, 'VALIDATION_ERROR');

    const duplicate = await api('POST', '/users', {
      token: adminToken,
      body: {
        name: 'Duplicate',
        email: `${runId}-admin@vetlite.local`,
        role: 'STAFF',
        temporaryPassword,
      },
    });
    assertError(duplicate, 409, 'USER_EMAIL_ALREADY_EXISTS');
    return 'Validation and unique email enforced';
  });

  await check('USR-009', 'Users', 'Last active ADMIN cannot be deactivated or downgraded', '409 USER_LAST_ACTIVE_ADMIN_REQUIRED and safe audit event', async () => {
    const otherActiveAdmins = await prisma.user.findMany({
      where: {
        active: true,
        role: UserRole.ADMIN,
        id: { not: adminUserId },
      },
      select: { id: true },
    });

    try {
      if (otherActiveAdmins.length > 0) {
        await prisma.user.updateMany({
          where: { id: { in: otherActiveAdmins.map((user) => user.id) } },
          data: { active: false },
        });
      }

      const deactivate = await api('PATCH', `/users/${adminUserId}`, {
        token: adminToken,
        body: { active: false },
      });
      assertError(deactivate, 409, 'USER_LAST_ACTIVE_ADMIN_REQUIRED');

      const downgrade = await api('PATCH', `/users/${adminUserId}`, {
        token: adminToken,
        body: { role: 'STAFF' },
      });
      assertError(downgrade, 409, 'USER_LAST_ACTIVE_ADMIN_REQUIRED');
    } finally {
      if (otherActiveAdmins.length > 0) {
        await prisma.user.updateMany({
          where: { id: { in: otherActiveAdmins.map((user) => user.id) } },
          data: { active: true },
        });
      }
    }

    const blockedEvents = await prisma.systemEvent.findMany({
      where: {
        action: 'user.admin_rule_blocked',
        actorUserId: adminUserId,
        entityId: adminUserId,
      },
      select: { metadata: true },
    });
    const serialized = JSON.stringify(blockedEvents);
    assert(serialized.includes('USER_LAST_ACTIVE_ADMIN_REQUIRED'), 'blocked admin rule must be audited');
    assert(!serialized.includes('passwordHash'), 'blocked admin audit must not expose passwordHash');
    return 'Last active ADMIN deactivation and downgrade blocked';
  });

  await check('USR-010', 'Users', 'ADMIN can edit own name but not self-deactivate or self-change role', '200 name update; 409 self action errors', async () => {
    const secondAdmin = await api<{ active: boolean; role: string }>('PATCH', `/users/${managedUserId}`, {
      token: adminToken,
      body: { active: true, role: 'ADMIN' },
    });
    assertStatus(secondAdmin.status, 200);
    assert(secondAdmin.json.data?.active === true, 'second admin must be active');
    assert(secondAdmin.json.data?.role === 'ADMIN', 'second admin role must be ADMIN');

    const renamedSelf = await api<{ name: string }>('PATCH', `/users/${adminUserId}`, {
      token: adminToken,
      body: { name: 'QA Regression Admin Renamed' },
    });
    assertStatus(renamedSelf.status, 200);
    assert(renamedSelf.json.data?.name === 'QA Regression Admin Renamed', 'admin must edit own name');

    const selfDeactivate = await api('PATCH', `/users/${adminUserId}`, {
      token: adminToken,
      body: { active: false },
    });
    assertError(selfDeactivate, 409, 'USER_SELF_DEACTIVATION_BLOCKED');

    const selfDowngrade = await api('PATCH', `/users/${adminUserId}`, {
      token: adminToken,
      body: { role: 'STAFF' },
    });
    assertError(selfDowngrade, 409, 'USER_SELF_ROLE_CHANGE_BLOCKED');

    const restoredName = await api<{ name: string }>('PATCH', `/users/${adminUserId}`, {
      token: adminToken,
      body: { name: 'QA Regression Admin' },
    });
    assertStatus(restoredName.status, 200);
    assert(restoredName.json.data?.name === 'QA Regression Admin', 'admin name must be restored for later snapshots');

    return 'Own name edit allowed; self active/role changes blocked';
  });

  await check('USR-011', 'Users', 'With two ADMIN users, one ADMIN can downgrade and deactivate the other', '200 downgrade and deactivate while another ADMIN remains active', async () => {
    const downgraded = await api<{ role: string }>('PATCH', `/users/${managedUserId}`, {
      token: adminToken,
      body: { role: 'STAFF' },
    });
    assertStatus(downgraded.status, 200);
    assert(downgraded.json.data?.role === 'STAFF', 'other admin must downgrade to STAFF');

    const promoted = await api<{ active: boolean; role: string }>('PATCH', `/users/${managedUserId}`, {
      token: adminToken,
      body: { active: true, role: 'ADMIN' },
    });
    assertStatus(promoted.status, 200);
    assert(promoted.json.data?.active === true, 'other admin must be active again');
    assert(promoted.json.data?.role === 'ADMIN', 'other admin must be promoted again');

    const deactivated = await api<{ active: boolean }>('PATCH', `/users/${managedUserId}`, {
      token: adminToken,
      body: { active: false },
    });
    assertStatus(deactivated.status, 200);
    assert(deactivated.json.data?.active === false, 'other admin can be deactivated');
    return 'Other ADMIN downgraded and deactivated while current ADMIN remains';
  });
}

async function runCrudTests(): Promise<{
  tutorId: string;
  petId: string;
  serviceId: string;
  appointmentId: string;
  clinicalRecordId: string;
  reminderId: string;
}> {
  const tutor = await checkData<{ id: string }>('CRUD-001', 'Tutors', 'Create, search and update tutor', '201 then searchable and editable', async () => {
    const created = await api<{ id: string }>('POST', '/tutors', {
      token: adminToken,
      body: {
        firstName: 'QA',
        lastName: runId,
        phone: '+56911111111',
        email: `${runId}-tutor@vetlite.local`,
        notes: `${runId}-tutor-note`,
      },
    });
    assertStatus(created.status, 201);
    const id = required(created.json.data?.id, 'created tutor id');
    entityIds.add(id);

    const search = await api<Array<{ id: string }>>('GET', `/tutors?search=${encodeURIComponent(runId)}`, {
      token: adminToken,
    });
    assertStatus(search.status, 200);
    assert(search.json.data?.some((item) => item.id === id) === true, 'search must find tutor');

    const updated = await api('PATCH', `/tutors/${id}`, {
      token: adminToken,
      body: { phone: '+56922222222' },
    });
    assertStatus(updated.status, 200);
    return { actual: 'Tutor created, found and updated', data: { id } };
  });

  await check('CRUD-002', 'Tutors', 'Tutor validation and uniqueness', '400 invalid payload and 409 duplicate email', async () => {
    const invalid = await api('POST', '/tutors', {
      token: adminToken,
      body: { firstName: 'Incomplete' },
    });
    assertError(invalid, 400, 'VALIDATION_ERROR');
    const duplicate = await api('POST', '/tutors', {
      token: adminToken,
      body: {
        firstName: 'Duplicate',
        lastName: 'QA',
        phone: '+56933333333',
        email: `${runId}-tutor@vetlite.local`,
      },
    });
    assertError(duplicate, 409, 'TUTOR_EMAIL_ALREADY_EXISTS');
    return 'Validation and unique email enforced';
  });

  await check(
    'CRUD-002B',
    'Customers',
    'Customer API aliases tutor CRUD',
    '201 via /customers, visible via /tutors, then editable and deletable',
    async () => {
    const created = await api<{ id: string }>('POST', '/customers', {
      token: adminToken,
      body: {
        firstName: 'Customer',
        lastName: runId,
        phone: '+56944444444',
        email: `${runId}-customer@vetlite.local`,
        notes: `${runId}-customer-note`,
      },
    });
    assertStatus(created.status, 201);
    const id = required(created.json.data?.id, 'created customer id');
    entityIds.add(id);

    const customersSearch = await api<Array<{ id: string }>>(
      'GET',
      `/customers?search=${encodeURIComponent(runId)}`,
      {
        token: adminToken,
      },
    );
    assertStatus(customersSearch.status, 200);
    assert(
      customersSearch.json.data?.some((item) => item.id === id) === true,
      'customers search must find customer',
    );

    const tutorLookup = await api<{ id: string }>('GET', `/tutors/${id}`, {
      token: adminToken,
    });
    assertStatus(tutorLookup.status, 200);
    assert(tutorLookup.json.data?.id === id, 'customer alias must reuse tutor records');

    const updated = await api('PATCH', `/customers/${id}`, {
      token: adminToken,
      body: { phone: '+56955555555' },
    });
    assertStatus(updated.status, 200);

    const removed = await api('DELETE', `/customers/${id}`, {
      token: adminToken,
    });
    assertStatus(removed.status, 200);
      return 'Customer alias reuses Tutor persistence and rules';
    },
  );

  const pet = await checkData<{ id: string }>('CRUD-003', 'Pets', 'Create, search and update pet', '201 then searchable and editable', async () => {
    const created = await api<{ id: string }>('POST', '/pets', {
      token: adminToken,
      body: {
        name: `Pet ${runId}`,
        species: 'Perro',
        sex: 'FEMALE',
        weightKg: 10.5,
        tutorId: tutor.id,
      },
    });
    assertStatus(created.status, 201);
    const id = required(created.json.data?.id, 'created pet id');
    entityIds.add(id);
    const search = await api<Array<{ id: string }>>('GET', `/pets?search=${encodeURIComponent(runId)}`, {
      token: adminToken,
    });
    assert(search.json.data?.some((item) => item.id === id) === true, 'search must find pet');
    const updated = await api('PATCH', `/pets/${id}`, {
      token: adminToken,
      body: { weightKg: 11.2 },
    });
    assertStatus(updated.status, 200);
    return { actual: 'Pet created, found and updated', data: { id } };
  });

  await check('CRUD-004', 'Pets', 'Pet rejects missing tutor and invalid enum', '404 TUTOR_NOT_FOUND and 400 VALIDATION_ERROR', async () => {
    const missingTutor = await api('POST', '/pets', {
      token: adminToken,
      body: { name: 'No tutor', species: 'Dog', tutorId: 'missing-tutor' },
    });
    assertError(missingTutor, 404, 'TUTOR_NOT_FOUND');
    const invalidEnum = await api('PATCH', `/pets/${pet.id}`, {
      token: adminToken,
      body: { sex: 'INVALID' },
    });
    assertError(invalidEnum, 400, 'VALIDATION_ERROR');
    return 'Relations and enum validation enforced';
  });

  await check(
    'CRUD-004B',
    'Subjects',
    'Subject API aliases pet CRUD with customerId',
    '201 via /subjects with customerId, visible via /pets, legacy tutorId accepted, conflicting aliases rejected',
    async () => {
      const created = await api<{ id: string; tutorId: string }>('POST', '/subjects', {
        token: adminToken,
        body: {
          name: `Subject ${runId}`,
          species: 'Gato',
          sex: 'MALE',
          weightKg: 5.25,
          customerId: tutor.id,
        },
      });
      assertStatus(created.status, 201);
      const id = required(created.json.data?.id, 'created subject id');
      entityIds.add(id);
      assert(created.json.data?.tutorId === tutor.id, 'subject must persist customerId as tutorId');

      const subjectsSearch = await api<Array<{ id: string }>>(
        'GET',
        `/subjects?search=${encodeURIComponent(runId)}`,
        { token: adminToken },
      );
      assertStatus(subjectsSearch.status, 200);
      assert(
        subjectsSearch.json.data?.some((item) => item.id === id) === true,
        'subjects search must find subject',
      );

      const petLookup = await api<{ id: string }>('GET', `/pets/${id}`, {
        token: adminToken,
      });
      assertStatus(petLookup.status, 200);
      assert(petLookup.json.data?.id === id, 'subject alias must reuse pet records');

      assertStatus(
        (
          await api('PATCH', `/subjects/${id}`, {
            token: adminToken,
            body: { customerId: tutor.id, weightKg: 5.5 },
          })
        ).status,
        200,
      );
      assertStatus(
        (
          await api('PATCH', `/subjects/${id}`, {
            token: adminToken,
            body: { tutorId: tutor.id, notes: `${runId}-legacy-tutor-id` },
          })
        ).status,
        200,
      );

      const conflictingAliases = await api('PATCH', `/subjects/${id}`, {
        token: adminToken,
        body: {
          customerId: tutor.id,
          tutorId: `${runId}-different-tutor`,
        },
      });
      assertError(conflictingAliases, 400, 'VALIDATION_ERROR');

      const removed = await api('DELETE', `/subjects/${id}`, {
        token: adminToken,
      });
      assertStatus(removed.status, 200);
      return 'Subject alias reuses Pet persistence and maps customerId to tutorId';
    },
  );

  const service = await checkData<{ id: string }>('CRUD-005', 'Services', 'Create and update service', '201 then editable', async () => {
    const created = await api<{ id: string }>('POST', '/services', {
      token: adminToken,
      body: {
        name: `Service ${runId}`,
        durationMinutes: 30,
        priceCents: 2500000,
      },
    });
    assertStatus(created.status, 201);
    const id = required(created.json.data?.id, 'created service id');
    entityIds.add(id);
    const updated = await api('PATCH', `/services/${id}`, {
      token: adminToken,
      body: { active: false },
    });
    assertStatus(updated.status, 200);
    return { actual: 'Service created and updated', data: { id } };
  });

  await check('CRUD-006', 'Services', 'Service validation and uniqueness', '400 invalid duration and 409 duplicate name', async () => {
    const invalid = await api('POST', '/services', {
      token: adminToken,
      body: { name: `Invalid ${runId}`, durationMinutes: 0 },
    });
    assertError(invalid, 400, 'VALIDATION_ERROR');
    const duplicate = await api('POST', '/services', {
      token: adminToken,
      body: { name: `Service ${runId}`, durationMinutes: 10 },
    });
    assertError(duplicate, 409, 'SERVICE_NAME_ALREADY_EXISTS');
    return 'Validation and unique name enforced';
  });

  const startAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  startAt.setUTCMinutes(0, 0, 0);
  const endAt = new Date(startAt.getTime() + 30 * 60 * 1000);
  const appointment = await checkData<{ id: string }>('CRUD-007', 'Appointments', 'Create, filter and update appointment', '201, range filter includes it, then editable', async () => {
    const created = await api<{ id: string }>('POST', '/appointments', {
      token: adminToken,
      body: {
        startAt: startAt.toISOString(),
        endAt: endAt.toISOString(),
        reason: `QA appointment ${runId}`,
        petId: pet.id,
        serviceId: service.id,
      },
    });
    assertStatus(created.status, 201);
    const id = required(created.json.data?.id, 'created appointment id');
    entityIds.add(id);
    const from = new Date(startAt.getTime() - 60_000).toISOString();
    const to = new Date(endAt.getTime() + 60_000).toISOString();
    const filtered = await api<Array<{ id: string }>>(
      'GET',
      `/appointments?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
      { token: adminToken },
    );
    assert(filtered.json.data?.some((item) => item.id === id) === true, 'range must include appointment');
    const updated = await api('PATCH', `/appointments/${id}`, {
      token: adminToken,
      body: { status: 'CONFIRMED' },
    });
    assertStatus(updated.status, 200);
    return { actual: 'Appointment created, filtered and updated', data: { id } };
  });

  await check('CRUD-008', 'Appointments', 'Appointment time rules are enforced', '400 invalid range and 409 overlapping appointment', async () => {
    const invalid = await api('POST', '/appointments', {
      token: adminToken,
      body: {
        startAt: endAt.toISOString(),
        endAt: startAt.toISOString(),
        petId: pet.id,
      },
    });
    assertError(invalid, 400, 'APPOINTMENT_INVALID_TIME_RANGE');
    const conflict = await api('POST', '/appointments', {
      token: adminToken,
      body: {
        startAt: new Date(startAt.getTime() + 5 * 60_000).toISOString(),
        endAt: new Date(endAt.getTime() + 5 * 60_000).toISOString(),
        petId: pet.id,
      },
    });
    assertError(conflict, 409, 'APPOINTMENT_TIME_CONFLICT');
    return 'Invalid and conflicting ranges rejected';
  });

  await check(
    'CRUD-008B',
    'Bookings',
    'Booking API aliases appointment CRUD with subjectId',
    '201 via /bookings with subjectId, visible via /appointments, legacy petId accepted, conflicting aliases rejected',
    async () => {
      const bookingStartAt = new Date(startAt.getTime() + 2 * 60 * 60 * 1000);
      const bookingEndAt = new Date(bookingStartAt.getTime() + 30 * 60 * 1000);
      const created = await api<{ id: string; petId: string }>('POST', '/bookings', {
        token: adminToken,
        body: {
          startAt: bookingStartAt.toISOString(),
          endAt: bookingEndAt.toISOString(),
          reason: `QA booking ${runId}`,
          subjectId: pet.id,
          serviceId: service.id,
        },
      });
      assertStatus(created.status, 201);
      const id = required(created.json.data?.id, 'created booking id');
      entityIds.add(id);
      assert(created.json.data?.petId === pet.id, 'booking must persist subjectId as petId');

      const from = new Date(bookingStartAt.getTime() - 60_000).toISOString();
      const to = new Date(bookingEndAt.getTime() + 60_000).toISOString();
      const filtered = await api<Array<{ id: string }>>(
        'GET',
        `/bookings?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
        { token: adminToken },
      );
      assertStatus(filtered.status, 200);
      assert(
        filtered.json.data?.some((item) => item.id === id) === true,
        'bookings range must include booking',
      );

      const appointmentLookup = await api<{ id: string }>('GET', `/appointments/${id}`, {
        token: adminToken,
      });
      assertStatus(appointmentLookup.status, 200);
      assert(
        appointmentLookup.json.data?.id === id,
        'booking alias must reuse appointment records',
      );

      assertStatus(
        (
          await api('PATCH', `/bookings/${id}`, {
            token: adminToken,
            body: { subjectId: pet.id, status: 'CONFIRMED' },
          })
        ).status,
        200,
      );
      assertStatus(
        (
          await api('PATCH', `/bookings/${id}`, {
            token: adminToken,
            body: { petId: pet.id, reason: `${runId}-legacy-pet-id` },
          })
        ).status,
        200,
      );

      const conflictingAliases = await api('PATCH', `/bookings/${id}`, {
        token: adminToken,
        body: {
          subjectId: pet.id,
          petId: `${runId}-different-pet`,
        },
      });
      assertError(conflictingAliases, 400, 'VALIDATION_ERROR');

      const removed = await api('DELETE', `/bookings/${id}`, {
        token: adminToken,
      });
      assertStatus(removed.status, 200);
      return 'Booking alias reuses Appointment persistence and maps subjectId to petId';
    },
  );

  const clinical = await checkData<{ id: string }>('CRUD-009', 'Clinical records', 'Create and update independent clinical record', '201 with authenticated creator then editable', async () => {
    const created = await api<{ id: string; createdById: string; workSessionId: string | null }>('POST', '/clinical-records', {
      token: adminToken,
      body: {
        title: `Clinical ${runId}`,
        notes: sensitiveClinicalText,
        diagnosis: `${sensitiveClinicalText}-diagnosis`,
        treatment: `${sensitiveClinicalText}-treatment`,
        petId: pet.id,
      },
    });
    assertStatus(created.status, 201);
    const id = required(created.json.data?.id, 'created clinical record id');
    entityIds.add(id);
    assert(created.json.data?.createdById === adminUserId, 'authenticated user must be creator');
    assert(created.json.data?.workSessionId === null, 'independent clinical record must remain unlinked');
    const updated = await api('PATCH', `/clinical-records/${id}`, {
      token: adminToken,
      body: { title: `Clinical updated ${runId}` },
    });
    assertStatus(updated.status, 200);
    return { actual: 'Independent clinical record created with actor and updated', data: { id } };
  });

  await check(
    'CRUD-009B',
    'Subject records',
    'SubjectRecord API aliases clinical record CRUD with subjectId',
    '201 via /subject-records with subjectId, visible via /clinical-records, legacy petId accepted, conflicting aliases rejected',
    async () => {
      const created = await api<{ id: string; petId: string; createdById: string }>(
        'POST',
        '/subject-records',
        {
          token: adminToken,
          body: {
            title: `Subject record ${runId}`,
            notes: `${sensitiveClinicalText}-subject-record`,
            diagnosis: `${sensitiveClinicalText}-subject-record-diagnosis`,
            treatment: `${sensitiveClinicalText}-subject-record-treatment`,
            subjectId: pet.id,
          },
        },
      );
      assertStatus(created.status, 201);
      const id = required(created.json.data?.id, 'created subject record id');
      entityIds.add(id);
      assert(created.json.data?.petId === pet.id, 'subject record must persist subjectId as petId');
      assert(created.json.data?.createdById === adminUserId, 'authenticated user must be creator');

      const subjectRecords = await api<Array<{ id: string }>>('GET', '/subject-records', {
        token: adminToken,
      });
      assertStatus(subjectRecords.status, 200);
      assert(
        subjectRecords.json.data?.some((item) => item.id === id) === true,
        'subject records list must include created record',
      );

      const clinicalLookup = await api<{ id: string }>('GET', `/clinical-records/${id}`, {
        token: adminToken,
      });
      assertStatus(clinicalLookup.status, 200);
      assert(
        clinicalLookup.json.data?.id === id,
        'subject record alias must reuse clinical record records',
      );

      assertStatus(
        (
          await api('PATCH', `/subject-records/${id}`, {
            token: adminToken,
            body: { subjectId: pet.id, title: `Subject record updated ${runId}` },
          })
        ).status,
        200,
      );
      assertStatus(
        (
          await api('PATCH', `/subject-records/${id}`, {
            token: adminToken,
            body: { petId: pet.id, treatment: `${sensitiveClinicalText}-legacy-pet-id` },
          })
        ).status,
        200,
      );

      const conflictingAliases = await api('PATCH', `/subject-records/${id}`, {
        token: adminToken,
        body: {
          subjectId: pet.id,
          petId: `${runId}-different-pet`,
        },
      });
      assertError(conflictingAliases, 400, 'VALIDATION_ERROR');

      const removed = await api('DELETE', `/subject-records/${id}`, {
        token: adminToken,
      });
      assertStatus(removed.status, 200);
      return 'SubjectRecord alias reuses ClinicalRecord persistence and maps subjectId to petId';
    },
  );

  const reminder = await checkData<{ id: string }>('CRUD-010', 'Reminders', 'Create and complete reminder', '201 then status DONE', async () => {
    const created = await api<{ id: string }>('POST', '/reminders', {
      token: adminToken,
      body: {
        title: `Reminder ${runId}`,
        notes: `${runId}-reminder-note`,
        dueAt: new Date(endAt.getTime() + 24 * 60 * 60 * 1000).toISOString(),
        petId: pet.id,
        appointmentId: appointment.id,
      },
    });
    assertStatus(created.status, 201);
    const id = required(created.json.data?.id, 'created reminder id');
    entityIds.add(id);
    const updated = await api<{ status: string }>('PATCH', `/reminders/${id}`, {
      token: adminToken,
      body: { status: 'DONE' },
    });
    assertStatus(updated.status, 200);
    assert(updated.json.data?.status === 'DONE', 'reminder status must be DONE');
    return { actual: 'Reminder created and completed', data: { id } };
  });

  await check('RBAC-001', 'Roles', 'STAFF cannot delete sensitive CRUD records', '403 AUTH_ROLE_DENIED for seven routes', async () => {
    for (const route of [
      `/tutors/${tutor.id}`,
      `/pets/${pet.id}`,
      `/appointments/${appointment.id}`,
      `/services/${service.id}`,
      `/clinical-records/${clinical.id}`,
      `/subject-records/${clinical.id}`,
      `/reminders/${reminder.id}`,
    ]) {
      const response = await api('DELETE', route, { token: staffToken });
      assertError(response, 403, 'AUTH_ROLE_DENIED');
    }
    return 'STAFF denied on seven sensitive delete routes';
  });

  await check('CRUD-011', 'Relations', 'Protected deletes detect related records', '409 relationship conflicts', async () => {
    assertError(await api('DELETE', `/tutors/${tutor.id}`, { token: adminToken }), 409, 'TUTOR_HAS_PETS');
    assertError(await api('DELETE', `/pets/${pet.id}`, { token: adminToken }), 409, 'PET_HAS_RELATIONS');
    assertError(await api('DELETE', `/appointments/${appointment.id}`, { token: adminToken }), 409, 'APPOINTMENT_HAS_REMINDERS');
    assertError(await api('DELETE', `/services/${service.id}`, { token: adminToken }), 409, 'SERVICE_HAS_APPOINTMENTS');
    return 'Four relationship conflicts enforced';
  });

  return {
    tutorId: tutor.id,
    petId: pet.id,
    serviceId: service.id,
    appointmentId: appointment.id,
    clinicalRecordId: clinical.id,
    reminderId: reminder.id,
  };
}

async function runWorkSessionTests(entities: {
  tutorId: string;
  petId: string;
  serviceId: string;
  appointmentId: string;
}): Promise<void> {
  const rangeStart = new Date(Date.now() - 60_000);
  const workSessionIds: string[] = [];
  let completedDirectWorkSessionId = '';

  await check('WS-001', 'WorkSessions', 'WorkSession routes require JWT', '401 AUTH_TOKEN_REQUIRED', async () => {
    const response = await api('GET', '/work-sessions');
    assertError(response, 401, 'AUTH_TOKEN_REQUIRED');
    return 'Missing token rejected';
  });

  const directDefault = await checkData<{ id: string }>(
    'WS-002',
    'WorkSessions',
    'Direct attention derives tutor, snapshots and default professional',
    '201 with server-derived values; client snapshots rejected',
    async () => {
      const created = await api<{
        id: string;
        petId: string;
        tutorId: string;
        professionalId: string;
        petNameSnapshot: string;
        petSpeciesSnapshot: string;
        tutorNameSnapshot: string;
        tutorPhoneSnapshot: string;
        tutorEmailSnapshot: string | null;
        professionalNameSnapshot: string;
      }>('POST', '/work-sessions/direct', {
        token: staffToken,
        body: {
          petId: entities.petId,
        },
      });
      assertStatus(created.status, 201);
      const workSession = required(created.json.data, 'direct WorkSession');
      entityIds.add(workSession.id);
      workSessionIds.push(workSession.id);

      const pet = required(
        await prisma.pet.findUnique({
          where: { id: entities.petId },
          include: { tutor: true },
        }),
        'source pet',
      );
      const professional = required(
        await prisma.user.findUnique({ where: { id: staffUserId } }),
        'default professional',
      );
      assert(workSession.tutorId === pet.tutorId, 'tutor must derive from pet');
      assert(workSession.professionalId === staffUserId, 'STAFF must default to self');
      assert(workSession.petNameSnapshot === pet.name, 'pet name snapshot must derive from pet');
      assert(workSession.petSpeciesSnapshot === pet.species, 'pet species snapshot must derive from pet');
      assert(
        workSession.tutorNameSnapshot === `${pet.tutor.firstName} ${pet.tutor.lastName}`,
        'tutor name snapshot must derive from tutor',
      );
      assert(workSession.tutorPhoneSnapshot === pet.tutor.phone, 'tutor phone snapshot must derive from tutor');
      assert(workSession.tutorEmailSnapshot === pet.tutor.email, 'tutor email snapshot must derive from tutor');
      assert(
        workSession.professionalNameSnapshot === professional.name,
        'professional snapshot must derive from user',
      );

      const injected = await api('POST', '/work-sessions/direct', {
        token: adminToken,
        body: {
          petId: entities.petId,
          tutorId: 'arbitrary-tutor',
          petNameSnapshot: 'Arbitrary snapshot',
        },
      });
      assertError(injected, 400, 'VALIDATION_ERROR');

      return {
        actual: 'Derived snapshots and default professional verified; injected values rejected',
        data: { id: workSession.id },
      };
    },
  );

  const assignedByAdmin = await checkData<{ id: string }>(
    'WS-003',
    'WorkSessions',
    'Professional assignment follows ADMIN and STAFF rules',
    'ADMIN assigns active user; STAFF cannot assign another user',
    async () => {
      const assigned = await api<{ id: string; professionalId: string }>(
        'POST',
        '/work-sessions/direct',
        {
          token: adminToken,
          body: {
            petId: entities.petId,
            professionalId: staffUserId,
          },
        },
      );
      assertStatus(assigned.status, 201);
      const workSession = required(assigned.json.data, 'assigned WorkSession');
      entityIds.add(workSession.id);
      workSessionIds.push(workSession.id);
      assert(workSession.professionalId === staffUserId, 'ADMIN assignment must persist');

      const denied = await api('POST', '/work-sessions/direct', {
        token: staffToken,
        body: {
          petId: entities.petId,
          professionalId: adminUserId,
        },
      });
      assertError(denied, 403, 'WORK_SESSION_PROFESSIONAL_ASSIGNMENT_DENIED');

      return {
        actual: 'ADMIN assignment persisted and STAFF cross-assignment rejected',
        data: { id: workSession.id },
      };
    },
  );

  await check('WS-004', 'WorkSessions', 'Direct attention validates source records and active professional', '404 missing pet/professional and 409 inactive professional', async () => {
    assertError(
      await api('POST', '/work-sessions/direct', {
        token: adminToken,
        body: { petId: 'missing-pet' },
      }),
      404,
      'PET_NOT_FOUND',
    );
    assertError(
      await api('POST', '/work-sessions/direct', {
        token: adminToken,
        body: {
          petId: entities.petId,
          professionalId: 'missing-professional',
        },
      }),
      404,
      'WORK_SESSION_PROFESSIONAL_NOT_FOUND',
    );
    assertError(
      await api('POST', '/work-sessions/direct', {
        token: adminToken,
        body: {
          petId: entities.petId,
          professionalId: inactiveUserId,
        },
      }),
      409,
      'WORK_SESSION_PROFESSIONAL_INACTIVE',
    );
    return 'Missing records and inactive professional rejected';
  });

  const fromAppointment = await checkData<{ id: string }>(
    'WS-005',
    'WorkSessions',
    'Attention starts once from a valid appointment',
    '201, appointment remains CONFIRMED, duplicate rejected',
    async () => {
      const created = await api<{
        id: string;
        appointmentId: string | null;
        petId: string;
        tutorId: string;
        professionalId: string;
      }>('POST', `/work-sessions/from-appointment/${entities.appointmentId}`, {
        token: adminToken,
      });
      assertStatus(created.status, 201);
      const workSession = required(created.json.data, 'appointment WorkSession');
      entityIds.add(workSession.id);
      workSessionIds.push(workSession.id);
      assert(workSession.appointmentId === entities.appointmentId, 'appointment id must persist');
      assert(workSession.petId === entities.petId, 'pet must derive from appointment');
      assert(workSession.tutorId === entities.tutorId, 'tutor must derive from appointment pet');
      assert(workSession.professionalId === adminUserId, 'ADMIN must default to self');

      const appointment = required(
        await prisma.appointment.findUnique({ where: { id: entities.appointmentId } }),
        'source appointment',
      );
      assert(appointment.status === AppointmentStatus.CONFIRMED, 'appointment status must remain CONFIRMED');

      const duplicate = await api(
        'POST',
        `/work-sessions/from-appointment/${entities.appointmentId}`,
        {
          token: adminToken,
        },
      );
      assertError(duplicate, 409, 'WORK_SESSION_APPOINTMENT_ALREADY_USED');

      return {
        actual: 'Valid appointment used once without changing its status',
        data: { id: workSession.id },
      };
    },
  );

  await check('WS-006', 'WorkSessions', 'Appointment source validates existence and status', '404 missing and 409 for CANCELLED, NO_SHOW and COMPLETED', async () => {
    assertError(
      await api('POST', '/work-sessions/from-appointment/missing-appointment', {
        token: adminToken,
      }),
      404,
      'APPOINTMENT_NOT_FOUND',
    );

    for (const [index, status] of [
      AppointmentStatus.CANCELLED,
      AppointmentStatus.NO_SHOW,
      AppointmentStatus.COMPLETED,
    ].entries()) {
      const startAt = new Date(Date.now() + (index + 20) * 60 * 60 * 1000);
      const appointment = await prisma.appointment.create({
        data: {
          startAt,
          endAt: new Date(startAt.getTime() + 30 * 60 * 1000),
          status,
          petId: entities.petId,
          createdById: adminUserId,
        },
      });
      entityIds.add(appointment.id);
      const response = await api(
        'POST',
        `/work-sessions/from-appointment/${appointment.id}`,
        {
          token: adminToken,
        },
      );
      assertError(response, 409, 'WORK_SESSION_APPOINTMENT_STATUS_INVALID');
    }

    return 'Missing and all invalid appointment statuses rejected';
  });

  await check('WS-007', 'WorkSessions', 'List returns safe summaries and supports filters', '200 for status, IDs and dates; invalid range rejected', async () => {
    const rangeEnd = new Date(Date.now() + 60_000);
    const filters = [
      `status=IN_PROGRESS`,
      `petId=${encodeURIComponent(entities.petId)}`,
      `tutorId=${encodeURIComponent(entities.tutorId)}`,
      `professionalId=${encodeURIComponent(staffUserId)}`,
      `from=${encodeURIComponent(rangeStart.toISOString())}&to=${encodeURIComponent(rangeEnd.toISOString())}`,
    ];
    for (const filter of filters) {
      const response = await api<Array<{ id: string }>>(
        'GET',
        `/work-sessions?${filter}`,
        { token: adminToken },
      );
      assertStatus(response.status, 200);
      assert(
        response.json.data?.some((item) => item.id === directDefault.id) === true,
        `filter ${filter} must include expected WorkSession`,
      );
      const serialized = JSON.stringify(response.json.data);
      for (const forbidden of ['notes', 'diagnosis', 'treatment']) {
        assert(!serialized.includes(forbidden), `list must not expose ${forbidden}`);
      }
    }

    const ordered = await api<Array<{ status: string }>>('GET', '/work-sessions', {
      token: adminToken,
    });
    assertStatus(ordered.status, 200);
    let foundNonInProgress = false;
    for (const item of ordered.json.data ?? []) {
      if (item.status !== 'IN_PROGRESS') {
        foundNonInProgress = true;
      } else {
        assert(!foundNonInProgress, 'IN_PROGRESS WorkSessions must appear first');
      }
    }

    const invalidRange = await api(
      'GET',
      `/work-sessions?from=${encodeURIComponent(rangeEnd.toISOString())}&to=${encodeURIComponent(rangeStart.toISOString())}`,
      { token: adminToken },
    );
    assertError(invalidRange, 400, 'WORK_SESSION_FILTER_INVALID_RANGE');
    return 'All filters, safe summaries, ordering and date validation verified';
  });

  await check('WS-008', 'WorkSessions', 'Detail returns safe relations and missing id is rejected', '200 safe detail and 404 WORK_SESSION_NOT_FOUND', async () => {
    const service = required(
      await prisma.service.findUnique({ where: { id: entities.serviceId } }),
      'source service',
    );
    await prisma.workSessionService.create({
      data: {
        workSessionId: fromAppointment.id,
        serviceId: service.id,
        serviceNameSnapshot: service.name,
        serviceDescriptionSnapshot: service.description,
        unitPriceCentsSnapshot: service.priceCents,
        quantity: new Prisma.Decimal('1.5'),
      },
    });

    const response = await api<{
      id: string;
      appointment: { id: string } | null;
      pet: { id: string };
      tutor: { id: string };
      professional: { id: string };
      services: Array<{ quantity: string }>;
      counts: { clinicalRecords: number; reminders: number; services: number };
    }>('GET', `/work-sessions/${fromAppointment.id}`, { token: adminToken });
    assertStatus(response.status, 200);
    const detail = required(response.json.data, 'WorkSession detail');
    assert(detail.appointment?.id === entities.appointmentId, 'detail must include safe appointment relation');
    assert(detail.pet.id === entities.petId, 'detail must include safe pet relation');
    assert(detail.tutor.id === entities.tutorId, 'detail must include safe tutor relation');
    assert(detail.professional.id === adminUserId, 'detail must include safe professional relation');
    assert(detail.counts.services === 1, 'detail must include safe counts');
    assert(detail.services[0]?.quantity === '1.500', 'decimal quantity must use a stable string contract');
    const serialized = JSON.stringify(detail);
    for (const forbidden of ['notes', 'diagnosis', 'treatment', 'passwordHash']) {
      assert(!serialized.includes(forbidden), `detail must not expose ${forbidden}`);
    }

    assertError(
      await api('GET', '/work-sessions/missing-work-session', {
        token: adminToken,
      }),
      404,
      'WORK_SESSION_NOT_FOUND',
    );
    return 'Safe detail relations, counts and missing id verified';
  });

  await check('WS-009', 'WorkSessions', 'Start events use safe audit metadata', 'Both actions recorded without snapshots or clinical content', async () => {
    const systemEvents = await prisma.systemEvent.findMany({
      where: {
        entityType: 'WorkSession',
        entityId: { in: workSessionIds },
      },
      select: {
        action: true,
        metadata: true,
      },
    });
    const activities = await prisma.activityLog.findMany({
      where: {
        entityType: ActivityLogEntityType.WORK_SESSION,
        entityId: { in: workSessionIds },
      },
      select: {
        action: true,
        title: true,
        metadata: true,
      },
    });
    for (const action of [
      'work_session.started_direct',
      'work_session.started_from_appointment',
    ]) {
      assert(systemEvents.some((event) => event.action === action), `SystemEvent must include ${action}`);
      assert(activities.some((activity) => activity.action === action), `ActivityLog must include ${action}`);
    }
    const serialized = JSON.stringify({ systemEvents, activities });
    for (const forbidden of [
      'Pet qa-',
      '+56922222222',
      `${runId}-tutor@vetlite.local`,
      'QA Regression Admin',
      'QA Regression Staff',
      'notes',
      'diagnosis',
      'treatment',
    ]) {
      assert(!serialized.includes(forbidden), `WorkSession audit must not contain ${forbidden}`);
    }
    return 'Both start actions recorded with IDs, flags, timestamps and counts only';
  });

  const adminManagedService = await checkData<{ id: string; name: string; description: string }>(
    'WS-010',
    'WorkSessions',
    'ADMIN adds, updates and removes a performed service',
    'Snapshots copied once, quantity updated, catalog unchanged and association removed',
    async () => {
      const catalogService = await prisma.service.create({
        data: {
          name: `${runId}-admin-managed-service`,
          description: `${runId}-admin-managed-description`,
          durationMinutes: 45,
          priceCents: 73123456,
        },
      });
      entityIds.add(catalogService.id);
      const catalogBefore = await prisma.service.findUnique({
        where: { id: catalogService.id },
      });

      const added = await api<{
        id: string;
        serviceId: string;
        serviceNameSnapshot: string;
        serviceDescriptionSnapshot: string | null;
        unitPriceCentsSnapshot: number | null;
        quantity: string;
      }>('POST', `/work-sessions/${fromAppointment.id}/services`, {
        token: adminToken,
        body: {
          serviceId: catalogService.id,
          quantity: '1.250',
        },
      });
      assertStatus(added.status, 201);
      const performedService = required(added.json.data, 'ADMIN performed service');
      assert(performedService.serviceId === catalogService.id, 'service relation must persist');
      assert(performedService.serviceNameSnapshot === catalogService.name, 'name snapshot must derive from Service');
      assert(
        performedService.serviceDescriptionSnapshot === catalogService.description,
        'description snapshot must derive from Service',
      );
      assert(
        performedService.unitPriceCentsSnapshot === catalogService.priceCents,
        'unit price snapshot must derive from Service',
      );
      assert(performedService.quantity === '1.250', 'added quantity must use stable decimal string');

      const updated = await api<typeof performedService>(
        'PATCH',
        `/work-sessions/${fromAppointment.id}/services/${catalogService.id}`,
        {
          token: adminToken,
          body: {
            quantity: 2.5,
          },
        },
      );
      assertStatus(updated.status, 200);
      const updatedService = required(updated.json.data, 'updated performed service');
      assert(updatedService.quantity === '2.500', 'quantity must update');
      assert(
        updatedService.serviceNameSnapshot === performedService.serviceNameSnapshot &&
          updatedService.serviceDescriptionSnapshot === performedService.serviceDescriptionSnapshot &&
          updatedService.unitPriceCentsSnapshot === performedService.unitPriceCentsSnapshot,
        'quantity update must preserve snapshots',
      );

      const removed = await api<typeof performedService>(
        'DELETE',
        `/work-sessions/${fromAppointment.id}/services/${catalogService.id}`,
        { token: adminToken },
      );
      assertStatus(removed.status, 200);
      assert(removed.json.data?.quantity === '2.500', 'removed association must return final quantity');
      assert(
        (await prisma.workSessionService.count({
          where: {
            workSessionId: fromAppointment.id,
            serviceId: catalogService.id,
          },
        })) === 0,
        'performed-service association must be removed',
      );
      const catalogAfter = await prisma.service.findUnique({
        where: { id: catalogService.id },
      });
      assert(
        JSON.stringify(catalogAfter) === JSON.stringify(catalogBefore),
        'performed-service mutations must leave catalog Service intact',
      );

      return {
        actual: 'ADMIN lifecycle, immutable snapshots and intact catalog verified',
        data: {
          id: catalogService.id,
          name: catalogService.name,
          description: required(catalogService.description, 'catalog description'),
        },
      };
    },
  );

  const staffManagedService = await checkData<{ id: string; name: string; description: string }>(
    'WS-011',
    'WorkSessions',
    'Assigned STAFF manages performed services',
    'Assigned STAFF can add, update quantity and remove',
    async () => {
      const catalogService = await prisma.service.create({
        data: {
          name: `${runId}-staff-managed-service`,
          description: `${runId}-staff-managed-description`,
          durationMinutes: 20,
          priceCents: 84234567,
        },
      });
      entityIds.add(catalogService.id);

      const added = await api<{ quantity: string }>(
        'POST',
        `/work-sessions/${directDefault.id}/services`,
        {
          token: staffToken,
          body: {
            serviceId: catalogService.id,
            quantity: 1,
          },
        },
      );
      assertStatus(added.status, 201);
      assert(added.json.data?.quantity === '1.000', 'STAFF add must persist quantity');

      const updated = await api<{ quantity: string }>(
        'PATCH',
        `/work-sessions/${directDefault.id}/services/${catalogService.id}`,
        {
          token: staffToken,
          body: {
            quantity: '3.125',
          },
        },
      );
      assertStatus(updated.status, 200);
      assert(updated.json.data?.quantity === '3.125', 'STAFF update must persist quantity');

      const removed = await api(
        'DELETE',
        `/work-sessions/${directDefault.id}/services/${catalogService.id}`,
        { token: staffToken },
      );
      assertStatus(removed.status, 200);

      return {
        actual: 'Assigned STAFF completed all three performed-service mutations',
        data: {
          id: catalogService.id,
          name: catalogService.name,
          description: required(catalogService.description, 'catalog description'),
        },
      };
    },
  );

  await check('WS-012', 'WorkSessions', 'Unassigned STAFF cannot manage performed services', '403 for add, quantity update and remove', async () => {
    assertError(
      await api('POST', `/work-sessions/${fromAppointment.id}/services`, {
        token: staffToken,
        body: {
          serviceId: adminManagedService.id,
          quantity: 1,
        },
      }),
      403,
      'WORK_SESSION_MANAGEMENT_DENIED',
    );
    assertError(
      await api(
        'PATCH',
        `/work-sessions/${fromAppointment.id}/services/${entities.serviceId}`,
        {
          token: staffToken,
          body: {
            quantity: 2,
          },
        },
      ),
      403,
      'WORK_SESSION_MANAGEMENT_DENIED',
    );
    assertError(
      await api(
        'DELETE',
        `/work-sessions/${fromAppointment.id}/services/${entities.serviceId}`,
        { token: staffToken },
      ),
      403,
      'WORK_SESSION_MANAGEMENT_DENIED',
    );
    return 'Unassigned STAFF received 403 on all three mutations';
  });

  await check('WS-013', 'WorkSessions', 'Missing and inactive catalog services are rejected', '404 missing Service and 409 inactive Service', async () => {
    assertError(
      await api('POST', `/work-sessions/${directDefault.id}/services`, {
        token: adminToken,
        body: {
          serviceId: 'missing-service',
          quantity: 1,
        },
      }),
      404,
      'SERVICE_NOT_FOUND',
    );

    const inactiveService = await prisma.service.create({
      data: {
        name: `${runId}-inactive-service`,
        durationMinutes: 15,
        active: false,
      },
    });
    entityIds.add(inactiveService.id);
    assertError(
      await api('POST', `/work-sessions/${directDefault.id}/services`, {
        token: adminToken,
        body: {
          serviceId: inactiveService.id,
          quantity: 1,
        },
      }),
      409,
      'WORK_SESSION_SERVICE_INACTIVE',
    );
    return 'Missing and inactive catalog services rejected';
  });

  await check('WS-014', 'WorkSessions', 'Missing WorkSession rejects performed-service mutations', '404 WORK_SESSION_NOT_FOUND for add, update and remove', async () => {
    assertError(
      await api('POST', '/work-sessions/missing-work-session/services', {
        token: adminToken,
        body: {
          serviceId: adminManagedService.id,
          quantity: 1,
        },
      }),
      404,
      'WORK_SESSION_NOT_FOUND',
    );
    assertError(
      await api(
        'PATCH',
        `/work-sessions/missing-work-session/services/${adminManagedService.id}`,
        {
          token: adminToken,
          body: {
            quantity: 2,
          },
        },
      ),
      404,
      'WORK_SESSION_NOT_FOUND',
    );
    assertError(
      await api(
        'DELETE',
        `/work-sessions/missing-work-session/services/${adminManagedService.id}`,
        { token: adminToken },
      ),
      404,
      'WORK_SESSION_NOT_FOUND',
    );
    return 'Missing WorkSession rejected on all three mutations';
  });

  await check('WS-015', 'WorkSessions', 'Closed WorkSessions reject performed-service mutations', '409 for COMPLETED and CANCELLED add, update and remove', async () => {
    for (const status of [
      WorkSessionStatus.COMPLETED,
      WorkSessionStatus.CANCELLED,
    ]) {
      const created = await api<{ id: string }>('POST', '/work-sessions/direct', {
        token: adminToken,
        body: {
          petId: entities.petId,
        },
      });
      assertStatus(created.status, 201);
      const workSessionId = required(created.json.data?.id, `${status} WorkSession id`);
      entityIds.add(workSessionId);
      workSessionIds.push(workSessionId);
      await prisma.workSessionService.create({
        data: {
          workSessionId,
          serviceId: adminManagedService.id,
          serviceNameSnapshot: adminManagedService.name,
          serviceDescriptionSnapshot: adminManagedService.description,
          quantity: new Prisma.Decimal('1'),
        },
      });
      if (status === WorkSessionStatus.COMPLETED) {
        const clinicalRecord = await prisma.clinicalRecord.create({
          data: {
            title: `${runId}-completed-service-mutation-record`,
            notes: sensitiveClinicalText,
            petId: entities.petId,
            createdById: adminUserId,
            workSessionId,
          },
        });
        entityIds.add(clinicalRecord.id);
      }
      await prisma.workSession.update({
        where: { id: workSessionId },
        data: {
          status,
          closedAt: new Date(),
          ...(status === WorkSessionStatus.CANCELLED
            ? {
                cancellationReason: 'QA terminal service-mutation test.',
                cancelledById: adminUserId,
                cancelledByNameSnapshot: 'QA Regression Admin',
              }
            : {}),
        },
      });

      assertError(
        await api('POST', `/work-sessions/${workSessionId}/services`, {
          token: adminToken,
          body: {
            serviceId: staffManagedService.id,
            quantity: 1,
          },
        }),
        409,
        'WORK_SESSION_NOT_IN_PROGRESS',
      );
      assertError(
        await api(
          'PATCH',
          `/work-sessions/${workSessionId}/services/${adminManagedService.id}`,
          {
            token: adminToken,
            body: {
              quantity: 2,
            },
          },
        ),
        409,
        'WORK_SESSION_NOT_IN_PROGRESS',
      );
      assertError(
        await api(
          'DELETE',
          `/work-sessions/${workSessionId}/services/${adminManagedService.id}`,
          { token: adminToken },
        ),
        409,
        'WORK_SESSION_NOT_IN_PROGRESS',
      );
    }
    return 'COMPLETED and CANCELLED rejected all three mutations';
  });

  await check('WS-016', 'WorkSessions', 'Duplicate and missing performed-service associations are rejected', '409 duplicate and 404 missing association', async () => {
    const firstAdd = await api('POST', `/work-sessions/${fromAppointment.id}/services`, {
      token: adminToken,
      body: {
        serviceId: adminManagedService.id,
        quantity: 1,
      },
    });
    assertStatus(firstAdd.status, 201);
    assertError(
      await api('POST', `/work-sessions/${fromAppointment.id}/services`, {
        token: adminToken,
        body: {
          serviceId: adminManagedService.id,
          quantity: 3,
        },
      }),
      409,
      'WORK_SESSION_SERVICE_ALREADY_ADDED',
    );
    assertError(
      await api(
        'PATCH',
        `/work-sessions/${directDefault.id}/services/${adminManagedService.id}`,
        {
          token: staffToken,
          body: {
            quantity: 2,
          },
        },
      ),
      404,
      'WORK_SESSION_SERVICE_NOT_FOUND',
    );
    assertError(
      await api(
        'DELETE',
        `/work-sessions/${directDefault.id}/services/${adminManagedService.id}`,
        { token: staffToken },
      ),
      404,
      'WORK_SESSION_SERVICE_NOT_FOUND',
    );
    assertStatus(
      (
        await api(
          'DELETE',
          `/work-sessions/${fromAppointment.id}/services/${adminManagedService.id}`,
          { token: adminToken },
        )
      ).status,
      200,
    );
    return 'Duplicate row and missing update/remove association rejected';
  });

  await check('WS-017', 'WorkSessions', 'Quantity and performed-service payload are strictly validated', '400 for zero, negative, malformed, excessive precision and snapshot injection', async () => {
    for (const quantity of [0, -1, 'invalid', '1.2345', null]) {
      assertError(
        await api('POST', `/work-sessions/${directDefault.id}/services`, {
          token: adminToken,
          body: {
            serviceId: adminManagedService.id,
            quantity,
          },
        }),
        400,
        'VALIDATION_ERROR',
      );
    }
    assertError(
      await api('POST', `/work-sessions/${directDefault.id}/services`, {
        token: adminToken,
        body: {
          serviceId: adminManagedService.id,
          quantity: 1,
          serviceNameSnapshot: 'Client snapshot',
          serviceDescriptionSnapshot: 'Client description',
          unitPriceCentsSnapshot: 1,
        },
      }),
      400,
      'VALIDATION_ERROR',
    );
    assertError(
      await api(
        'PATCH',
        `/work-sessions/${fromAppointment.id}/services/${entities.serviceId}`,
        {
          token: adminToken,
          body: {
            quantity: 0,
          },
        },
      ),
      400,
      'VALIDATION_ERROR',
    );
    return 'Invalid quantities and client snapshots rejected by closed DTOs';
  });

  await check('WS-018', 'WorkSessions', 'Performed-service events use safe audit metadata', 'All three actions without names, descriptions, prices, totals or clinical content', async () => {
    const expectedActions = [
      'work_session.service_added',
      'work_session.service_quantity_updated',
      'work_session.service_removed',
    ];
    const systemEvents = await prisma.systemEvent.findMany({
      where: {
        entityType: 'WorkSession',
        entityId: { in: workSessionIds },
        action: { in: expectedActions },
      },
      select: {
        action: true,
        metadata: true,
      },
    });
    const activities = await prisma.activityLog.findMany({
      where: {
        entityType: ActivityLogEntityType.WORK_SESSION,
        entityId: { in: workSessionIds },
        action: { in: expectedActions },
      },
      select: {
        action: true,
        title: true,
        description: true,
        metadata: true,
      },
    });
    for (const action of expectedActions) {
      assert(systemEvents.some((event) => event.action === action), `SystemEvent must include ${action}`);
      assert(activities.some((activity) => activity.action === action), `ActivityLog must include ${action}`);
    }
    const serialized = JSON.stringify({ systemEvents, activities });
    for (const forbidden of [
      adminManagedService.name,
      adminManagedService.description,
      staffManagedService.name,
      staffManagedService.description,
      '73123456',
      '84234567',
      'serviceNameSnapshot',
      'serviceDescriptionSnapshot',
      'unitPriceCentsSnapshot',
      'subtotal',
      'total',
      'notes',
      'diagnosis',
      'treatment',
    ]) {
      assert(!serialized.includes(forbidden), `performed-service audit must not contain ${forbidden}`);
    }
    return 'Performed-service audit contains only IDs, quantity, state and safe flags';
  });

  let stockProductId = '';
  let noStockProductId = '';
  let inactiveProductId = '';
  let stockLineId = '';
  let noStockLineId = '';
  const productInternalCode = `${runId}-WSP-SKU-001`;
  const productBarcode = `${runId}-WSP-BAR-001`;
  const noStockProductName = `${runId} Producto atencion sin stock`;

  await check('WSP-001', 'WorkSession products', 'ADMIN prepares products for attention consumption', 'Active stock, active no-stock and inactive products ready', async () => {
    const stockProduct = await api<{ id: string; currentStock: string }>('POST', '/products', {
      token: adminToken,
      body: {
        internalCode: productInternalCode,
        barcode: productBarcode,
        name: `${runId} Producto atencion stock`,
        salePriceCents: 210000,
        controlsStock: true,
        minimumStock: 2,
        unitOfMeasure: ProductUnitOfMeasure.DOSE,
      },
    });
    assertStatus(stockProduct.status, 201);
    stockProductId = required(stockProduct.json.data?.id, 'WorkSession stock product id');
    entityIds.add(stockProductId);

    const stockIn = await api('POST', '/inventory/stock-in', {
      token: adminToken,
      body: {
        productId: stockProductId,
        quantity: 5,
        reason: InventoryMovementReason.INITIAL_STOCK,
      },
    });
    assertStatus(stockIn.status, 201);

    const noStockProduct = await api<{ id: string }>('POST', '/products', {
      token: adminToken,
      body: {
        internalCode: `${runId}-WSP-SKU-NOSTOCK`,
        barcode: `${runId}-WSP-BAR-NOSTOCK`,
        name: noStockProductName,
        salePriceCents: 120000,
        controlsStock: false,
        unitOfMeasure: ProductUnitOfMeasure.UNIT,
      },
    });
    assertStatus(noStockProduct.status, 201);
    noStockProductId = required(noStockProduct.json.data?.id, 'WorkSession no-stock product id');
    entityIds.add(noStockProductId);

    const inactiveProduct = await api<{ id: string }>('POST', '/products', {
      token: adminToken,
      body: {
        internalCode: `${runId}-WSP-SKU-INACTIVE`,
        barcode: `${runId}-WSP-BAR-INACTIVE`,
        name: `${runId} Producto atencion inactivo`,
        salePriceCents: 99000,
        controlsStock: true,
        active: false,
        unitOfMeasure: ProductUnitOfMeasure.UNIT,
      },
    });
    assertStatus(inactiveProduct.status, 201);
    inactiveProductId = required(inactiveProduct.json.data?.id, 'inactive WorkSession product id');
    entityIds.add(inactiveProductId);

    return 'Products for WorkSession product-use tests prepared';
  });

  await check('WSP-002', 'WorkSession products', 'Adding stock-controlled product creates line and movement', '201 line, snapshots, stock down and WORK_SESSION movement', async () => {
    const before = await getProductStockAndMovementCount(stockProductId);
    const response = await api<{
      id: string;
      productId: string;
      inventoryMovementId: string | null;
      productNameSnapshot: string;
      productInternalCodeSnapshot: string | null;
      productBarcodeSnapshot: string | null;
      productUnitOfMeasureSnapshot: string;
      unitPriceCentsSnapshot: number | null;
      quantity: string;
    }>('POST', `/work-sessions/${fromAppointment.id}/products`, {
      token: adminToken,
      body: {
        productId: stockProductId,
        quantity: 2,
      },
    });
    assertStatus(response.status, 201);
    const line = required(response.json.data, 'stock-controlled WorkSession product');
    stockLineId = line.id;
    entityIds.add(stockLineId);
    assert(line.productId === stockProductId, 'product relation must persist');
    assert(Boolean(line.inventoryMovementId), 'stock-controlled line must reference initial movement');
    assert(line.productNameSnapshot === `${runId} Producto atencion stock`, 'product name snapshot must be stored');
    assert(line.productInternalCodeSnapshot === productInternalCode, 'internal code snapshot must be stored');
    assert(line.productBarcodeSnapshot === productBarcode, 'barcode snapshot must be stored');
    assert(line.productUnitOfMeasureSnapshot === ProductUnitOfMeasure.DOSE, 'unit snapshot must be stored');
    assert(line.unitPriceCentsSnapshot === 210000, 'sale price snapshot must be stored');
    assert(line.quantity === '2.000', 'quantity must use stable string precision');

    const after = await getProductStockAndMovementCount(stockProductId);
    assert(before.currentStock === '5.000', 'setup stock must be 5.000');
    assert(after.currentStock === '3.000', 'product stock must decrease by used quantity');
    assert(after.movementCount === before.movementCount + 1, 'one inventory movement must be created');

    const movement = required(
      await prisma.inventoryMovement.findUnique({
        where: { id: required(line.inventoryMovementId, 'initial movement id') },
      }),
      'initial WorkSession inventory movement',
    );
    assert(movement.type === InventoryMovementType.WORK_SESSION_USE, 'movement type must be WORK_SESSION_USE');
    assert(movement.sourceType === InventoryMovementSourceType.WORK_SESSION, 'movement sourceType must be WORK_SESSION');
    assert(movement.sourceId === stockLineId, 'movement sourceId must point to WorkSessionProduct');
    assert(movement.quantityDelta.toFixed(3) === '-2.000', 'movement delta must be negative');
    assert(movement.stockBefore.toFixed(3) === '5.000', 'movement stockBefore must be saved');
    assert(movement.stockAfter.toFixed(3) === '3.000', 'movement stockAfter must be saved');
    return 'Stock-controlled product use created line, snapshots and stock movement';
  });

  await check('WSP-003', 'WorkSession products', 'Adding product without stock control creates only line', '201 line, no movement and stock unchanged', async () => {
    const before = await getProductStockAndMovementCount(noStockProductId);
    const response = await api<{
      id: string;
      inventoryMovementId: string | null;
      productNameSnapshot: string;
      quantity: string;
    }>('POST', `/work-sessions/${fromAppointment.id}/products`, {
      token: adminToken,
      body: {
        productId: noStockProductId,
        quantity: '1.250',
      },
    });
    assertStatus(response.status, 201);
    const line = required(response.json.data, 'no-stock WorkSession product');
    noStockLineId = line.id;
    entityIds.add(noStockLineId);
    assert(line.inventoryMovementId === null, 'no-stock product must not reference a movement');
    assert(line.productNameSnapshot === noStockProductName, 'no-stock line must store snapshot');
    assert(line.quantity === '1.250', 'no-stock quantity must persist');

    const after = await getProductStockAndMovementCount(noStockProductId);
    assert(after.currentStock === before.currentStock, 'no-stock product currentStock must not change');
    assert(after.movementCount === before.movementCount, 'no-stock product must not create movement');
    return 'No-stock-control product use saved without inventory movement';
  });

  await check('WSP-004', 'WorkSession products', 'Used products are exposed in list and attention detail', 'GET products and detail products/counts are safe', async () => {
    const list = await api<Array<{ id: string; quantity: string }>>(
      'GET',
      `/work-sessions/${fromAppointment.id}/products`,
      { token: adminToken },
    );
    assertStatus(list.status, 200);
    assert(list.json.data?.some((line) => line.id === stockLineId && line.quantity === '2.000') === true, 'products list must include stock line');
    assert(list.json.data?.some((line) => line.id === noStockLineId && line.quantity === '1.250') === true, 'products list must include no-stock line');

    const detail = await api<{
      products: Array<{ id: string; productNameSnapshot: string }>;
      counts: { products: number };
    }>('GET', `/work-sessions/${fromAppointment.id}`, { token: staffToken });
    assertStatus(detail.status, 200);
    assert(detail.json.data?.products.some((line) => line.id === stockLineId) === true, 'detail must expose products used');
    assert((detail.json.data?.counts.products ?? 0) >= 2, 'detail count must include products');
    const serialized = JSON.stringify(detail.json.data);
    for (const forbidden of ['unitCostCents', 'notes', 'diagnosis', 'treatment', 'passwordHash']) {
      assert(!serialized.includes(forbidden), `WorkSession product detail must not expose ${forbidden}`);
    }
    return 'Products list and WorkSession detail expose safe product-use history';
  });

  await check('WSP-005', 'WorkSession products', 'Invalid product-use requests are rejected', 'inactive, missing, insufficient stock and invalid quantities fail', async () => {
    assertError(
      await api('POST', `/work-sessions/${fromAppointment.id}/products`, {
        token: adminToken,
        body: {
          productId: inactiveProductId,
          quantity: 1,
        },
      }),
      409,
      'WORK_SESSION_PRODUCT_INACTIVE',
    );
    assertError(
      await api('POST', `/work-sessions/${fromAppointment.id}/products`, {
        token: adminToken,
        body: {
          productId: 'missing-product-for-work-session',
          quantity: 1,
        },
      }),
      404,
      'PRODUCT_NOT_FOUND',
    );
    assertError(
      await api('POST', `/work-sessions/${fromAppointment.id}/products`, {
        token: adminToken,
        body: {
          productId: stockProductId,
          quantity: 99,
        },
      }),
      409,
      'WORK_SESSION_PRODUCT_INSUFFICIENT_STOCK',
    );
    for (const quantity of [0, -1, 'invalid', '1.2345', null]) {
      assertError(
        await api('POST', `/work-sessions/${fromAppointment.id}/products`, {
          token: adminToken,
          body: {
            productId: stockProductId,
            quantity,
          },
        }),
        400,
        'VALIDATION_ERROR',
      );
    }
    assertError(
      await api('POST', `/work-sessions/${fromAppointment.id}/products`, {
        token: adminToken,
        body: {
          productId: stockProductId,
          quantity: 1,
          productNameSnapshot: 'Client snapshot',
          inventoryMovementId: 'client-movement',
        },
      }),
      400,
      'VALIDATION_ERROR',
    );
    return 'Invalid product-use requests rejected by business rules and closed DTOs';
  });

  await check('WSP-006', 'WorkSession products', 'Correcting stock-controlled quantity creates delta movements', 'Increase consumes more stock; decrease reverses stock', async () => {
    const increased = await api<{ quantity: string; lastCorrectedById: string | null }>(
      'PATCH',
      `/work-sessions/${fromAppointment.id}/products/${stockLineId}`,
      {
        token: adminToken,
        body: {
          quantity: 3,
        },
      },
    );
    assertStatus(increased.status, 200);
    assert(increased.json.data?.quantity === '3.000', 'increased quantity must persist');
    assert(increased.json.data?.lastCorrectedById === adminUserId, 'corrector must derive from actor');
    assert((await getProductStockAndMovementCount(stockProductId)).currentStock === '2.000', 'increased use must decrease stock');

    const decreased = await api<{ quantity: string }>(
      'PATCH',
      `/work-sessions/${fromAppointment.id}/products/${stockLineId}`,
      {
        token: adminToken,
        body: {
          quantity: 1,
        },
      },
    );
    assertStatus(decreased.status, 200);
    assert(decreased.json.data?.quantity === '1.000', 'decreased quantity must persist');
    assert((await getProductStockAndMovementCount(stockProductId)).currentStock === '4.000', 'decreased use must reverse stock');

    const movements = await prisma.inventoryMovement.findMany({
      where: {
        productId: stockProductId,
        sourceType: InventoryMovementSourceType.WORK_SESSION,
        sourceId: stockLineId,
      },
      orderBy: { createdAt: 'asc' },
    });
    assert(movements.some((movement) => movement.quantityDelta.toFixed(3) === '-1.000'), 'increase must create negative delta movement');
    assert(movements.some((movement) => movement.quantityDelta.toFixed(3) === '2.000'), 'decrease must create positive reversal movement');
    assert(
      movements.some((movement) => movement.type === InventoryMovementType.WORK_SESSION_USE_VOID),
      'quantity decrease must use reversal movement type',
    );
    assertError(
      await api('PATCH', `/work-sessions/${fromAppointment.id}/products/${stockLineId}`, {
        token: adminToken,
        body: { quantity: 1 },
      }),
      409,
      'WORK_SESSION_PRODUCT_QUANTITY_NO_CHANGE',
    );
    return 'Quantity correction preserved line history and moved only the stock difference';
  });

  await check('WSP-007', 'WorkSession products', 'Voiding product line reverses stock and preserves history', 'Semantic delete marks line voided and creates reversal', async () => {
    const beforeCount = await prisma.workSessionProduct.count({
      where: { id: stockLineId },
    });
    const response = await api<{
      id: string;
      voidedAt: string | null;
      voidedById: string | null;
      quantity: string;
    }>('DELETE', `/work-sessions/${fromAppointment.id}/products/${stockLineId}`, {
      token: adminToken,
    });
    assertStatus(response.status, 200);
    assert(response.json.data?.voidedById === adminUserId, 'voidedById must derive from actor');
    assert(Boolean(response.json.data?.voidedAt), 'voidedAt must be set');
    assert(response.json.data?.quantity === '1.000', 'voided line must preserve final quantity');
    assert(
      (await prisma.workSessionProduct.count({ where: { id: stockLineId } })) === beforeCount,
      'voided line must not be physically deleted',
    );
    assert((await getProductStockAndMovementCount(stockProductId)).currentStock === '5.000', 'void must reverse final used quantity');

    const reversal = await prisma.inventoryMovement.findFirst({
      where: {
        productId: stockProductId,
        sourceType: InventoryMovementSourceType.WORK_SESSION,
        sourceId: stockLineId,
        type: InventoryMovementType.WORK_SESSION_USE_VOID,
        quantityDelta: new Prisma.Decimal('1'),
      },
    });
    assert(Boolean(reversal), 'void must create a WORK_SESSION_USE_VOID movement');
    assertError(
      await api('PATCH', `/work-sessions/${fromAppointment.id}/products/${stockLineId}`, {
        token: adminToken,
        body: { quantity: 2 },
      }),
      409,
      'WORK_SESSION_PRODUCT_ALREADY_VOIDED',
    );
    return 'Voiding created reversal, preserved line and blocked later changes';
  });

  await check('WSP-008', 'WorkSession products', 'STAFF permissions follow assigned professional', 'Assigned STAFF can manage; unassigned STAFF receives 403', async () => {
    const assigned = await api<{ id: string }>('POST', `/work-sessions/${directDefault.id}/products`, {
      token: staffToken,
      body: {
        productId: noStockProductId,
        quantity: 1,
      },
    });
    assertStatus(assigned.status, 201);
    const assignedLineId = required(assigned.json.data?.id, 'assigned STAFF product line id');
    entityIds.add(assignedLineId);

    assertStatus(
      (
        await api('PATCH', `/work-sessions/${directDefault.id}/products/${assignedLineId}`, {
          token: staffToken,
          body: { quantity: 2 },
        })
      ).status,
      200,
    );
    assertStatus(
      (
        await api('DELETE', `/work-sessions/${directDefault.id}/products/${assignedLineId}`, {
          token: staffToken,
        })
      ).status,
      200,
    );
    assertError(
      await api('POST', `/work-sessions/${fromAppointment.id}/products`, {
        token: staffToken,
        body: {
          productId: noStockProductId,
          quantity: 1,
        },
      }),
      403,
      'WORK_SESSION_MANAGEMENT_DENIED',
    );
    assertError(
      await api('PATCH', `/work-sessions/${fromAppointment.id}/products/${noStockLineId}`, {
        token: staffToken,
        body: { quantity: 2 },
      }),
      403,
      'WORK_SESSION_MANAGEMENT_DENIED',
    );
    assertError(
      await api('DELETE', `/work-sessions/${fromAppointment.id}/products/${noStockLineId}`, {
        token: staffToken,
      }),
      403,
      'WORK_SESSION_MANAGEMENT_DENIED',
    );
    return 'Assigned STAFF managed own attention and unassigned STAFF was blocked';
  });

  await check('WSP-009', 'WorkSession products', 'Terminal attentions reject product-use mutations and DB writes', 'COMPLETED and CANCELLED block add, patch, delete and trigger-level writes', async () => {
    for (const status of [
      WorkSessionStatus.COMPLETED,
      WorkSessionStatus.CANCELLED,
    ]) {
      const created = await api<{ id: string }>('POST', '/work-sessions/direct', {
        token: adminToken,
        body: {
          petId: entities.petId,
        },
      });
      assertStatus(created.status, 201);
      const workSessionId = required(created.json.data?.id, `${status} product WorkSession id`);
      entityIds.add(workSessionId);
      workSessionIds.push(workSessionId);
      const line = await prisma.workSessionProduct.create({
        data: {
          workSessionId,
          productId: noStockProductId,
          productNameSnapshot: noStockProductName,
          productUnitOfMeasureSnapshot: ProductUnitOfMeasure.UNIT,
          unitPriceCentsSnapshot: 120000,
          quantity: new Prisma.Decimal('1'),
          createdById: adminUserId,
        },
      });
      entityIds.add(line.id);
      if (status === WorkSessionStatus.COMPLETED) {
        const clinicalRecord = await prisma.clinicalRecord.create({
          data: {
            title: `${runId}-completed-product-mutation-record`,
            notes: sensitiveClinicalText,
            petId: entities.petId,
            createdById: adminUserId,
            workSessionId,
          },
        });
        entityIds.add(clinicalRecord.id);
      }
      await prisma.workSession.update({
        where: { id: workSessionId },
        data: {
          status,
          closedAt: new Date(),
          ...(status === WorkSessionStatus.CANCELLED
            ? {
                cancellationReason: 'QA terminal product-mutation test.',
                cancelledById: adminUserId,
                cancelledByNameSnapshot: 'QA Regression Admin',
              }
            : {}),
        },
      });

      assertError(
        await api('POST', `/work-sessions/${workSessionId}/products`, {
          token: adminToken,
          body: {
            productId: noStockProductId,
            quantity: 1,
          },
        }),
        409,
        'WORK_SESSION_NOT_IN_PROGRESS',
      );
      assertError(
        await api('PATCH', `/work-sessions/${workSessionId}/products/${line.id}`, {
          token: adminToken,
          body: { quantity: 2 },
        }),
        409,
        'WORK_SESSION_NOT_IN_PROGRESS',
      );
      assertError(
        await api('DELETE', `/work-sessions/${workSessionId}/products/${line.id}`, {
          token: adminToken,
        }),
        409,
        'WORK_SESSION_NOT_IN_PROGRESS',
      );
      await assertRejected(
        () =>
          prisma.workSessionProduct.update({
            where: { id: line.id },
            data: { quantity: new Prisma.Decimal('2') },
          }),
        'Terminal WorkSessionProduct update must be rejected by PostgreSQL',
      );
      await assertRejected(
        () => prisma.workSessionProduct.delete({ where: { id: line.id } }),
        'Terminal WorkSessionProduct delete must be rejected by PostgreSQL',
      );
    }
    return 'Terminal product-use mutations rejected by API and database trigger';
  });

  await check('WSP-010', 'WorkSession products', 'Audit and inventory history stay safe and source-backed', 'Safe metadata, product history WORK_SESSION source and summary updated', async () => {
    const expectedActions = [
      'work_session.product_added',
      'work_session.product_quantity_corrected',
      'work_session.product_voided',
      'inventory.work_session_use_created',
      'inventory.work_session_use_reversed',
      'inventory.work_session_use_blocked',
    ];
    const systemEvents = await prisma.systemEvent.findMany({
      where: {
        action: { in: expectedActions },
        OR: [
          { entityId: { in: [fromAppointment.id, stockProductId] } },
          { actorUserId: adminUserId },
        ],
      },
      select: { action: true, metadata: true, message: true },
    });
    for (const action of expectedActions) {
      assert(systemEvents.some((event) => event.action === action), `SystemEvent must include ${action}`);
    }

    const productActivity = await api<Array<{ action: string }>>(
      'GET',
      `/activity/PRODUCT/${stockProductId}`,
      { token: adminToken },
    );
    assertStatus(productActivity.status, 200);
    assert(
      productActivity.json.data?.some((activity) => activity.action === 'inventory.work_session_use_created') === true,
      'product activity must include WorkSession consumption',
    );

    const history = await api<Array<{ type: string; sourceType: string | null; sourceId: string | null }>>(
      'GET',
      `/inventory/products/${stockProductId}/movements`,
      { token: adminToken },
    );
    assertStatus(history.status, 200);
    assert(
      history.json.data?.some(
        (movement) =>
          movement.type === InventoryMovementType.WORK_SESSION_USE &&
          movement.sourceType === InventoryMovementSourceType.WORK_SESSION &&
          movement.sourceId === stockLineId,
      ) === true,
      'product movement history must expose WORK_SESSION source',
    );

    const summary = await api<{ recentMovements: Array<{ productId: string; sourceType: string | null }> }>(
      'GET',
      '/inventory/summary',
      { token: adminToken },
    );
    assertStatus(summary.status, 200);
    assert(
      summary.json.data?.recentMovements.some(
        (movement) =>
          movement.productId === stockProductId &&
          movement.sourceType === InventoryMovementSourceType.WORK_SESSION,
      ) === true,
      'inventory summary must include recent WorkSession movement',
    );

    const serialized = JSON.stringify(systemEvents);
    for (const forbidden of [
      `${runId} Producto atencion stock`,
      productInternalCode,
      productBarcode,
      noStockProductName,
      'productNameSnapshot',
      'productBarcodeSnapshot',
      'unitCostCents',
      'notes',
      'diagnosis',
      'treatment',
      sensitiveClinicalText,
    ]) {
      assert(!serialized.includes(forbidden), `WorkSession product audit must not contain ${forbidden}`);
    }
    return 'Product-use audit and inventory history contain safe IDs, deltas and WORK_SESSION source';
  });

  await check('WS-019', 'WorkSessions', 'ADMIN cancels an attention assigned to another professional', '200 CANCELLED with backend-derived actor and close time', async () => {
    const actor = required(
      await prisma.user.findUnique({ where: { id: adminUserId } }),
      'cancelling ADMIN',
    );
    const startedAt = Date.now();
    const response = await api<{
      id: string;
      status: WorkSessionStatus;
      closedAt: string | null;
      cancellationReason: string | null;
      cancelledById: string | null;
      cancelledByNameSnapshot: string | null;
      professionalId: string;
      hasCancellationReason: boolean;
    }>('POST', `/work-sessions/${assignedByAdmin.id}/cancel`, {
      token: adminToken,
      body: {
        cancellationReason: `  ${sensitiveCancellationReason}  `,
      },
    });
    assertStatus(response.status, 200);
    const cancelled = required(response.json.data, 'ADMIN-cancelled WorkSession');
    assert(cancelled.status === WorkSessionStatus.CANCELLED, 'status must be CANCELLED');
    assert(cancelled.professionalId === staffUserId, 'ADMIN must cancel another professional assignment');
    assert(cancelled.cancellationReason === sensitiveCancellationReason, 'reason must be trimmed');
    assert(cancelled.cancelledById === adminUserId, 'cancelledById must derive from authenticated ADMIN');
    assert(cancelled.cancelledByNameSnapshot === actor.name, 'actor snapshot must derive from User');
    assert(cancelled.hasCancellationReason === true, 'detail must indicate a cancellation reason');
    const closedAt = Date.parse(required(cancelled.closedAt, 'backend closedAt'));
    assert(closedAt >= startedAt && closedAt <= Date.now(), 'closedAt must be generated during cancellation');
    return 'ADMIN cancelled STAFF-assigned attention with derived actor and timestamp';
  });

  await check('WS-020', 'WorkSessions', 'Assigned STAFF cancels their attention', '200 CANCELLED with STAFF-derived actor', async () => {
    const actor = required(
      await prisma.user.findUnique({ where: { id: staffUserId } }),
      'cancelling STAFF',
    );
    const response = await api<{
      status: WorkSessionStatus;
      cancelledById: string | null;
      cancelledByNameSnapshot: string | null;
    }>('POST', `/work-sessions/${directDefault.id}/cancel`, {
      token: staffToken,
      body: {
        cancellationReason: 'Assigned professional cancelled.',
      },
    });
    assertStatus(response.status, 200);
    assert(response.json.data?.status === WorkSessionStatus.CANCELLED, 'STAFF cancellation must persist');
    assert(response.json.data?.cancelledById === staffUserId, 'STAFF actor id must derive from JWT');
    assert(response.json.data?.cancelledByNameSnapshot === actor.name, 'STAFF actor snapshot must derive from User');
    return 'Assigned STAFF cancellation persisted with derived actor';
  });

  await check('WS-021', 'WorkSessions', 'Unassigned STAFF cannot cancel an attention', '403 WORK_SESSION_MANAGEMENT_DENIED', async () => {
    assertError(
      await api('POST', `/work-sessions/${fromAppointment.id}/cancel`, {
        token: staffToken,
        body: {
          cancellationReason: 'Must not be accepted.',
        },
      }),
      403,
      'WORK_SESSION_MANAGEMENT_DENIED',
    );
    return 'Unassigned STAFF received 403';
  });

  await check('WS-022', 'WorkSessions', 'Cancellation payload is closed and strictly validated', '400 for empty, too long and server-derived fields', async () => {
    for (const cancellationReason of ['', '   ', 'x'.repeat(501)]) {
      assertError(
        await api('POST', `/work-sessions/${fromAppointment.id}/cancel`, {
          token: adminToken,
          body: {
            cancellationReason,
          },
        }),
        400,
        'VALIDATION_ERROR',
      );
    }

    for (const extra of [
      { status: WorkSessionStatus.CANCELLED },
      { closedAt: new Date(0).toISOString() },
      { cancelledById: staffUserId },
      { cancelledByNameSnapshot: 'Client actor snapshot' },
    ]) {
      assertError(
        await api('POST', `/work-sessions/${fromAppointment.id}/cancel`, {
          token: adminToken,
          body: {
            cancellationReason: 'Valid reason with forbidden field.',
            ...extra,
          },
        }),
        400,
        'VALIDATION_ERROR',
      );
    }
    return 'Invalid reasons and all server-derived fields rejected';
  });

  await check('WS-023', 'WorkSessions', 'Missing attention rejects cancellation', '404 WORK_SESSION_NOT_FOUND', async () => {
    assertError(
      await api('POST', '/work-sessions/missing-work-session/cancel', {
        token: adminToken,
        body: {
          cancellationReason: 'Missing attention.',
        },
      }),
      404,
      'WORK_SESSION_NOT_FOUND',
    );
    return 'Missing WorkSession rejected';
  });

  await check('WS-024', 'WorkSessions', 'Cancellation preserves services, relations and linked appointment', '200 with intact related records and safe summary/detail contracts', async () => {
    const clinicalRecord = await prisma.clinicalRecord.create({
      data: {
        title: `${runId}-linked-clinical-record`,
        notes: sensitiveClinicalText,
        petId: entities.petId,
        createdById: adminUserId,
        workSessionId: fromAppointment.id,
      },
    });
    const reminder = await prisma.reminder.create({
      data: {
        title: `${runId}-linked-reminder`,
        dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        petId: entities.petId,
        appointmentId: entities.appointmentId,
        workSessionId: fromAppointment.id,
      },
    });
    const attachment = await prisma.attachment.create({
      data: {
        entityType: AttachmentEntityType.WORK_SESSION,
        entityId: fromAppointment.id,
        category: 'DOCUMENT',
        fileName: `${runId}-linked.txt`,
        mimeType: 'text/plain',
        sizeBytes: 1,
        storageKey: `qa/${runId}-linked.txt`,
      },
    });
    const template = await prisma.documentTemplate.create({
      data: {
        name: `${runId}-linked-template`,
        type: 'REPORT',
        definition: {
          version: 1,
        },
        createdById: adminUserId,
      },
    });
    const document = await prisma.generatedDocument.create({
      data: {
        templateId: template.id,
        templateType: template.type,
        entityType: 'WORK_SESSION',
        entityId: fromAppointment.id,
        snapshot: {
          source: 'qa',
        },
        createdById: adminUserId,
      },
    });
    entityIds.add(clinicalRecord.id);
    entityIds.add(reminder.id);
    entityIds.add(attachment.id);
    createdTemplateIds.add(template.id);
    createdDocumentIds.add(document.id);

    const before = {
      appointment: await prisma.appointment.findUnique({ where: { id: entities.appointmentId } }),
      services: await prisma.workSessionService.count({ where: { workSessionId: fromAppointment.id } }),
      products: await prisma.workSessionProduct.count({ where: { workSessionId: fromAppointment.id } }),
      clinicalRecords: await prisma.clinicalRecord.count({ where: { workSessionId: fromAppointment.id } }),
      reminders: await prisma.reminder.count({ where: { workSessionId: fromAppointment.id } }),
      attachments: await prisma.attachment.count({
        where: {
          entityType: AttachmentEntityType.WORK_SESSION,
          entityId: fromAppointment.id,
        },
      }),
      documents: await prisma.generatedDocument.count({
        where: {
          entityType: 'WORK_SESSION',
          entityId: fromAppointment.id,
        },
      }),
    };

    const cancelled = await api<{
      status: WorkSessionStatus;
      cancellationReason: string | null;
      cancelledById: string | null;
      cancelledByNameSnapshot: string | null;
      hasCancellationReason: boolean;
    }>('POST', `/work-sessions/${fromAppointment.id}/cancel`, {
      token: adminToken,
      body: {
        cancellationReason: 'Linked records must remain intact.',
      },
    });
    assertStatus(cancelled.status, 200);
    assert(cancelled.json.data?.status === WorkSessionStatus.CANCELLED, 'linked WorkSession must be cancelled');

    const afterAppointment = await prisma.appointment.findUnique({ where: { id: entities.appointmentId } });
    assert(
      JSON.stringify(afterAppointment) === JSON.stringify(before.appointment),
      'linked appointment must not change',
    );
    assert(
      (await prisma.workSessionService.count({ where: { workSessionId: fromAppointment.id } })) === before.services,
      'performed services must remain intact',
    );
    assert(
      (await prisma.workSessionProduct.count({ where: { workSessionId: fromAppointment.id } })) === before.products,
      'used products must remain intact',
    );
    assert(
      (await prisma.clinicalRecord.count({ where: { workSessionId: fromAppointment.id } })) ===
        before.clinicalRecords,
      'clinical records must remain intact',
    );
    assert(
      (await prisma.reminder.count({ where: { workSessionId: fromAppointment.id } })) === before.reminders,
      'reminders must remain intact',
    );
    assert(
      (await prisma.attachment.count({
        where: {
          entityType: AttachmentEntityType.WORK_SESSION,
          entityId: fromAppointment.id,
        },
      })) === before.attachments,
      'attachments must remain intact',
    );
    assert(
      (await prisma.generatedDocument.count({
        where: {
          entityType: 'WORK_SESSION',
          entityId: fromAppointment.id,
        },
      })) === before.documents,
      'generated documents must remain intact',
    );

    const summaryResponse = await api<Array<Record<string, unknown>>>(
      'GET',
      '/work-sessions?status=CANCELLED',
      { token: adminToken },
    );
    assertStatus(summaryResponse.status, 200);
    const summary = required(
      summaryResponse.json.data?.find((item) => item.id === fromAppointment.id),
      'cancelled summary',
    );
    assert(summary.status === WorkSessionStatus.CANCELLED, 'summary must expose CANCELLED status');
    assert(summary.hasCancellationReason === true, 'summary must expose only reason presence');
    for (const forbidden of [
      'cancellationReason',
      'cancelledById',
      'cancelledByNameSnapshot',
    ]) {
      assert(!(forbidden in summary), `summary must not expose ${forbidden}`);
    }

    const detailResponse = await api<Record<string, unknown>>(
      'GET',
      `/work-sessions/${fromAppointment.id}`,
      { token: staffToken },
    );
    assertStatus(detailResponse.status, 200);
    const detail = required(detailResponse.json.data, 'authorized cancelled detail');
    assert(detail.cancellationReason === 'Linked records must remain intact.', 'detail must expose reason');
    assert(detail.cancelledById === adminUserId, 'detail must expose cancelling actor id');
    assert(detail.cancelledByNameSnapshot === 'QA Regression Admin', 'detail must expose actor snapshot');
    return 'All linked records remained intact; summary and detail contracts verified';
  });

  await check('WS-025', 'WorkSessions', 'Cancelled attention rejects service changes, physical deletion and status changes', '409 API mutations and PostgreSQL rejection for terminal history', async () => {
    assertError(
      await api('POST', `/work-sessions/${fromAppointment.id}/services`, {
        token: adminToken,
        body: {
          serviceId: staffManagedService.id,
          quantity: 1,
        },
      }),
      409,
      'WORK_SESSION_NOT_IN_PROGRESS',
    );
    assertError(
      await api(
        'PATCH',
        `/work-sessions/${fromAppointment.id}/services/${entities.serviceId}`,
        {
          token: adminToken,
          body: {
            quantity: 2,
          },
        },
      ),
      409,
      'WORK_SESSION_NOT_IN_PROGRESS',
    );
    assertError(
      await api(
        'DELETE',
        `/work-sessions/${fromAppointment.id}/services/${entities.serviceId}`,
        { token: adminToken },
      ),
      409,
      'WORK_SESSION_NOT_IN_PROGRESS',
    );
    await assertRejected(
      () => prisma.workSession.delete({ where: { id: assignedByAdmin.id } }),
      'CANCELLED WorkSession physical deletion must be rejected',
    );
    await assertRejected(
      () =>
        prisma.workSession.update({
          where: { id: assignedByAdmin.id },
          data: {
            status: WorkSessionStatus.IN_PROGRESS,
            closedAt: null,
            cancellationReason: null,
            cancelledById: null,
            cancelledByNameSnapshot: null,
          },
      }),
      'CANCELLED WorkSession status change must be rejected',
    );
    await assertRejected(
      () =>
        prisma.workSessionService.create({
          data: {
            workSessionId: fromAppointment.id,
            serviceId: staffManagedService.id,
            serviceNameSnapshot: staffManagedService.name,
            serviceDescriptionSnapshot: staffManagedService.description,
            quantity: new Prisma.Decimal('1'),
          },
        }),
      'CANCELLED WorkSession service insert must be rejected by PostgreSQL',
    );
    await assertRejected(
      () =>
        prisma.workSessionService.update({
          where: {
            workSessionId_serviceId: {
              workSessionId: fromAppointment.id,
              serviceId: entities.serviceId,
            },
          },
          data: {
            quantity: new Prisma.Decimal('2'),
          },
        }),
      'CANCELLED WorkSession service update must be rejected by PostgreSQL',
    );
    await assertRejected(
      () =>
        prisma.workSessionService.delete({
          where: {
            workSessionId_serviceId: {
              workSessionId: fromAppointment.id,
              serviceId: entities.serviceId,
            },
          },
        }),
      'CANCELLED WorkSession service delete must be rejected by PostgreSQL',
    );
    return 'Cancelled service mutations and terminal-history changes rejected';
  });

  await check('WS-026', 'WorkSessions', 'Completed and cancelled attentions reject cancellation', '409 WORK_SESSION_NOT_IN_PROGRESS', async () => {
    const completed = await api<{ id: string }>('POST', '/work-sessions/direct', {
      token: adminToken,
      body: {
        petId: entities.petId,
      },
    });
    assertStatus(completed.status, 201);
    const completedId = required(completed.json.data?.id, 'completed WorkSession id');
    entityIds.add(completedId);
    workSessionIds.push(completedId);
    const completedClinicalRecord = await prisma.clinicalRecord.create({
      data: {
        title: `${runId}-completed-cancellation-record`,
        notes: sensitiveClinicalText,
        petId: entities.petId,
        createdById: adminUserId,
        workSessionId: completedId,
      },
    });
    entityIds.add(completedClinicalRecord.id);
    await prisma.workSession.update({
      where: { id: completedId },
      data: {
        status: WorkSessionStatus.COMPLETED,
        closedAt: new Date(),
      },
    });

    for (const id of [completedId, assignedByAdmin.id]) {
      assertError(
        await api('POST', `/work-sessions/${id}/cancel`, {
          token: adminToken,
          body: {
            cancellationReason: 'Must not cancel a terminal attention.',
          },
        }),
        409,
        'WORK_SESSION_NOT_IN_PROGRESS',
      );
    }
    return 'COMPLETED and CANCELLED attentions rejected cancellation';
  });

  await check('WS-027', 'WorkSessions', 'PostgreSQL checks enforce cancellation consistency', 'Invalid state/field combinations rejected and constraints present', async () => {
    const created = await api<{ id: string }>('POST', '/work-sessions/direct', {
      token: adminToken,
      body: {
        petId: entities.petId,
      },
    });
    assertStatus(created.status, 201);
    const id = required(created.json.data?.id, 'constraint-test WorkSession id');
    entityIds.add(id);
    workSessionIds.push(id);

    await assertRejected(
      () =>
        prisma.workSession.update({
          where: { id },
          data: {
            cancellationReason: 'Not allowed while in progress.',
            cancelledById: adminUserId,
            cancelledByNameSnapshot: 'QA Regression Admin',
          },
        }),
      'IN_PROGRESS must reject cancellation fields',
    );
    await assertRejected(
      () =>
        prisma.workSession.update({
          where: { id },
          data: {
            status: WorkSessionStatus.CANCELLED,
            closedAt: new Date(),
          },
        }),
      'CANCELLED must require all cancellation fields',
    );
    await assertRejected(
      () =>
        prisma.workSession.update({
          where: { id },
          data: {
            status: WorkSessionStatus.CANCELLED,
            closedAt: new Date(),
            cancellationReason: 'x'.repeat(501),
            cancelledById: adminUserId,
            cancelledByNameSnapshot: 'QA Regression Admin',
          },
        }),
      'PostgreSQL must reject cancellation reason over 500 characters',
    );

    const constraints = await prisma.$queryRaw<Array<{ constraint_name: string }>>`
      SELECT conname AS constraint_name
      FROM pg_constraint
      WHERE conrelid = '"WorkSession"'::regclass
    `;
    assert(
      constraints.some(
        (constraint) =>
          constraint.constraint_name === 'WorkSession_cancellation_fields_check',
      ),
      'cancellation consistency check must exist',
    );
    return 'Invalid cancellation combinations rejected by PostgreSQL check';
  });

  await check('WS-028', 'WorkSessions', 'Cancellation audit is complete without full reason text', 'SystemEvent and ActivityLog contain IDs, states, closedAt, reason flag and actor only', async () => {
    const systemEvents = await prisma.systemEvent.findMany({
      where: {
        entityType: 'WorkSession',
        entityId: { in: workSessionIds },
        action: 'work_session.cancelled',
      },
      select: {
        action: true,
        actorUserId: true,
        message: true,
        metadata: true,
      },
    });
    const activities = await prisma.activityLog.findMany({
      where: {
        entityType: ActivityLogEntityType.WORK_SESSION,
        entityId: { in: workSessionIds },
        action: 'work_session.cancelled',
      },
      select: {
        action: true,
        actorUserId: true,
        title: true,
        description: true,
        metadata: true,
      },
    });
    assert(systemEvents.length >= 3, 'SystemEvent must record successful cancellations');
    assert(activities.length >= 3, 'ActivityLog must record successful cancellations');
    for (const event of [...systemEvents, ...activities]) {
      const serialized = JSON.stringify(event);
      assert(!serialized.includes(sensitiveCancellationReason), 'audit must not contain full cancellation reason');
      assert(serialized.includes('previousStatus'), 'audit must include previous status');
      assert(serialized.includes('newStatus'), 'audit must include new status');
      assert(serialized.includes('closedAt'), 'audit must include closedAt');
      assert(serialized.includes('hasCancellationReason'), 'audit must include reason-presence flag');
      assert(serialized.includes('actorUserId'), 'audit must include actor');
    }
    return 'Cancellation audit contains required safe metadata without reason text';
  });

  await check('WS-029', 'WorkSessions', 'Clinical record attaches to in-progress attention with same pet', '201 linked record, count 1, duplicate and pet mismatch rejected', async () => {
    const started = await api<{ id: string }>('POST', '/work-sessions/direct', {
      token: adminToken,
      body: {
        petId: entities.petId,
      },
    });
    assertStatus(started.status, 201);
    const workSessionId = required(started.json.data?.id, 'clinical-link WorkSession id');
    entityIds.add(workSessionId);
    workSessionIds.push(workSessionId);

    const linked = await api<{ id: string; workSessionId: string | null }>(
      'POST',
      '/clinical-records',
      {
        token: adminToken,
        body: {
          title: `${runId}-linked-in-progress-record`,
          notes: `${sensitiveClinicalText}-linked-in-progress`,
          diagnosis: `${sensitiveClinicalText}-linked-diagnosis`,
          treatment: `${sensitiveClinicalText}-linked-treatment`,
          petId: entities.petId,
          workSessionId,
        },
      },
    );
    assertStatus(linked.status, 201);
    const clinicalRecordId = required(linked.json.data?.id, 'linked clinical record id');
    entityIds.add(clinicalRecordId);
    assert(linked.json.data?.workSessionId === workSessionId, 'linked response must expose workSessionId');

    const updated = await api('PATCH', `/clinical-records/${clinicalRecordId}`, {
      token: adminToken,
      body: {
        diagnosis: `${sensitiveClinicalText}-updated-while-in-progress`,
      },
    });
    assertStatus(updated.status, 200);

    const detail = await api<{ counts: { clinicalRecords: number } }>(
      'GET',
      `/work-sessions/${workSessionId}`,
      { token: adminToken },
    );
    assertStatus(detail.status, 200);
    assert(detail.json.data?.counts.clinicalRecords === 1, 'WorkSession detail must count the linked clinical record');

    const duplicate = await api('POST', '/clinical-records', {
      token: adminToken,
      body: {
        title: `${runId}-duplicate-linked-record`,
        notes: `${sensitiveClinicalText}-duplicate`,
        petId: entities.petId,
        workSessionId,
      },
    });
    assertError(duplicate, 409, 'CLINICAL_RECORD_WORK_SESSION_ALREADY_LINKED');

    const otherTutor = await prisma.tutor.create({
      data: {
        firstName: 'Other',
        lastName: runId,
        phone: '+56944444444',
        email: `${runId}-other-tutor@vetlite.local`,
      },
    });
    const otherPet = await prisma.pet.create({
      data: {
        name: `Other Pet ${runId}`,
        species: 'Gato',
        tutorId: otherTutor.id,
      },
    });
    entityIds.add(otherTutor.id);
    entityIds.add(otherPet.id);

    const mismatch = await api('POST', '/clinical-records', {
      token: adminToken,
      body: {
        title: `${runId}-mismatched-linked-record`,
        notes: `${sensitiveClinicalText}-mismatch`,
        petId: otherPet.id,
        workSessionId,
      },
    });
    assertError(mismatch, 400, 'CLINICAL_RECORD_WORK_SESSION_PET_MISMATCH');

    return 'In-progress clinical link accepted; duplicate and pet mismatch rejected';
  });

  await check('WS-030', 'WorkSessions', 'Completed attention requires and locks clinical record', 'PostgreSQL rejects completion without record; terminal linked record rejects CRUD and DB mutation', async () => {
    const withoutRecord = await api<{ id: string }>('POST', '/work-sessions/direct', {
      token: adminToken,
      body: {
        petId: entities.petId,
      },
    });
    assertStatus(withoutRecord.status, 201);
    const withoutRecordId = required(withoutRecord.json.data?.id, 'no-record WorkSession id');
    entityIds.add(withoutRecordId);
    workSessionIds.push(withoutRecordId);

    await assertRejected(
      () =>
        prisma.workSession.update({
          where: { id: withoutRecordId },
          data: {
            status: WorkSessionStatus.COMPLETED,
            closedAt: new Date(),
          },
        }),
      'COMPLETED WorkSession without ClinicalRecord must be rejected by PostgreSQL',
    );

    const withRecord = await api<{ id: string }>('POST', '/work-sessions/direct', {
      token: adminToken,
      body: {
        petId: entities.petId,
      },
    });
    assertStatus(withRecord.status, 201);
    const completedWorkSessionId = required(withRecord.json.data?.id, 'completed WorkSession id');
    entityIds.add(completedWorkSessionId);
    workSessionIds.push(completedWorkSessionId);

    const linked = await api<{ id: string }>('POST', '/clinical-records', {
      token: adminToken,
      body: {
        title: `${runId}-completed-linked-record`,
        notes: `${sensitiveClinicalText}-completed-linked`,
        diagnosis: `${sensitiveClinicalText}-completed-diagnosis`,
        treatment: `${sensitiveClinicalText}-completed-treatment`,
        petId: entities.petId,
        workSessionId: completedWorkSessionId,
      },
    });
    assertStatus(linked.status, 201);
    const clinicalRecordId = required(linked.json.data?.id, 'completed linked clinical record id');
    entityIds.add(clinicalRecordId);

    await prisma.workSession.update({
      where: { id: completedWorkSessionId },
      data: {
        status: WorkSessionStatus.COMPLETED,
        closedAt: new Date(),
      },
    });

    for (const body of [
      { notes: `${sensitiveClinicalText}-normal-crud-change` },
      { workSessionId: null },
      { petId: entities.petId },
    ]) {
      assertError(
        await api('PATCH', `/clinical-records/${clinicalRecordId}`, {
          token: adminToken,
          body,
        }),
        409,
        'CLINICAL_RECORD_WORK_SESSION_LOCKED',
      );
    }

    assertError(
      await api('DELETE', `/clinical-records/${clinicalRecordId}`, {
        token: adminToken,
      }),
      409,
      'CLINICAL_RECORD_WORK_SESSION_LOCKED',
    );

    assertError(
      await api('POST', '/clinical-records', {
        token: adminToken,
        body: {
          title: `${runId}-late-terminal-link`,
          notes: `${sensitiveClinicalText}-late-terminal-link`,
          petId: entities.petId,
          workSessionId: completedWorkSessionId,
        },
      }),
      409,
      'CLINICAL_RECORD_WORK_SESSION_NOT_IN_PROGRESS',
    );

    await assertRejected(
      () =>
        prisma.clinicalRecord.update({
          where: { id: clinicalRecordId },
          data: {
            notes: `${sensitiveClinicalText}-direct-db-change`,
          },
        }),
      'Terminal linked ClinicalRecord update must be rejected by PostgreSQL',
    );
    await assertRejected(
      () => prisma.clinicalRecord.delete({ where: { id: clinicalRecordId } }),
      'Terminal linked ClinicalRecord delete must be rejected by PostgreSQL',
    );

    return 'Completion requires a clinical record and locks the linked record afterwards';
  });

  await check('WS-031', 'WorkSessions', 'PostgreSQL exposes clinical closure safeguards', 'Unique index and integrity triggers are installed', async () => {
    const indexes = await prisma.$queryRaw<Array<{ indexname: string }>>`
      SELECT indexname
      FROM pg_indexes
      WHERE tablename = 'ClinicalRecord'
    `;
    const triggers = await prisma.$queryRaw<Array<{ trigger_name: string }>>`
      SELECT tgname AS trigger_name
      FROM pg_trigger
      WHERE NOT tgisinternal
      AND tgrelid IN ('"ClinicalRecord"'::regclass, '"WorkSession"'::regclass)
    `;

    assert(
      indexes.some((index) => index.indexname === 'ClinicalRecord_workSessionId_key'),
      'ClinicalRecord workSessionId unique index must exist',
    );
    assert(
      triggers.some(
        (trigger) =>
          trigger.trigger_name === 'ClinicalRecord_enforce_work_session_integrity',
      ),
      'ClinicalRecord integrity trigger must exist',
    );
    assert(
      triggers.some(
        (trigger) =>
          trigger.trigger_name === 'WorkSession_require_completed_clinical_record',
      ),
      'WorkSession completion trigger must exist',
    );
    return 'Clinical closure unique index and triggers present';
  });

  await check('WS-032', 'WorkSessions', 'Assigned STAFF completes direct attention with new clinical record', '200 COMPLETED, closedAt and linked ClinicalRecord protected', async () => {
    const started = await api<{ id: string }>('POST', '/work-sessions/direct', {
      token: staffToken,
      body: {
        petId: entities.petId,
      },
    });
    assertStatus(started.status, 201);
    completedDirectWorkSessionId = required(started.json.data?.id, 'direct completion WorkSession id');
    entityIds.add(completedDirectWorkSessionId);
    workSessionIds.push(completedDirectWorkSessionId);

    const beforeComplete = Date.now();
    const completed = await api<{
      id: string;
      status: string;
      closedAt: string | null;
      clinicalRecordId: string | null;
      counts: { clinicalRecords: number };
    }>('POST', `/work-sessions/${completedDirectWorkSessionId}/complete`, {
      token: staffToken,
      body: {
        notes: `${sensitiveClinicalText}-completed-direct-notes`,
        diagnosis: `${sensitiveClinicalText}-completed-direct-diagnosis`,
        treatment: `${sensitiveClinicalText}-completed-direct-treatment`,
      },
    });
    assertStatus(completed.status, 200);
    const workSession = required(completed.json.data, 'completed direct WorkSession');
    assert(workSession.status === WorkSessionStatus.COMPLETED, 'status must be COMPLETED');
    const closedAt = Date.parse(required(workSession.closedAt, 'completion closedAt'));
    assert(closedAt >= beforeComplete && closedAt <= Date.now(), 'closedAt must be generated by backend');
    const clinicalRecordId = required(workSession.clinicalRecordId, 'completion clinicalRecordId');
    entityIds.add(clinicalRecordId);
    assert(workSession.counts.clinicalRecords === 1, 'completed WorkSession must count one clinical record');

    const clinicalRecord = required(
      await prisma.clinicalRecord.findUnique({ where: { id: clinicalRecordId } }),
      'created completion clinical record',
    );
    assert(clinicalRecord.petId === entities.petId, 'clinical record must use same pet');
    assert(clinicalRecord.workSessionId === completedDirectWorkSessionId, 'clinical record must link to WorkSession');
    assert(clinicalRecord.createdById === staffUserId, 'createdById must derive from authenticated STAFF');

    const detail = await api<Record<string, unknown>>(
      'GET',
      `/work-sessions/${completedDirectWorkSessionId}`,
      { token: adminToken },
    );
    assertStatus(detail.status, 200);
    const serialized = JSON.stringify(detail.json.data);
    for (const forbidden of ['notes', 'diagnosis', 'treatment']) {
      assert(!serialized.includes(forbidden), `WorkSession detail must not expose ${forbidden}`);
    }

    assertError(
      await api('PATCH', `/clinical-records/${clinicalRecordId}`, {
        token: adminToken,
        body: {
          notes: `${sensitiveClinicalText}-must-not-change-after-completion`,
        },
      }),
      409,
      'CLINICAL_RECORD_WORK_SESSION_LOCKED',
    );
    assertError(
      await api('DELETE', `/clinical-records/${clinicalRecordId}`, {
        token: adminToken,
      }),
      409,
      'CLINICAL_RECORD_WORK_SESSION_LOCKED',
    );
    return 'Direct completion created and protected the principal ClinicalRecord';
  });

  await check('INT-008', 'Integrity', 'Completion clinical title carries the business date', 'title date equals closedAt in BusinessSettings.timeZone, not UTC', async () => {
    const settings = await prisma.businessSettings.findUnique({ where: { id: 'default' }, select: { timeZone: true } });
    const timeZone = resolveBusinessTimeZone(settings?.timeZone);
    const workSession = required(
      await prisma.workSession.findUnique({
        where: { id: completedDirectWorkSessionId },
        select: { closedAt: true, petNameSnapshot: true },
      }),
      'completed direct WorkSession',
    );
    const closedAt = required(workSession.closedAt, 'completed WorkSession closedAt');
    const clinicalRecord = required(
      await prisma.clinicalRecord.findFirst({
        where: { workSessionId: completedDirectWorkSessionId },
        select: { title: true },
      }),
      'completion clinical record',
    );
    const expected = `Atencion ${workSession.petNameSnapshot} ${businessDateOf(closedAt, timeZone)}`.slice(0, 120);
    assert(clinicalRecord.title === expected, `title "${clinicalRecord.title}" should be "${expected}" (${timeZone})`);
    return `Clinical title uses the ${timeZone} business date of closedAt`;
  });

  await check('WS-033', 'WorkSessions', 'ADMIN completes appointment attention with existing clinical record', '200 COMPLETED, appointment COMPLETED and record associated', async () => {
    const startAt = new Date(Date.now() + 40 * 24 * 60 * 60 * 1000);
    startAt.setUTCMinutes(0, 0, 0);
    const appointment = await prisma.appointment.create({
      data: {
        startAt,
        endAt: new Date(startAt.getTime() + 30 * 60 * 1000),
        status: AppointmentStatus.CONFIRMED,
        petId: entities.petId,
        serviceId: entities.serviceId,
        createdById: adminUserId,
      },
    });
    entityIds.add(appointment.id);

    const started = await api<{ id: string }>(
      'POST',
      `/work-sessions/from-appointment/${appointment.id}`,
      { token: adminToken },
    );
    assertStatus(started.status, 201);
    const workSessionId = required(started.json.data?.id, 'appointment completion WorkSession id');
    entityIds.add(workSessionId);
    workSessionIds.push(workSessionId);

    const independentClinicalRecord = await api<{ id: string }>(
      'POST',
      '/clinical-records',
      {
        token: adminToken,
        body: {
          title: `${runId}-completion-existing-record`,
          notes: `${sensitiveClinicalText}-completion-existing-notes`,
          petId: entities.petId,
        },
      },
    );
    assertStatus(independentClinicalRecord.status, 201);
    const clinicalRecordId = required(
      independentClinicalRecord.json.data?.id,
      'existing completion clinical record id',
    );
    entityIds.add(clinicalRecordId);

    const completed = await api<{
      status: string;
      appointmentId: string | null;
      clinicalRecordId: string | null;
    }>('POST', `/work-sessions/${workSessionId}/complete`, {
      token: adminToken,
      body: {
        clinicalRecordId,
        treatment: `${sensitiveClinicalText}-completion-existing-treatment`,
      },
    });
    assertStatus(completed.status, 200);
    assert(completed.json.data?.status === WorkSessionStatus.COMPLETED, 'WorkSession must be completed');
    assert(completed.json.data?.appointmentId === appointment.id, 'response must keep appointment id');
    assert(completed.json.data?.clinicalRecordId === clinicalRecordId, 'response must expose linked clinical record id');

    const appointmentAfter = required(
      await prisma.appointment.findUnique({ where: { id: appointment.id } }),
      'completed source appointment',
    );
    assert(appointmentAfter.status === AppointmentStatus.COMPLETED, 'source appointment must be completed');

    const clinicalRecordAfter = required(
      await prisma.clinicalRecord.findUnique({ where: { id: clinicalRecordId } }),
      'associated clinical record',
    );
    assert(clinicalRecordAfter.workSessionId === workSessionId, 'existing record must be linked to WorkSession');
    return 'Appointment attention completed and existing ClinicalRecord associated';
  });

  await check('WS-034', 'WorkSessions', 'Unassigned STAFF cannot complete another professional attention', '403 WORK_SESSION_MANAGEMENT_DENIED', async () => {
    const started = await api<{ id: string }>('POST', '/work-sessions/direct', {
      token: adminToken,
      body: {
        petId: entities.petId,
      },
    });
    assertStatus(started.status, 201);
    const workSessionId = required(started.json.data?.id, 'unassigned completion WorkSession id');
    entityIds.add(workSessionId);
    workSessionIds.push(workSessionId);

    assertError(
      await api('POST', `/work-sessions/${workSessionId}/complete`, {
        token: staffToken,
        body: {
          notes: 'STAFF must not complete another professional attention.',
        },
      }),
      403,
      'WORK_SESSION_MANAGEMENT_DENIED',
    );
    return 'Unassigned STAFF completion rejected';
  });

  await check('WS-035', 'WorkSessions', 'Terminal attentions reject completion', '409 WORK_SESSION_NOT_IN_PROGRESS for CANCELLED and COMPLETED', async () => {
    for (const id of [assignedByAdmin.id, completedDirectWorkSessionId]) {
      assertError(
        await api('POST', `/work-sessions/${id}/complete`, {
          token: adminToken,
          body: {
            notes: 'Must not complete a terminal attention.',
          },
        }),
        409,
        'WORK_SESSION_NOT_IN_PROGRESS',
      );
    }
    return 'CANCELLED and COMPLETED attentions rejected completion';
  });

  await check('WS-036', 'WorkSessions', 'Completion validates clinical minimum and backend-derived fields', '400 for missing notes on new record and forbidden client fields', async () => {
    const started = await api<{ id: string }>('POST', '/work-sessions/direct', {
      token: adminToken,
      body: {
        petId: entities.petId,
      },
    });
    assertStatus(started.status, 201);
    const workSessionId = required(started.json.data?.id, 'validation completion WorkSession id');
    entityIds.add(workSessionId);
    workSessionIds.push(workSessionId);

    assertError(
      await api('POST', `/work-sessions/${workSessionId}/complete`, {
        token: adminToken,
        body: {},
      }),
      400,
      'WORK_SESSION_COMPLETION_CLINICAL_NOTES_REQUIRED',
    );

    for (const extra of [
      { status: WorkSessionStatus.COMPLETED },
      { closedAt: new Date().toISOString() },
      { createdById: staffUserId },
      { workSessionId },
    ]) {
      assertError(
        await api('POST', `/work-sessions/${workSessionId}/complete`, {
          token: adminToken,
          body: {
            notes: 'Valid notes with forbidden field.',
            ...extra,
          },
        }),
        400,
        'VALIDATION_ERROR',
      );
    }
    return 'Completion rejects missing clinical minimum and client-controlled state fields';
  });

  await check('WS-037', 'WorkSessions', 'Completion audit is safe and visible', 'SystemEvent and ActivityLog contain safe closure metadata only', async () => {
    const systemEvents = await prisma.systemEvent.findMany({
      where: {
        entityType: 'WorkSession',
        entityId: { in: workSessionIds },
        action: 'work_session.completed',
      },
      select: {
        action: true,
        actorUserId: true,
        message: true,
        metadata: true,
      },
    });
    const activities = await prisma.activityLog.findMany({
      where: {
        entityType: ActivityLogEntityType.WORK_SESSION,
        entityId: { in: workSessionIds },
        action: 'work_session.completed',
      },
      select: {
        action: true,
        actorUserId: true,
        title: true,
        description: true,
        metadata: true,
      },
    });
    assert(systemEvents.length >= 2, 'SystemEvent must record successful completions');
    assert(activities.length >= 2, 'ActivityLog must record successful completions');
    for (const event of [...systemEvents, ...activities]) {
      const serialized = JSON.stringify(event);
      assert(!serialized.includes(sensitiveClinicalText), 'completion audit must not contain clinical content');
      assert(serialized.includes('previousStatus'), 'completion audit must include previous status');
      assert(serialized.includes('newStatus'), 'completion audit must include new status');
      assert(serialized.includes('closedAt'), 'completion audit must include closedAt');
      assert(serialized.includes('clinicalRecordId'), 'completion audit must include clinicalRecordId');
      assert(serialized.includes('actorUserId'), 'completion audit must include actor');
    }
    return 'Completion audit contains safe metadata without clinical content';
  });

  assert(assignedByAdmin.id !== directDefault.id, 'WorkSession ids must be unique');
}

async function runCustomFieldTests(entities: {
  tutorId: string;
  petId: string;
  serviceId: string;
  appointmentId: string;
  clinicalRecordId: string;
  reminderId: string;
}): Promise<void> {
  const definitions: Record<string, string> = {};
  const fieldInputs = [
    { key: `${runId.replace(/-/g, '_')}_text`, label: 'QA text', fieldType: 'TEXT' },
    { key: `${runId.replace(/-/g, '_')}_number`, label: 'QA number', fieldType: 'NUMBER' },
    { key: `${runId.replace(/-/g, '_')}_boolean`, label: 'QA boolean', fieldType: 'BOOLEAN' },
    { key: `${runId.replace(/-/g, '_')}_date`, label: 'QA date', fieldType: 'DATE' },
    {
      key: `${runId.replace(/-/g, '_')}_select`,
      label: 'QA select',
      fieldType: 'SELECT',
      options: ['Alta', 'Baja'],
    },
  ];

  await check('CF-001', 'Custom fields', 'ADMIN creates all five field types', '201 for TEXT, NUMBER, BOOLEAN, DATE and SELECT', async () => {
    for (const input of fieldInputs) {
      const response = await api<{ id: string; key: string }>('POST', '/custom-fields/definitions', {
        token: adminToken,
        body: { entityType: 'SUBJECT', required: false, ...input },
      });
      assertStatus(response.status, 201);
      const id = required(response.json.data?.id, 'custom field definition id');
      definitions[input.key] = id;
      entityIds.add(id);
    }
    return 'Five supported custom field types created';
  });

  await check('CF-002', 'Custom fields', 'STAFF cannot administer definitions', '403 AUTH_ROLE_DENIED', async () => {
    const response = await api('POST', '/custom-fields/definitions', {
      token: staffToken,
      body: {
        entityType: 'SUBJECT',
        key: `${runId.replace(/-/g, '_')}_staff`,
        label: 'Not allowed',
        fieldType: 'TEXT',
      },
    });
    assertError(response, 403, 'AUTH_ROLE_DENIED');
    return '403 AUTH_ROLE_DENIED';
  });

  await check('CF-003', 'Custom fields', 'Values of all types persist', '200 and values returned by GET', async () => {
    const values = {
      [fieldInputs[0].key]: sensitiveCustomValue,
      [fieldInputs[1].key]: 42.5,
      [fieldInputs[2].key]: true,
      [fieldInputs[3].key]: '2026-06-12',
      [fieldInputs[4].key]: 'Alta',
    };
    const saved = await api('PUT', `/custom-fields/values/SUBJECT/${entities.petId}`, {
      token: adminToken,
      body: { values },
    });
    assertStatus(saved.status, 200);
    const listed = await api('GET', `/custom-fields/values/SUBJECT/${entities.petId}`, {
      token: adminToken,
    });
    assertStatus(listed.status, 200);
    const serialized = JSON.stringify(listed.json.data);
    assert(serialized.includes(sensitiveCustomValue), 'saved text value must be returned to authorized user');
    assert(serialized.includes('42.5'), 'saved number value must be returned');
    return 'Five typed values persisted';
  });

  await check('CF-004', 'Custom fields', 'Invalid custom values are rejected', '400 for type mismatch and invalid SELECT option', async () => {
    const mismatch = await api('PUT', `/custom-fields/values/SUBJECT/${entities.petId}`, {
      token: adminToken,
      body: { values: { [fieldInputs[2].key]: 'not-boolean' } },
    });
    assertError(mismatch, 400, 'CUSTOM_FIELD_VALUE_TYPE_MISMATCH');
    const invalidSelect = await api('PUT', `/custom-fields/values/SUBJECT/${entities.petId}`, {
      token: adminToken,
      body: { values: { [fieldInputs[4].key]: 'Unknown' } },
    });
    assertError(invalidSelect, 400, 'CUSTOM_FIELD_SELECT_OPTION_INVALID');
    return 'Type and SELECT validation enforced';
  });

  await check('CF-005', 'Custom fields', 'Values API supports all six entity types', '200 for CUSTOMER, SUBJECT, BOOKING, SERVICE, SUBJECT_RECORD, REMINDER', async () => {
    const entityMap = {
      CUSTOMER: entities.tutorId,
      SUBJECT: entities.petId,
      BOOKING: entities.appointmentId,
      SERVICE: entities.serviceId,
      SUBJECT_RECORD: entities.clinicalRecordId,
      REMINDER: entities.reminderId,
    };
    for (const [entityType, entityId] of Object.entries(entityMap)) {
      const response = await api('GET', `/custom-fields/values/${entityType}/${entityId}`, {
        token: adminToken,
      });
      assertStatus(response.status, 200);
    }
    return 'Six supported entities accepted';
  });

  await check('ENUM-001', 'Custom fields', 'Legacy entity types are rejected by every polymorphic API', '400 VALIDATION_ERROR for TUTOR, PET, APPOINTMENT and CLINICAL_RECORD', async () => {
    const legacyRequests: Array<[string, string, Record<string, unknown>?]> = [
      ['POST', '/custom-fields/definitions', { entityType: 'PET', key: `${runId.replace(/-/g, '_')}_legacy`, label: 'Legacy', fieldType: 'TEXT' }],
      ['GET', '/custom-fields/definitions?entityType=TUTOR'],
      ['GET', `/custom-fields/values/TUTOR/${entities.tutorId}`],
      ['GET', `/attachments/entity/PET/${entities.petId}`],
      ['GET', `/activity/APPOINTMENT/${entities.appointmentId}`],
      ['GET', `/documents/entity/PET/${entities.petId}`],
      ['POST', '/documents/generate', { templateId: 'legacy-template', entityType: 'PET', entityId: entities.petId }],
      ['POST', '/documents/generate', { templateId: 'legacy-template', entityType: 'SUBJECT', entityId: entities.petId, relatedEntityType: 'CLINICAL_RECORD', relatedEntityId: entities.clinicalRecordId }],
    ];
    for (const [method, route, body] of legacyRequests) {
      const response = await api(method as 'GET' | 'POST', route, { token: adminToken, body });
      assertError(response, 400, 'VALIDATION_ERROR');
    }
    return `${legacyRequests.length} legacy requests rejected`;
  });

  await check('CF-006', 'Custom fields', 'Definition with values deactivates instead of deleting', '200 active=false', async () => {
    const response = await api<{ active: boolean }>(
      'DELETE',
      `/custom-fields/definitions/${definitions[fieldInputs[0].key]}`,
      { token: adminToken },
    );
    assertStatus(response.status, 200);
    assert(response.json.data?.active === false, 'definition with values must be inactive');
    return 'Definition deactivated and history preserved';
  });

  await check('CF-007', 'Custom fields', 'LiteCore SUBJECT custom field alias works for a pet', '201 definition, 200 value save/list and SUBJECT activity', async () => {
    const key = `${runId.replace(/-/g, '_')}_subject_alias`;
    const created = await api<{ id: string }>('POST', '/custom-fields/definitions', {
      token: adminToken,
      body: {
        entityType: 'SUBJECT',
        key,
        label: 'QA subject alias',
        fieldType: 'TEXT',
      },
    });
    assertStatus(created.status, 201);
    entityIds.add(required(created.json.data?.id, 'subject custom field definition id'));

    const saved = await api('PUT', `/custom-fields/values/SUBJECT/${entities.petId}`, {
      token: adminToken,
      body: { values: { [key]: 'Alias subject value' } },
    });
    assertStatus(saved.status, 200);

    const listed = await api('GET', `/custom-fields/values/SUBJECT/${entities.petId}`, {
      token: adminToken,
    });
    assertStatus(listed.status, 200);
    assert(JSON.stringify(listed.json.data).includes('Alias subject value'), 'SUBJECT value must be listed');

    const activity = await api<Array<{ entityType: string }>>(
      'GET',
      `/activity/SUBJECT/${entities.petId}`,
      { token: adminToken },
    );
    assertStatus(activity.status, 200);
    assert(
      activity.json.data?.some((item) => item.entityType === 'SUBJECT') === true,
      'SUBJECT activity must be queryable',
    );
    return 'SUBJECT definition, value and activity accepted';
  });
}

async function runAttachmentTests(petId: string): Promise<void> {
  const pngBytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64',
  );
  let firstId = '';
  let secondId = '';
  let subjectId = '';

  await check('ATT-001', 'Attachments', 'Upload and list primary pet photo', '201 image, isPrimary=true, no storageKey', async () => {
    const form = fileForm(pngBytes, 'qa-photo.png', 'image/png');
    const response = await api<{ id: string; isPrimary: boolean }>(
      'POST',
      `/attachments/pets/${petId}/main-photo`,
      { token: adminToken, form },
    );
    assertStatus(response.status, 201);
    firstId = required(response.json.data?.id, 'first attachment id');
    entityIds.add(firstId);
    assert(response.json.data?.isPrimary === true, 'photo must be primary');
    assert(!JSON.stringify(response.json).includes('storageKey'), 'response must not expose storageKey');
    const listed = await api<Array<{ id: string }>>(
      'GET',
      `/attachments/entity/SUBJECT/${petId}?category=PHOTO`,
      { token: adminToken },
    );
    assert(listed.json.data?.some((item) => item.id === firstId) === true, 'photo must be listed');
    return 'Primary photo uploaded and listed safely';
  });

  await check('ATT-002', 'Attachments', 'Attachment binary is protected and downloadable', '401 without token; 200 PNG with token', async () => {
    assertError(await api('GET', `/attachments/${firstId}/file`), 401, 'AUTH_TOKEN_REQUIRED');
    const response = await rawApi('GET', `/attachments/${firstId}/file`, { token: adminToken });
    assertStatus(response.status, 200);
    assert(response.bytes.subarray(0, 8).equals(pngBytes.subarray(0, 8)), 'download must have PNG signature');
    return 'Protected PNG downloaded';
  });

  await check('ATT-003', 'Attachments', 'Upload validation rejects invalid files', '400 invalid signature and PDF-as-photo', async () => {
    const invalid = await api('POST', `/attachments/entity/SUBJECT/${petId}`, {
      token: adminToken,
      form: attachmentForm(Buffer.from('not-an-image'), 'fake.png', 'image/png', 'PHOTO'),
    });
    assertError(invalid, 400, 'ATTACHMENT_FILE_TYPE_NOT_ALLOWED');
    const pdfAsPhoto = await api('POST', `/attachments/entity/SUBJECT/${petId}`, {
      token: adminToken,
      form: attachmentForm(Buffer.from('%PDF-1.4\nQA'), 'file.pdf', 'application/pdf', 'PHOTO'),
    });
    assertError(pdfAsPhoto, 400, 'ATTACHMENT_PHOTO_REQUIRES_IMAGE');
    return 'Invalid signature and PDF-as-photo rejected';
  });

  await check('ATT-004', 'Attachments', 'Primary photo can change and files can be deleted', 'Second photo becomes primary; both delete cleanly', async () => {
    const uploaded = await api<{ id: string }>('POST', `/attachments/entity/SUBJECT/${petId}`, {
      token: adminToken,
      form: attachmentForm(pngBytes, 'second.png', 'image/png', 'PHOTO'),
    });
    assertStatus(uploaded.status, 201);
    secondId = required(uploaded.json.data?.id, 'second attachment id');
    entityIds.add(secondId);
    const marked = await api<{ isPrimary: boolean }>('PATCH', `/attachments/${secondId}/primary`, {
      token: adminToken,
    });
    assertStatus(marked.status, 200);
    assert(marked.json.data?.isPrimary === true, 'second photo must be primary');
    assertStatus((await api('DELETE', `/attachments/${firstId}`, { token: adminToken })).status, 200);
    assertStatus((await api('DELETE', `/attachments/${secondId}`, { token: adminToken })).status, 200);
    return 'Primary changed and attachments deleted';
  });

  await check('ATT-005', 'Attachments', 'Generic attachment endpoint accepts LiteCore SUBJECT', '201 upload, primary photo response, and listing', async () => {
    const uploaded = await api<{ id: string; entityType: string }>('POST', `/attachments/entity/SUBJECT/${petId}`, {
      token: adminToken,
      form: attachmentForm(pngBytes, 'subject-alias.png', 'image/png', 'PHOTO'),
    });
    assertStatus(uploaded.status, 201);
    subjectId = required(uploaded.json.data?.id, 'subject attachment id');
    entityIds.add(subjectId);
    assert(uploaded.json.data?.entityType === 'SUBJECT', 'uploaded attachment must keep SUBJECT entityType');

    const listed = await api<Array<{ id: string; entityType: string }>>(
      'GET',
      `/attachments/entity/SUBJECT/${petId}?category=PHOTO`,
      { token: adminToken },
    );
    assertStatus(listed.status, 200);
    assert(listed.json.data?.some((item) => item.id === subjectId) === true, 'SUBJECT attachment must be listed');

    const marked = await api<{ isPrimary: boolean }>('PATCH', `/attachments/${subjectId}/primary`, {
      token: adminToken,
    });
    assertStatus(marked.status, 200);
    assert(marked.json.data?.isPrimary === true, 'SUBJECT attachment must be markable as primary');

    const petLookup = await api<{
      primaryPhoto: { entityType: string; id: string } | null;
    }>('GET', `/pets/${petId}`, {
      token: adminToken,
    });
    assertStatus(petLookup.status, 200);
    assert(petLookup.json.data?.primaryPhoto?.id === subjectId, 'pet primaryPhoto must see SUBJECT attachment');
    assert(petLookup.json.data?.primaryPhoto?.entityType === 'SUBJECT', 'pet primaryPhoto must keep SUBJECT entityType');

    assertStatus((await api('DELETE', `/attachments/${subjectId}`, { token: adminToken })).status, 200);
    return 'SUBJECT attachment accepted, primary-compatible, and deleted';
  });
}

async function runDocumentTests(petId: string, clinicalRecordId: string): Promise<void> {
  let templateId = '';
  let documentId = '';
  let subjectDocumentId = '';
  const definition = {
    version: 1,
    title: `QA Prescription ${runId}`,
    showBusinessHeader: true,
    sections: [
      { kind: 'FIELD', label: 'Fecha', variable: 'document.date' },
      { kind: 'FIELD', label: 'Mascota', variable: 'pet.name' },
      { kind: 'LIST', label: 'Indicaciones', variable: 'prescription.items' },
      { kind: 'TEXT', label: 'Observaciones', variable: 'prescription.observations' },
    ],
  };

  await check('DOC-001', 'Documents', 'ADMIN creates structured template; STAFF cannot', '201 ADMIN and 403 STAFF', async () => {
    const denied = await api('POST', '/documents/templates', {
      token: staffToken,
      body: { name: 'Denied template', type: 'PRESCRIPTION', definition },
    });
    assertError(denied, 403, 'AUTH_ROLE_DENIED');
    const created = await api<{ id: string }>('POST', '/documents/templates', {
      token: adminToken,
      body: {
        name: `QA template ${runId}`,
        type: 'PRESCRIPTION',
        description: 'QA structured template',
        definition,
      },
    });
    assertStatus(created.status, 201);
    templateId = required(created.json.data?.id, 'created template id');
    createdTemplateIds.add(templateId);
    entityIds.add(templateId);
    return 'ADMIN template created; STAFF denied';
  });

  await check('DOC-002', 'Documents', 'Template rejects arbitrary variables and missing definition', '400 validation/business errors', async () => {
    const missingDefinition = await api('POST', '/documents/templates', {
      token: adminToken,
      body: { name: 'Missing definition', type: 'PRESCRIPTION' },
    });
    assertError(missingDefinition, 400, 'VALIDATION_ERROR');
    const arbitraryVariable = await api('POST', '/documents/templates', {
      token: adminToken,
      body: {
        name: 'Unsafe template',
        type: 'PRESCRIPTION',
        definition: {
          ...definition,
          sections: [{ kind: 'FIELD', label: 'Unsafe', variable: 'process.env.JWT_SECRET' }],
        },
      },
    });
    assertError(arbitraryVariable, 400, 'DOCUMENT_TEMPLATE_VARIABLE_NOT_ALLOWED');
    return 'Missing definition and arbitrary variable rejected';
  });

  await check('DOC-003', 'Documents', 'Generate immutable prescription PDF', '201 metadata without snapshot/storageKey and valid PDF download', async () => {
    const missingPrescription = await api('POST', '/documents/generate', {
      token: adminToken,
      body: { templateId, entityType: 'SUBJECT', entityId: petId },
    });
    assertError(missingPrescription, 400, 'VALIDATION_ERROR');

    const generated = await api<{ id: string }>('POST', '/documents/generate', {
      token: adminToken,
      body: {
        templateId,
        entityType: 'SUBJECT',
        entityId: petId,
        relatedEntityType: 'SUBJECT_RECORD',
        relatedEntityId: clinicalRecordId,
        prescription: {
          items: [{ name: sensitivePrescriptionText, dosage: '10 mg', frequency: 'Cada 12 horas' }],
          observations: `${sensitivePrescriptionText}-observations`,
        },
      },
    });
    assertStatus(generated.status, 201);
    documentId = required(generated.json.data?.id, 'generated document id');
    createdDocumentIds.add(documentId);
    entityIds.add(documentId);
    const serialized = JSON.stringify(generated.json);
    assert(!serialized.includes('snapshot'), 'response must not expose snapshot');
    assert(!serialized.includes('storageKey'), 'response must not expose storageKey');
    assert(!serialized.includes(sensitivePrescriptionText), 'response must not expose prescription content');

    const file = await rawApi('GET', `/documents/${documentId}/file`, { token: adminToken });
    assertStatus(file.status, 200);
    assert(file.bytes.subarray(0, 5).toString('ascii') === '%PDF-', 'download must be a PDF');
    return 'Immutable prescription generated and PDF downloaded';
  });

  await check('DOC-004', 'Documents', 'Generated document metadata and list stay safe', '200 without snapshot or storageKey', async () => {
    for (const route of [`/documents/${documentId}`, `/documents/entity/SUBJECT/${petId}`]) {
      const response = await api('GET', route, { token: adminToken });
      assertStatus(response.status, 200);
      const serialized = JSON.stringify(response.json);
      assert(!serialized.includes('snapshot'), `${route} must not expose snapshot`);
      assert(!serialized.includes('storageKey'), `${route} must not expose storageKey`);
    }
    return 'Metadata and list responses safe';
  });

  await check('DOC-005', 'Documents', 'Generate and list prescription with LiteCore SUBJECT aliases', '201 SUBJECT/SUBJECT_RECORD generation, listing, and LiteCore activity', async () => {
    const generated = await api<{ id: string; entityType: string; relatedEntityType: string }>('POST', '/documents/generate', {
      token: adminToken,
      body: {
        templateId,
        entityType: 'SUBJECT',
        entityId: petId,
        relatedEntityType: 'SUBJECT_RECORD',
        relatedEntityId: clinicalRecordId,
        prescription: {
          items: [{ name: 'Alias safe item', dosage: '5 mg' }],
        },
      },
    });
    assertStatus(generated.status, 201);
    subjectDocumentId = required(generated.json.data?.id, 'subject generated document id');
    createdDocumentIds.add(subjectDocumentId);
    entityIds.add(subjectDocumentId);
    assert(generated.json.data?.entityType === 'SUBJECT', 'generated document must keep SUBJECT entityType');
    assert(generated.json.data?.relatedEntityType === 'SUBJECT_RECORD', 'generated document must keep SUBJECT_RECORD related type');
    const serialized = JSON.stringify(generated.json);
    assert(!serialized.includes('snapshot'), 'SUBJECT response must not expose snapshot');
    assert(!serialized.includes('storageKey'), 'SUBJECT response must not expose storageKey');
    assert(!serialized.includes('Alias safe item'), 'SUBJECT response must not expose prescription content');

    const listed = await api<Array<{ id: string }>>(
      'GET',
      `/documents/entity/SUBJECT/${petId}`,
      { token: adminToken },
    );
    assertStatus(listed.status, 200);
    assert(listed.json.data?.some((item) => item.id === subjectDocumentId) === true, 'SUBJECT document must be listed');
    assert(listed.json.data?.some((item) => item.id === documentId) === true, 'SUBJECT listing must include the first prescription');
    const listedSerialized = JSON.stringify(listed.json);
    assert(!listedSerialized.includes('snapshot'), 'SUBJECT listing must not expose snapshot');
    assert(!listedSerialized.includes('storageKey'), 'SUBJECT listing must not expose storageKey');

    const activity = await prisma.activityLog.findMany({
      where: {
        action: 'document.generated',
        entityId: { in: [petId, clinicalRecordId] },
      },
      select: { entityId: true, entityType: true },
    });
    assert(
      activity.some(
        (item) =>
          item.entityId === petId &&
          item.entityType === ActivityLogEntityType.SUBJECT,
      ),
      'new document activity for pet must use SUBJECT',
    );
    assert(
      activity.some(
        (item) =>
          item.entityId === clinicalRecordId &&
          item.entityType === ActivityLogEntityType.SUBJECT_RECORD,
      ),
      'new document activity for clinical record must use SUBJECT_RECORD',
    );
    return 'SUBJECT prescription generated, listed, and LiteCore activity recorded';
  });

  await check('DOC-006', 'Documents', 'Inactive template cannot generate new documents', '200 deactivate then 400 DOCUMENT_TEMPLATE_INACTIVE', async () => {
    assertStatus((await api('DELETE', `/documents/templates/${templateId}`, { token: adminToken })).status, 200);
    const response = await api('POST', '/documents/generate', {
      token: adminToken,
      body: {
        templateId,
        entityType: 'SUBJECT',
        entityId: petId,
        prescription: { items: [{ name: 'Should fail' }] },
      },
    });
    assertError(response, 400, 'DOCUMENT_TEMPLATE_INACTIVE');
    return 'Inactive template blocked';
  });
}

async function runInventoryTests(): Promise<void> {
  let categoryId = '';
  let supplierId = '';
  let productId = '';
  let lowStockProductId = '';
  let noStockControlProductId = '';
  const internalCode = `${runId}-SKU-001`;
  const barcode = `${runId}-BAR-001`;

  await check('INV-001', 'Inventory', 'ADMIN creates product category and supplier', '201 category and supplier', async () => {
    const category = await api<{ id: string; name: string }>('POST', '/products/categories', {
      token: adminToken,
      body: {
        name: `${runId} Medicamentos`,
      },
    });
    assertStatus(category.status, 201);
    categoryId = required(category.json.data?.id, 'product category id');
    entityIds.add(categoryId);

    const supplier = await api<{ id: string; name: string }>('POST', '/products/suppliers', {
      token: adminToken,
      body: {
        name: `${runId} Proveedor Vet`,
        contactName: 'Contacto QA',
        phone: '+56911111111',
        email: `${runId}-supplier@vetlite.local`,
        notes: 'Nota interna de proveedor QA.',
      },
    });
    assertStatus(supplier.status, 201);
    supplierId = required(supplier.json.data?.id, 'supplier id');
    entityIds.add(supplierId);
    return 'Category and supplier created';
  });

  await check('INV-002', 'Inventory', 'ADMIN creates product without direct stock', '201 currentStock 0.000', async () => {
    const response = await api<{
      id: string;
      currentStock: string;
      unitOfMeasure: string;
      unitCostCents: number | null;
    }>('POST', '/products', {
      token: adminToken,
      body: {
        internalCode,
        barcode,
        name: `${runId} Antiparasitario`,
        brand: 'QA VetBrand',
        categoryId,
        supplierId,
        description: 'Producto QA para inventario.',
        salePriceCents: 1299000,
        unitCostCents: 700000,
        controlsStock: true,
        minimumStock: 2,
        unitOfMeasure: ProductUnitOfMeasure.UNIT,
      },
    });
    assertStatus(response.status, 201);
    productId = required(response.json.data?.id, 'product id');
    entityIds.add(productId);
    assert(response.json.data?.currentStock === '0.000', 'new product stock must start at 0.000');
    assert(response.json.data?.unitCostCents === 700000, 'ADMIN must see unitCostCents');
    return 'Product created with protected zero stock';
  });

  await check('INV-003', 'Inventory', 'STAFF searches product by name, internal code and barcode', '200 search results with hidden cost', async () => {
    for (const search of [`${runId} Antiparasitario`, internalCode, barcode]) {
      const response = await api<Array<{ id: string; unitCostCents: number | null }>>(
        'GET',
        `/products?search=${encodeURIComponent(search)}`,
        { token: staffToken },
      );
      assertStatus(response.status, 200);
      const product = response.json.data?.find((item) => item.id === productId);
      assert(Boolean(product), `product must be found by ${search}`);
      assert(product?.unitCostCents === null, 'STAFF must not see unitCostCents');
    }
    return 'Product found by name, code and barcode; cost hidden to STAFF';
  });

  await check('INV-004', 'Inventory', 'ADMIN registers stock-in transaction', '201 stockBefore 0.000 stockAfter 10.500', async () => {
    const response = await api<{
      product: { currentStock: string };
      movement: {
        quantityDelta: string;
        stockBefore: string;
        stockAfter: string;
        reason: string;
      };
    }>('POST', '/inventory/stock-in', {
      token: adminToken,
      body: {
        productId,
        quantity: 10.5,
        reason: InventoryMovementReason.INITIAL_STOCK,
        supplierId,
        documentNumber: `${runId}-DOC-1`,
        unitCostCents: 700000,
        notes: 'Ingreso inicial QA.',
      },
    });
    assertStatus(response.status, 201);
    assert(response.json.data?.product.currentStock === '10.500', 'product stock must be 10.500');
    assert(response.json.data?.movement.stockBefore === '0.000', 'stockBefore must be 0.000');
    assert(response.json.data?.movement.quantityDelta === '10.500', 'delta must be positive');
    assert(response.json.data?.movement.stockAfter === '10.500', 'stockAfter must be 10.500');
    return 'Stock-in updated stock and created movement';
  });

  await check('INV-005', 'Inventory', 'ADMIN adjusts stock by physical final stock', '201 delta -2.500 stockAfter 8.000', async () => {
    const response = await api<{
      product: { currentStock: string };
      movement: { quantityDelta: string; stockBefore: string; stockAfter: string };
    }>('POST', '/inventory/adjustments', {
      token: adminToken,
      body: {
        productId,
        physicalStock: 8,
        reason: InventoryMovementReason.PHYSICAL_COUNT,
        notes: 'Conteo fisico QA.',
      },
    });
    assertStatus(response.status, 201);
    assert(response.json.data?.product.currentStock === '8.000', 'product stock must be adjusted to 8.000');
    assert(response.json.data?.movement.stockBefore === '10.500', 'stockBefore must be previous stock');
    assert(response.json.data?.movement.quantityDelta === '-2.500', 'delta must be calculated by backend');
    assert(response.json.data?.movement.stockAfter === '8.000', 'stockAfter must be physical stock');
    return 'Adjustment calculated delta and updated stock';
  });

  await check('INV-006', 'Inventory', 'STAFF reads product movement history', '200 two movements with hidden cost', async () => {
    const response = await api<Array<{ unitCostCents: number | null; productId: string }>>(
      'GET',
      `/inventory/products/${productId}/movements`,
      { token: staffToken },
    );
    assertStatus(response.status, 200);
    assert((response.json.data?.length ?? 0) >= 2, 'history must include stock-in and adjustment');
    assert(response.json.data?.every((movement) => movement.productId === productId) === true, 'history must belong to product');
    assert(response.json.data?.every((movement) => movement.unitCostCents === null) === true, 'STAFF movement cost must be hidden');
    return 'Movement history visible to STAFF without costs';
  });

  await check('INV-007', 'Inventory', 'PATCH /products rejects direct currentStock update', '400 VALIDATION_ERROR and stock unchanged', async () => {
    const blocked = await api('PATCH', `/products/${productId}`, {
      token: adminToken,
      body: {
        currentStock: 999,
      },
    });
    assertError(blocked, 400, 'VALIDATION_ERROR');

    const product = await api<{ currentStock: string }>('GET', `/products/${productId}`, {
      token: adminToken,
    });
    assertStatus(product.status, 200);
    assert(product.json.data?.currentStock === '8.000', 'direct stock patch must not change stock');
    return 'Direct stock update rejected and stock preserved';
  });

  await check('INV-008', 'Inventory', 'Active duplicate barcode and internal code are rejected clearly', '409 clear product duplicate errors', async () => {
    const duplicateBarcode = await api('POST', '/products', {
      token: adminToken,
      body: {
        barcode,
        internalCode: `${runId}-SKU-002`,
        name: `${runId} Duplicado barcode`,
        salePriceCents: 1000,
      },
    });
    assertError(duplicateBarcode, 409, 'PRODUCT_BARCODE_ALREADY_EXISTS');

    const duplicateInternalCode = await api('POST', '/products', {
      token: adminToken,
      body: {
        barcode: `${runId}-BAR-002`,
        internalCode,
        name: `${runId} Duplicado codigo`,
        salePriceCents: 1000,
      },
    });
    assertError(duplicateInternalCode, 409, 'PRODUCT_INTERNAL_CODE_ALREADY_EXISTS');
    return 'Active barcode and internal code duplicates blocked';
  });

  await check('INV-009', 'Inventory', 'STAFF cannot execute stock movement', '403 AUTH_ROLE_DENIED', async () => {
    const response = await api('POST', '/inventory/stock-in', {
      token: staffToken,
      body: {
        productId,
        quantity: 1,
        reason: InventoryMovementReason.PURCHASE,
      },
    });
    assertError(response, 403, 'AUTH_ROLE_DENIED');
    return 'STAFF stock movement blocked';
  });

  await check('INV-010', 'Inventory', 'STAFF reads inventory summary alerts', '200 low/out stock visible and no-stock-control excluded', async () => {
    const lowStockProduct = await api<{ id: string }>('POST', '/products', {
      token: adminToken,
      body: {
        internalCode: `${runId}-SKU-LOW`,
        barcode: `${runId}-BAR-LOW`,
        name: `${runId} Producto bajo stock`,
        salePriceCents: 5500,
        controlsStock: true,
        minimumStock: 5,
        unitOfMeasure: ProductUnitOfMeasure.UNIT,
      },
    });
    assertStatus(lowStockProduct.status, 201);
    lowStockProductId = required(lowStockProduct.json.data?.id, 'low stock product id');
    entityIds.add(lowStockProductId);

    const noStockControlProduct = await api<{ id: string }>('POST', '/products', {
      token: adminToken,
      body: {
        internalCode: `${runId}-SKU-NOSTOCK`,
        barcode: `${runId}-BAR-NOSTOCK`,
        name: `${runId} Producto sin control stock`,
        salePriceCents: 6500,
        controlsStock: false,
        minimumStock: 999,
        unitOfMeasure: ProductUnitOfMeasure.UNIT,
      },
    });
    assertStatus(noStockControlProduct.status, 201);
    noStockControlProductId = required(
      noStockControlProduct.json.data?.id,
      'no stock control product id',
    );
    entityIds.add(noStockControlProductId);

    const summary = await api<{
      lowStockCount: number;
      outOfStockCount: number;
      negativeStockCount: number;
      lowStockProducts: Array<{ id: string; currentStock: string; minimumStock: string }>;
      outOfStockProducts: Array<{ id: string }>;
      negativeStockProducts: Array<{ id: string }>;
      recentMovements: Array<{ productId: string; unitCostCents: number | null }>;
      mostAdjustedProducts: Array<{ productId: string; adjustmentCount: number }>;
    }>('GET', '/inventory/summary', { token: staffToken });
    assertStatus(summary.status, 200);
    assert((summary.json.data?.lowStockCount ?? 0) >= 1, 'summary must count low stock products');
    assert((summary.json.data?.outOfStockCount ?? 0) >= 1, 'summary must count out-of-stock products');
    assert(summary.json.data?.negativeStockCount === 0, 'negative stock count should be zero');
    assert(
      summary.json.data?.lowStockProducts.some((product) => product.id === lowStockProductId) === true,
      'low stock product must appear',
    );
    assert(
      summary.json.data?.outOfStockProducts.some((product) => product.id === lowStockProductId) === true,
      'zero-stock product must appear as out of stock',
    );
    assert(
      summary.json.data?.lowStockProducts.some((product) => product.id === noStockControlProductId) === false,
      'product without stock control must not appear in low stock',
    );
    assert(
      summary.json.data?.outOfStockProducts.some((product) => product.id === noStockControlProductId) === false,
      'product without stock control must not appear out of stock',
    );
    assert(
      summary.json.data?.recentMovements.every((movement) => movement.unitCostCents === null) === true,
      'STAFF summary movement costs must be hidden',
    );
    assert(
      summary.json.data?.mostAdjustedProducts.some((product) => product.productId === productId) === true,
      'recent adjusted product must appear in adjustment hotspots',
    );
    return 'Summary alerts visible to STAFF and scoped to stock-controlled products';
  });

  await check('INV-011', 'Inventory', 'Stock-in removes product from low/out-of-stock alerts', '201 then summary excludes replenished product', async () => {
    const stockIn = await api('POST', '/inventory/stock-in', {
      token: adminToken,
      body: {
        productId: lowStockProductId,
        quantity: 6,
        reason: InventoryMovementReason.PURCHASE,
      },
    });
    assertStatus(stockIn.status, 201);

    const summary = await api<{
      lowStockProducts: Array<{ id: string }>;
      outOfStockProducts: Array<{ id: string }>;
      recentMovements: Array<{ productId: string }>;
    }>('GET', '/inventory/summary', { token: adminToken });
    assertStatus(summary.status, 200);
    assert(
      summary.json.data?.lowStockProducts.some((product) => product.id === lowStockProductId) === false,
      'replenished product must leave low stock alert',
    );
    assert(
      summary.json.data?.outOfStockProducts.some((product) => product.id === lowStockProductId) === false,
      'replenished product must leave out-of-stock alert',
    );
    assert(
      summary.json.data?.recentMovements.some((movement) => movement.productId === lowStockProductId) === true,
      'stock-in must appear in recent movements',
    );
    return 'Stock-in refreshed alert state';
  });

  await check('INV-012', 'Inventory', 'Adjustment updates low-stock alerts without direct stock edit', '201 low alert then 201 alert clears', async () => {
    const lowAdjustment = await api('POST', '/inventory/adjustments', {
      token: adminToken,
      body: {
        productId: lowStockProductId,
        physicalStock: 4,
        reason: InventoryMovementReason.PHYSICAL_COUNT,
      },
    });
    assertStatus(lowAdjustment.status, 201);

    const lowSummary = await api<{ lowStockProducts: Array<{ id: string }> }>(
      'GET',
      '/inventory/summary',
      { token: adminToken },
    );
    assertStatus(lowSummary.status, 200);
    assert(
      lowSummary.json.data?.lowStockProducts.some((product) => product.id === lowStockProductId) === true,
      'adjusted physical stock below minimum must appear as low stock',
    );

    const clearAdjustment = await api('POST', '/inventory/adjustments', {
      token: adminToken,
      body: {
        productId: lowStockProductId,
        physicalStock: 7,
        reason: InventoryMovementReason.ADMIN_CORRECTION,
      },
    });
    assertStatus(clearAdjustment.status, 201);

    const clearSummary = await api<{
      lowStockProducts: Array<{ id: string }>;
      mostAdjustedProducts: Array<{ productId: string; adjustmentCount: number }>;
    }>('GET', '/inventory/summary', { token: adminToken });
    assertStatus(clearSummary.status, 200);
    assert(
      clearSummary.json.data?.lowStockProducts.some((product) => product.id === lowStockProductId) === false,
      'corrected physical stock above minimum must leave low stock alert',
    );
    assert(
      clearSummary.json.data?.mostAdjustedProducts.some((product) => product.productId === lowStockProductId) === true,
      'adjusted product must appear in adjustment hotspots',
    );
    return 'Adjustment changed summary alerts through inventory movements';
  });
}

async function runQuoteProductTests(): Promise<void> {
  let productId = '';
  let inactiveProductId = '';
  let serviceId = '';
  let quoteId = '';
  const internalCode = `${runId}-QSKU-001`;
  const barcode = `${runId}-QBAR-001`;

  await check('QPR-001', 'Quote products', 'ADMIN creates active product with stock and service for quote tests', '201 resources and one initial movement', async () => {
    const product = await api<{ id: string; currentStock: string }>('POST', '/products', {
      token: adminToken,
      body: {
        internalCode,
        barcode,
        name: `${runId} Producto cotizable`,
        salePriceCents: 432100,
        controlsStock: true,
        minimumStock: 1,
        unitOfMeasure: ProductUnitOfMeasure.BOX,
      },
    });
    assertStatus(product.status, 201);
    productId = required(product.json.data?.id, 'quote product id');
    entityIds.add(productId);

    const stockIn = await api('POST', '/inventory/stock-in', {
      token: adminToken,
      body: {
        productId,
        quantity: 5,
        reason: InventoryMovementReason.INITIAL_STOCK,
      },
    });
    assertStatus(stockIn.status, 201);

    const inactiveProduct = await api<{ id: string }>('POST', '/products', {
      token: adminToken,
      body: {
        internalCode: `${runId}-QSKU-INACTIVE`,
        barcode: `${runId}-QBAR-INACTIVE`,
        name: `${runId} Producto inactivo cotizacion`,
        salePriceCents: 111100,
        active: false,
        controlsStock: true,
        unitOfMeasure: ProductUnitOfMeasure.UNIT,
      },
    });
    assertStatus(inactiveProduct.status, 201);
    inactiveProductId = required(inactiveProduct.json.data?.id, 'inactive quote product id');
    entityIds.add(inactiveProductId);

    const service = await api<{ id: string }>('POST', '/services', {
      token: adminToken,
      body: {
        name: `${runId} Servicio para cotizacion producto`,
        durationMinutes: 30,
        priceCents: 100000,
      },
    });
    assertStatus(service.status, 201);
    serviceId = required(service.json.data?.id, 'quote product service id');
    entityIds.add(serviceId);

    const movementCount = await prisma.inventoryMovement.count({
      where: { productId },
    });
    assert(movementCount === 1, 'setup must create exactly one inventory movement');
    assert(product.json.data?.currentStock === '0.000', 'product starts without direct stock');
    return 'Product, stock and service ready for quote-product tests';
  });

  await check('QPR-002', 'Quote products', 'Create quote with PRODUCT item stores snapshots and does not move stock', '201 product item, total from backend, stock unchanged', async () => {
    const before = await getProductStockAndMovementCount(productId);
    const response = await api<{
      id: string;
      totalCents: number;
      items: Array<{
        itemType: string;
        productId: string | null;
        productNameSnapshot: string | null;
        productInternalCodeSnapshot: string | null;
        productBarcodeSnapshot: string | null;
        productUnitOfMeasureSnapshot: string | null;
        quantity: string;
        unitPriceCents: number;
        lineTotalCents: number;
      }>;
    }>('POST', '/quotes', {
      token: adminToken,
      body: {
        customerName: `${runId} Cliente quote producto`,
        items: [
          {
            itemType: 'PRODUCT',
            productId,
            quantity: 2,
          },
        ],
      },
    });
    assertStatus(response.status, 201);
    quoteId = required(response.json.data?.id, 'quote product quote id');
    entityIds.add(quoteId);

    const productItem = required(response.json.data?.items[0], 'product quote item');
    assert(productItem.itemType === 'PRODUCT', 'item type must be PRODUCT');
    assert(productItem.productId === productId, 'productId must be returned');
    assert(productItem.productNameSnapshot === `${runId} Producto cotizable`, 'product name snapshot must be stored');
    assert(productItem.productInternalCodeSnapshot === internalCode, 'internal code snapshot must be stored');
    assert(productItem.productBarcodeSnapshot === barcode, 'barcode snapshot must be stored');
    assert(productItem.productUnitOfMeasureSnapshot === ProductUnitOfMeasure.BOX, 'unit snapshot must be stored');
    assert(productItem.unitPriceCents === 432100, 'unit price must copy from backend product');
    assert(productItem.lineTotalCents === 864200, 'line total must be calculated by backend');
    assert(response.json.data?.totalCents === 864200, 'quote total must be calculated by backend');

    const after = await getProductStockAndMovementCount(productId);
    assert(after.currentStock === before.currentStock, 'quote creation must not change stock');
    assert(after.movementCount === before.movementCount, 'quote creation must not create inventory movement');
    return 'PRODUCT quote item saved with snapshots and no stock movement';
  });

  await check('QPR-003', 'Quote products', 'Edit DRAFT quote to mixed PRODUCT + SERVICE + MANUAL', '200 mixed items and total; stock/movements unchanged', async () => {
    const before = await getProductStockAndMovementCount(productId);
    const response = await api<{
      totalCents: number;
      items: Array<{ itemType: string; lineTotalCents: number }>;
    }>('PATCH', `/quotes/${quoteId}`, {
      token: adminToken,
      body: {
        items: [
          {
            itemType: 'PRODUCT',
            productId,
            quantity: 1.5,
          },
          {
            itemType: 'SERVICE',
            serviceId,
            quantity: 2,
          },
          {
            itemType: 'MANUAL',
            description: 'Item manual QA seguro',
            quantity: 1,
            unitPriceCents: 50000,
          },
        ],
      },
    });
    assertStatus(response.status, 200);
    assert(response.json.data?.items.map((item) => item.itemType).join('|') === 'PRODUCT|SERVICE|MANUAL', 'mixed item order must be preserved');
    assert(response.json.data?.totalCents === 898150, 'mixed quote total must be calculated by backend');

    const after = await getProductStockAndMovementCount(productId);
    assert(after.currentStock === before.currentStock, 'draft edit must not change stock');
    assert(after.movementCount === before.movementCount, 'draft edit must not create inventory movement');
    return 'DRAFT quote edited with mixed items and inventory untouched';
  });

  await check('QPR-004', 'Quote products', 'Quote transitions and PDF keep product item without moving stock', 'send/accept/reject/cancel paths and PDF snapshot safe', async () => {
    const before = await getProductStockAndMovementCount(productId);
    const sent = await api<{ status: string }>('POST', `/quotes/${quoteId}/send`, {
      token: adminToken,
    });
    assertStatus(sent.status, 200);
    assert(sent.json.data?.status === 'SENT', 'quote must be SENT');

    const accepted = await api<{ status: string }>('POST', `/quotes/${quoteId}/accept`, {
      token: adminToken,
    });
    assertStatus(accepted.status, 200);
    assert(accepted.json.data?.status === 'ACCEPTED', 'quote must be ACCEPTED');

    const secondQuote = await api<{ id: string }>('POST', '/quotes', {
      token: adminToken,
      body: {
        items: [{ itemType: 'PRODUCT', productId, quantity: 1 }],
      },
    });
    assertStatus(secondQuote.status, 201);
    const secondQuoteId = required(secondQuote.json.data?.id, 'second quote id');
    entityIds.add(secondQuoteId);
    assertStatus((await api('POST', `/quotes/${secondQuoteId}/send`, { token: adminToken })).status, 200);
    assertStatus((await api('POST', `/quotes/${secondQuoteId}/reject`, { token: adminToken })).status, 200);

    const thirdQuote = await api<{ id: string }>('POST', '/quotes', {
      token: adminToken,
      body: {
        items: [{ itemType: 'PRODUCT', productId, quantity: 1 }],
      },
    });
    assertStatus(thirdQuote.status, 201);
    const thirdQuoteId = required(thirdQuote.json.data?.id, 'third quote id');
    entityIds.add(thirdQuoteId);
    assertStatus((await api('POST', `/quotes/${thirdQuoteId}/cancel`, { token: adminToken })).status, 200);

    const document = await api<{ id: string }>('POST', `/quotes/${quoteId}/documents`, {
      token: adminToken,
    });
    assertStatus(document.status, 201);
    const documentId = required(document.json.data?.id, 'quote document id');
    createdDocumentIds.add(documentId);

    const generated = await prisma.generatedDocument.findUnique({
      where: { id: documentId },
      select: { snapshot: true },
    });
    const serializedSnapshot = JSON.stringify(generated?.snapshot);
    assert(serializedSnapshot.includes(`${runId} Producto cotizable`), 'PDF snapshot must include product item snapshot');
    assert(serializedSnapshot.includes(internalCode), 'PDF snapshot must include internal code snapshot');

    const pdf = await rawApi('GET', `/documents/${documentId}/file`, {
      token: adminToken,
    });
    assertStatus(pdf.status, 200);
    assert(pdf.bytes.slice(0, 4).toString('utf8') === '%PDF', 'download must be a PDF');

    const after = await getProductStockAndMovementCount(productId);
    assert(after.currentStock === before.currentStock, 'transitions/PDF must not change stock');
    assert(after.movementCount === before.movementCount, 'transitions/PDF must not create inventory movement');
    return 'Quote transitions and PDF kept inventory untouched';
  });

  await check('QPR-005', 'Quote products', 'Inactive and missing products are rejected', '409 inactive and 404 missing product', async () => {
    const inactive = await api('POST', '/quotes', {
      token: adminToken,
      body: {
        items: [{ itemType: 'PRODUCT', productId: inactiveProductId, quantity: 1 }],
      },
    });
    assertError(inactive, 409, 'QUOTE_PRODUCT_INACTIVE');

    const missing = await api('POST', '/quotes', {
      token: adminToken,
      body: {
        items: [{ itemType: 'PRODUCT', productId: 'cmissingproductforquote123456', quantity: 1 }],
      },
    });
    assertError(missing, 404, 'PRODUCT_NOT_FOUND');
    return 'Inactive and missing quote products rejected';
  });

  await check('QPR-006', 'Quote products', 'STAFF keeps quote permissions and audit avoids product snapshots', 'STAFF can create own product quote; audit stores IDs/flags only', async () => {
    const response = await api<{ id: string; items: Array<{ itemType: string }> }>('POST', '/quotes', {
      token: staffToken,
      body: {
        items: [{ itemType: 'PRODUCT', productId, quantity: 1 }],
      },
    });
    assertStatus(response.status, 201);
    const staffQuoteId = required(response.json.data?.id, 'staff quote id');
    entityIds.add(staffQuoteId);

    const staffDetail = await api('GET', `/quotes/${staffQuoteId}`, {
      token: staffToken,
    });
    assertStatus(staffDetail.status, 200);

    const audit = await prisma.systemEvent.findMany({
      where: {
        entityId: { in: [quoteId, staffQuoteId] },
        action: { in: ['quote.created', 'quote.updated', 'quote.sent', 'quote.accepted', 'quote.document_generated'] },
      },
      select: { metadata: true },
    });
    const serialized = JSON.stringify(audit);
    assert(serialized.includes(productId), 'audit should include product ID');
    assert(serialized.includes('productItemCount'), 'audit should include product flags/counts');
    assert(!serialized.includes(`${runId} Producto cotizable`), 'audit must not include product name snapshot');
    assert(!serialized.includes(barcode), 'audit must not include product barcode snapshot');
    return 'STAFF permissions and safe audit verified';
  });
}

async function runSalesTests(): Promise<void> {
  let serviceId = '';
  let stockProductId = '';
  let noStockProductId = '';
  let insufficientProductId = '';
  let directSaleId = '';
  let noStockSaleId = '';
  let quoteSaleId = '';
  let workSessionSaleId = '';
  let staffSaleId = '';
  let workSessionProductId = '';
  let totalPaymentSaleId = '';
  let totalPaymentId = '';
  let partialPaymentSaleId = '';
  let partialPaymentId = '';
  let staffPaymentId = '';
  let cashSessionId = '';
  let adminInMovementId = '';
  let pettyCashExpenseMovementId = '';
  let cardPaymentId = '';
  const saleProductName = `${runId} Producto venta stock`;
  const saleProductBarcode = `${runId}-SALE-BAR-001`;
  const sensitiveSaleNote = `${runId}-private-sale-note`;
  const sensitivePaymentReference = `${runId}-private-payment-reference`;
  const sensitivePaymentNote = `${runId}-private-payment-note`;

  await check('SAL-001', 'Sales', 'Create DIRECT DRAFT with product, service and manual', '201 DRAFT snapshots and no stock movement', async () => {
    const service = await api<{ id: string }>('POST', '/services', {
      token: adminToken,
      body: {
        name: `${runId} Servicio venta`,
        description: 'Servicio para prueba de venta.',
        durationMinutes: 20,
        priceCents: 150000,
      },
    });
    assertStatus(service.status, 201);
    serviceId = required(service.json.data?.id, 'sale service id');
    entityIds.add(serviceId);

    const stockProduct = await api<{ id: string }>('POST', '/products', {
      token: adminToken,
      body: {
        internalCode: `${runId}-SALE-SKU-001`,
        barcode: saleProductBarcode,
        name: saleProductName,
        salePriceCents: 250000,
        controlsStock: true,
        minimumStock: 1,
        unitOfMeasure: ProductUnitOfMeasure.UNIT,
      },
    });
    assertStatus(stockProduct.status, 201);
    stockProductId = required(stockProduct.json.data?.id, 'sale stock product id');
    entityIds.add(stockProductId);

    assertStatus(
      (
        await api('POST', '/inventory/stock-in', {
          token: adminToken,
          body: {
            productId: stockProductId,
            quantity: 10,
            reason: InventoryMovementReason.INITIAL_STOCK,
          },
        })
      ).status,
      201,
    );

    const noStockProduct = await api<{ id: string }>('POST', '/products', {
      token: adminToken,
      body: {
        internalCode: `${runId}-SALE-SKU-NOSTOCK`,
        name: `${runId} Producto venta sin control`,
        salePriceCents: 90000,
        controlsStock: false,
        unitOfMeasure: ProductUnitOfMeasure.UNIT,
      },
    });
    assertStatus(noStockProduct.status, 201);
    noStockProductId = required(noStockProduct.json.data?.id, 'sale no-stock product id');
    entityIds.add(noStockProductId);

    const before = await getProductStockAndMovementCount(stockProductId);
    const sale = await api<{
      id: string;
      status: string;
      items: Array<{
        itemType: string;
        stockHandling: string;
        quantity: string;
        productNameSnapshot: string | null;
      }>;
    }>('POST', '/sales', {
      token: adminToken,
      body: {
        status: 'DRAFT',
        notes: sensitiveSaleNote,
        items: [
          { itemType: 'PRODUCT', productId: stockProductId, quantity: 2 },
          { itemType: 'SERVICE', serviceId, quantity: 1 },
          {
            itemType: 'MANUAL',
            description: 'Item manual venta',
            quantity: 1,
            unitPriceCents: 333000,
          },
        ],
      },
    });
    assertStatus(sale.status, 201);
    directSaleId = required(sale.json.data?.id, 'direct sale id');
    entityIds.add(directSaleId);
    assert(sale.json.data?.status === SaleStatus.DRAFT, 'sale must start as DRAFT');
    assert(sale.json.data?.items.length === 3, 'sale must include three items');
    assert(
      sale.json.data?.items.some(
        (item) =>
          item.itemType === 'PRODUCT' &&
          item.stockHandling === SaleItemStockHandling.SALE_MOVES_STOCK &&
          item.productNameSnapshot === saleProductName,
      ) === true,
      'product snapshot and SALE_MOVES_STOCK handling must be stored',
    );
    const after = await getProductStockAndMovementCount(stockProductId);
    assert(after.currentStock === before.currentStock, 'DRAFT sale must not move stock');
    assert(after.movementCount === before.movementCount, 'DRAFT sale must not create movement');
    return 'Direct DRAFT sale stored snapshots without moving stock';
  });

  await check('SAL-002', 'Sales', 'Create PENDING sale does not move or reserve stock', '201 PENDING and stock unchanged', async () => {
    const before = await getProductStockAndMovementCount(stockProductId);
    const sale = await api<{ id: string; status: string }>('POST', '/sales', {
      token: adminToken,
      body: {
        status: 'PENDING',
        items: [{ itemType: 'PRODUCT', productId: stockProductId, quantity: 1 }],
      },
    });
    assertStatus(sale.status, 201);
    entityIds.add(required(sale.json.data?.id, 'pending sale id'));
    assert(sale.json.data?.status === SaleStatus.PENDING, 'sale must be PENDING');
    const after = await getProductStockAndMovementCount(stockProductId);
    assert(after.currentStock === before.currentStock, 'PENDING sale must not move stock');
    assert(after.movementCount === before.movementCount, 'PENDING sale must not create movement');
    return 'Pending sale preserved stock until confirmation';
  });

  await check('SAL-003', 'Sales', 'Confirm DIRECT sale with stock-controlled product decreases stock', 'SALE_OUT movement with before/after stock', async () => {
    const before = await getProductStockAndMovementCount(stockProductId);
    const confirmed = await api<{
      status: string;
      confirmedById: string | null;
      items: Array<{ productId: string | null; inventoryMovementId: string | null }>;
    }>('POST', `/sales/${directSaleId}/confirm`, { token: adminToken });
    assertStatus(confirmed.status, 200);
    assert(confirmed.json.data?.status === SaleStatus.CONFIRMED, 'sale must be CONFIRMED');
    assert(confirmed.json.data?.confirmedById === adminUserId, 'confirmedById must derive from actor');
    const productLine = required(
      confirmed.json.data?.items.find((item) => item.productId === stockProductId),
      'confirmed product line',
    );
    assert(Boolean(productLine.inventoryMovementId), 'stock product line must reference SALE_OUT movement');
    const after = await getProductStockAndMovementCount(stockProductId);
    assert(after.currentStock === '8.000', 'stock must decrease from 10 to 8');
    assert(after.movementCount === before.movementCount + 1, 'one SALE_OUT movement must be created');
    const movement = required(
      await prisma.inventoryMovement.findUnique({
        where: { id: required(productLine.inventoryMovementId, 'sale out movement id') },
      }),
      'sale out movement',
    );
    assert(movement.type === InventoryMovementType.SALE_OUT, 'movement must be SALE_OUT');
    assert(movement.sourceType === InventoryMovementSourceType.SALE_ITEM, 'movement sourceType must be SALE_ITEM');
    assert(movement.quantityDelta.toFixed(3) === '-2.000', 'SALE_OUT delta must be negative quantity');
    assert(movement.stockBefore.toFixed(3) === '10.000', 'stockBefore must be saved');
    assert(movement.stockAfter.toFixed(3) === '8.000', 'stockAfter must be saved');
    return 'Direct sale confirmation created SALE_OUT and updated stock';
  });

  await check('SAL-004', 'Sales', 'Confirm product without stock control creates no movement', 'CONFIRMED sale with NO_STOCK_CONTROL and unchanged stock', async () => {
    const before = await getProductStockAndMovementCount(noStockProductId);
    const sale = await api<{ id: string }>('POST', '/sales', {
      token: adminToken,
      body: {
        items: [{ itemType: 'PRODUCT', productId: noStockProductId, quantity: 3 }],
      },
    });
    assertStatus(sale.status, 201);
    noStockSaleId = required(sale.json.data?.id, 'no-stock sale id');
    entityIds.add(noStockSaleId);
    const confirmed = await api<{
      status: string;
      items: Array<{ productId: string | null; inventoryMovementId: string | null; stockHandling: string }>;
    }>('POST', `/sales/${noStockSaleId}/confirm`, { token: adminToken });
    assertStatus(confirmed.status, 200);
    assert(
      confirmed.json.data?.items.some(
        (item) =>
          item.productId === noStockProductId &&
          item.stockHandling === SaleItemStockHandling.NO_STOCK_CONTROL &&
          item.inventoryMovementId === null,
      ) === true,
      'no-stock product must not create movement',
    );
    const after = await getProductStockAndMovementCount(noStockProductId);
    assert(after.currentStock === before.currentStock, 'no-stock currentStock must not change');
    assert(after.movementCount === before.movementCount, 'no-stock movement count must not change');
    return 'Product without stock control confirmed without movement';
  });

  await check('SAL-005', 'Sales', 'Insufficient stock blocks confirmation', '409 STOCK_NOT_ENOUGH', async () => {
    const product = await api<{ id: string }>('POST', '/products', {
      token: adminToken,
      body: {
        internalCode: `${runId}-SALE-SKU-LOW`,
        name: `${runId} Producto venta insuficiente`,
        salePriceCents: 100000,
        controlsStock: true,
        unitOfMeasure: ProductUnitOfMeasure.UNIT,
      },
    });
    assertStatus(product.status, 201);
    insufficientProductId = required(product.json.data?.id, 'insufficient product id');
    entityIds.add(insufficientProductId);
    assertStatus(
      (
        await api('POST', '/inventory/stock-in', {
          token: adminToken,
          body: {
            productId: insufficientProductId,
            quantity: 1,
            reason: InventoryMovementReason.INITIAL_STOCK,
          },
        })
      ).status,
      201,
    );
    const sale = await api<{ id: string }>('POST', '/sales', {
      token: adminToken,
      body: {
        items: [{ itemType: 'PRODUCT', productId: insufficientProductId, quantity: 2 }],
      },
    });
    assertStatus(sale.status, 201);
    entityIds.add(required(sale.json.data?.id, 'insufficient sale id'));
    assertError(
      await api('POST', `/sales/${sale.json.data?.id}/confirm`, { token: adminToken }),
      409,
      'STOCK_NOT_ENOUGH',
    );
    assert((await getProductStockAndMovementCount(insufficientProductId)).currentStock === '1.000', 'failed confirmation must not change stock');
    return 'Insufficient stock blocked sale confirmation';
  });

  await check('SAL-006', 'Sales', 'Double confirmation is rejected', '409 SALE_ALREADY_CONFIRMED', async () => {
    assertError(
      await api('POST', `/sales/${directSaleId}/confirm`, { token: adminToken }),
      409,
      'SALE_ALREADY_CONFIRMED',
    );
    return 'Confirmed sale cannot be confirmed twice';
  });

  await check('SAL-007', 'Sales', 'Void confirmed sale reverses only sale stock movements', 'SALE_VOID for SALE_OUT item only', async () => {
    const beforeStockProduct = await getProductStockAndMovementCount(stockProductId);
    const beforeNoStockProduct = await getProductStockAndMovementCount(noStockProductId);
    const response = await api<{
      status: string;
      voidedById: string | null;
      items: Array<{ productId: string | null; inventoryMovementId: string | null }>;
    }>('POST', `/sales/${directSaleId}/void`, {
      token: adminToken,
      body: { reason: 'Anulacion QA venta confirmada.' },
    });
    assertStatus(response.status, 200);
    assert(response.json.data?.status === SaleStatus.VOIDED, 'sale must be VOIDED');
    assert(response.json.data?.voidedById === adminUserId, 'voidedById must derive from ADMIN');
    const afterStockProduct = await getProductStockAndMovementCount(stockProductId);
    const afterNoStockProduct = await getProductStockAndMovementCount(noStockProductId);
    assert(afterStockProduct.currentStock === '10.000', 'SALE_VOID must restore stock product quantity');
    assert(afterStockProduct.movementCount === beforeStockProduct.movementCount + 1, 'one SALE_VOID movement must be created');
    assert(afterNoStockProduct.currentStock === beforeNoStockProduct.currentStock, 'no-stock product must remain unchanged');
    assert(afterNoStockProduct.movementCount === beforeNoStockProduct.movementCount, 'no-stock product must not create void movement');
    const reversal = await prisma.inventoryMovement.findFirst({
      where: {
        productId: stockProductId,
        type: InventoryMovementType.SALE_VOID,
      },
      orderBy: { createdAt: 'desc' },
    });
    assert(Boolean(reversal), 'void must create SALE_VOID movement');
    assert(reversal?.quantityDelta.toFixed(3) === '2.000', 'SALE_VOID delta must be positive');
    return 'Voiding sale reversed only items that created SALE_OUT';
  });

  await check('SAL-008', 'Sales', 'Sale from quote copies snapshots and confirms stock', 'Quote sale item source and SALE_OUT on confirm', async () => {
    const quoteProduct = await api<{ id: string }>('POST', '/products', {
      token: adminToken,
      body: {
        internalCode: `${runId}-SALE-SKU-QUOTE`,
        name: `${runId} Producto venta quote`,
        salePriceCents: 70000,
        controlsStock: true,
        unitOfMeasure: ProductUnitOfMeasure.UNIT,
      },
    });
    assertStatus(quoteProduct.status, 201);
    const quoteProductId = required(quoteProduct.json.data?.id, 'quote sale product id');
    entityIds.add(quoteProductId);
    assertStatus(
      (
        await api('POST', '/inventory/stock-in', {
          token: adminToken,
          body: {
            productId: quoteProductId,
            quantity: 4,
            reason: InventoryMovementReason.INITIAL_STOCK,
          },
        })
      ).status,
      201,
    );
    const quote = await api<{ id: string }>('POST', '/quotes', {
      token: adminToken,
      body: {
        items: [{ itemType: 'PRODUCT', productId: quoteProductId, quantity: 2 }],
      },
    });
    assertStatus(quote.status, 201);
    const quoteId = required(quote.json.data?.id, 'sale quote id');
    entityIds.add(quoteId);
    assertStatus((await api('POST', `/quotes/${quoteId}/send`, { token: adminToken })).status, 200);
    assertStatus((await api('POST', `/quotes/${quoteId}/accept`, { token: adminToken })).status, 200);

    const sale = await api<{
      id: string;
      quoteId: string | null;
      items: Array<{ sourceType: string; quoteItemId: string | null; productNameSnapshot: string | null }>;
    }>('POST', `/sales/from-quote/${quoteId}`, { token: adminToken });
    assertStatus(sale.status, 201);
    quoteSaleId = required(sale.json.data?.id, 'quote sale id');
    entityIds.add(quoteSaleId);
    assert(sale.json.data?.quoteId === quoteId, 'sale must link quote');
    assert(
      sale.json.data?.items.every((item) => item.sourceType === 'QUOTE_ITEM' && Boolean(item.quoteItemId)) === true,
      'sale items must reference quote items',
    );
    assert(
      sale.json.data?.items.some((item) => item.productNameSnapshot === `${runId} Producto venta quote`) === true,
      'sale must copy product snapshot from quote',
    );
    const confirmed = await api<{ status: string }>('POST', `/sales/${quoteSaleId}/confirm`, {
      token: adminToken,
    });
    assertStatus(confirmed.status, 200);
    assert(confirmed.json.data?.status === SaleStatus.CONFIRMED, 'quote sale must confirm');
    assert((await getProductStockAndMovementCount(quoteProductId)).currentStock === '2.000', 'quote sale confirmation must decrease stock');
    return 'Sale from quote copied snapshots and moved stock on confirmation';
  });

  await check('SAL-009', 'Sales', 'Sale from WorkSession does not double discount used products', 'ALREADY_MOVED product lines and no SALE_OUT/SALE_VOID', async () => {
    const wsProduct = await api<{ id: string }>('POST', '/products', {
      token: adminToken,
      body: {
        internalCode: `${runId}-SALE-SKU-WS`,
        name: `${runId} Producto venta atencion`,
        salePriceCents: 50000,
        controlsStock: true,
        unitOfMeasure: ProductUnitOfMeasure.UNIT,
      },
    });
    assertStatus(wsProduct.status, 201);
    const wsProductId = required(wsProduct.json.data?.id, 'work session sale product id');
    entityIds.add(wsProductId);
    assertStatus(
      (
        await api('POST', '/inventory/stock-in', {
          token: adminToken,
          body: {
            productId: wsProductId,
            quantity: 5,
            reason: InventoryMovementReason.INITIAL_STOCK,
          },
        })
      ).status,
      201,
    );
    const tutor = await api<{ id: string }>('POST', '/tutors', {
      token: adminToken,
      body: {
        firstName: `${runId} Venta`,
        lastName: 'Atencion',
        phone: '+56911111111',
      },
    });
    assertStatus(tutor.status, 201);
    const tutorId = required(tutor.json.data?.id, 'sales ws tutor id');
    entityIds.add(tutorId);
    const pet = await api<{ id: string }>('POST', '/pets', {
      token: adminToken,
      body: {
        name: `${runId} Mascota Venta`,
        species: 'Perro',
        tutorId,
      },
    });
    assertStatus(pet.status, 201);
    const petId = required(pet.json.data?.id, 'sales ws pet id');
    entityIds.add(petId);
    const workSession = await api<{ id: string }>('POST', '/work-sessions/direct', {
      token: adminToken,
      body: { petId, professionalId: adminUserId },
    });
    assertStatus(workSession.status, 201);
    const workSessionId = required(workSession.json.data?.id, 'sales work session id');
    entityIds.add(workSessionId);
    assertStatus(
      (
        await api('POST', `/work-sessions/${workSessionId}/services`, {
          token: adminToken,
          body: { serviceId, quantity: 1 },
        })
      ).status,
      201,
    );
    const productLine = await api<{ id: string }>('POST', `/work-sessions/${workSessionId}/products`, {
      token: adminToken,
      body: { productId: wsProductId, quantity: 2 },
    });
    assertStatus(productLine.status, 201);
    workSessionProductId = required(productLine.json.data?.id, 'sales work session product line id');
    entityIds.add(workSessionProductId);
    assert((await getProductStockAndMovementCount(wsProductId)).currentStock === '3.000', 'WorkSession product use must decrease stock before sale');
    assertStatus(
      (
        await api('POST', `/work-sessions/${workSessionId}/complete`, {
          token: adminToken,
          body: { notes: 'Cierre QA para venta desde atencion.' },
        })
      ).status,
      200,
    );

    const sale = await api<{
      id: string;
      workSessionId: string | null;
      items: Array<{ sourceType: string; sourceId: string | null; stockHandling: string; inventoryMovementId: string | null }>;
    }>('POST', `/sales/from-work-session/${workSessionId}`, { token: adminToken });
    assertStatus(sale.status, 201);
    workSessionSaleId = required(sale.json.data?.id, 'work session sale id');
    entityIds.add(workSessionSaleId);
    assert(sale.json.data?.workSessionId === workSessionId, 'sale must link WorkSession');
    assert(
      sale.json.data?.items.some(
        (item) =>
          item.sourceType === 'WORK_SESSION_PRODUCT' &&
          item.sourceId === workSessionProductId &&
          item.stockHandling === SaleItemStockHandling.ALREADY_MOVED,
      ) === true,
      'WorkSession product line must be ALREADY_MOVED',
    );
    const beforeConfirm = await getProductStockAndMovementCount(wsProductId);
    assertStatus((await api('POST', `/sales/${workSessionSaleId}/confirm`, { token: adminToken })).status, 200);
    const afterConfirm = await getProductStockAndMovementCount(wsProductId);
    assert(afterConfirm.currentStock === beforeConfirm.currentStock, 'WorkSession sale confirm must not double discount');
    assert(afterConfirm.movementCount === beforeConfirm.movementCount, 'WorkSession sale confirm must not create SALE_OUT');
    assertStatus(
      (
        await api('POST', `/sales/${workSessionSaleId}/void`, {
          token: adminToken,
          body: { reason: 'Anulacion QA venta desde atencion.' },
        })
      ).status,
      200,
    );
    const afterVoid = await getProductStockAndMovementCount(wsProductId);
    assert(afterVoid.currentStock === beforeConfirm.currentStock, 'WorkSession sale void must not reverse WorkSession use');
    assert(afterVoid.movementCount === beforeConfirm.movementCount, 'WorkSession sale void must not create SALE_VOID');
    return 'WorkSession sale copied products without double discount or sale reversals';
  });

  await check('SAL-010', 'Sales', 'ADMIN/STAFF permissions are enforced', 'STAFF can create/view/cancel own sales but cannot void confirmed sales', async () => {
    const staffSale = await api<{ id: string }>('POST', '/sales', {
      token: staffToken,
      body: {
        items: [
          {
            itemType: 'MANUAL',
            description: 'Venta manual staff',
            quantity: 1,
            unitPriceCents: 1000,
          },
        ],
      },
    });
    assertStatus(staffSale.status, 201);
    staffSaleId = required(staffSale.json.data?.id, 'staff sale id');
    entityIds.add(staffSaleId);
    assertStatus((await api('GET', `/sales/${staffSaleId}`, { token: staffToken })).status, 200);
    assertStatus(
      (
        await api('POST', `/sales/${staffSaleId}/cancel`, {
          token: staffToken,
          body: { reason: 'Cancelacion staff QA.' },
        })
      ).status,
      200,
    );

    const confirmedStaffSale = await api<{ id: string }>('POST', '/sales', {
      token: staffToken,
      body: {
        items: [
          {
            itemType: 'MANUAL',
            description: 'Venta confirmada staff',
            quantity: 1,
            unitPriceCents: 1000,
          },
        ],
      },
    });
    assertStatus(confirmedStaffSale.status, 201);
    const confirmedStaffSaleId = required(confirmedStaffSale.json.data?.id, 'confirmed staff sale id');
    entityIds.add(confirmedStaffSaleId);
    assertStatus((await api('POST', `/sales/${confirmedStaffSaleId}/confirm`, { token: staffToken })).status, 200);
    assertError(
      await api('POST', `/sales/${confirmedStaffSaleId}/void`, {
        token: staffToken,
        body: { reason: 'Intento staff.' },
      }),
      403,
      'AUTH_ROLE_DENIED',
    );
    return 'STAFF operational permissions and ADMIN-only void verified';
  });

  await check('SAL-011', 'Sales', 'Sales audit is safe', 'SystemEvent and ActivityLog store IDs/counts/flags but no item snapshots or sensitive notes', async () => {
    const systemEvents = await prisma.systemEvent.findMany({
      where: {
        action: {
          in: [
            'sale.created',
            'sale.confirmed',
            'sale.cancelled',
            'sale.voided',
            'inventory.sale_out',
            'inventory.sale_void',
          ],
        },
        actorUserId: { in: [adminUserId, staffUserId] },
      },
      select: { action: true, metadata: true },
    });
    for (const action of [
      'sale.created',
      'sale.confirmed',
      'sale.cancelled',
      'sale.voided',
      'inventory.sale_out',
      'inventory.sale_void',
    ]) {
      assert(systemEvents.some((event) => event.action === action), `SystemEvent must include ${action}`);
    }
    const activities = await prisma.activityLog.findMany({
      where: {
        action: { in: ['sale.created', 'sale.confirmed', 'sale.cancelled', 'sale.voided'] },
        actorUserId: { in: [adminUserId, staffUserId] },
      },
      select: { metadata: true, title: true },
    });
    const serialized = JSON.stringify({ systemEvents, activities });
    assert(serialized.includes('productItemCount'), 'audit should include item counts');
    assert(serialized.includes(stockProductId), 'inventory audit should include product IDs');
    for (const forbidden of [
      sensitiveSaleNote,
      saleProductName,
      saleProductBarcode,
      'Item manual venta',
      'passwordHash',
      'storageKey',
      'JWT',
    ]) {
      assert(!serialized.includes(forbidden), `sales audit must not contain ${forbidden}`);
    }
    return 'Sales audit metadata stayed safe';
  });

  await check('CASH-001', 'Cash register', 'Payment without open cash session is blocked', '409 CASH_SESSION_REQUIRED', async () => {
    const sale = await api<{ id: string }>('POST', '/sales', {
      token: adminToken,
      body: {
        items: [
          {
            itemType: 'MANUAL',
            description: 'Venta sin caja abierta',
            quantity: 1,
            unitPriceCents: 1000,
          },
        ],
      },
    });
    assertStatus(sale.status, 201);
    const noCashSessionSaleId = required(sale.json.data?.id, 'no cash session sale id');
    entityIds.add(noCashSessionSaleId);
    assertStatus((await api('POST', `/sales/${noCashSessionSaleId}/confirm`, { token: adminToken })).status, 200);

    assertError(
      await api('POST', `/sales/${noCashSessionSaleId}/payments`, {
        token: adminToken,
        body: { amountCents: 1000, method: PaymentMethod.CASH },
      }),
      409,
      'CASH_SESSION_REQUIRED',
    );
    return 'Payment was blocked until an ADMIN opens cash session';
  });

  await check('CASH-002', 'Cash register', 'ADMIN opens cash session', '201 OPEN with backend actor and opening float', async () => {
    const response = await api<{ id: string; status: string; openingFloatCents: number; openedById: string; hasOpeningNote: boolean }>(
      'POST',
      '/cash-sessions/open',
      {
        token: adminToken,
        body: {
          openingFloatCents: 10000,
          openingNote: `${runId}-private-opening-note`,
        },
      },
    );
    assertStatus(response.status, 201);
    cashSessionId = required(response.json.data?.id, 'cash session id');
    entityIds.add(cashSessionId);
    assert(response.json.data?.status === 'OPEN', 'cash session must be OPEN');
    assert(response.json.data?.openingFloatCents === 10000, 'opening float must persist');
    assert(response.json.data?.openedById === adminUserId, 'openedById must derive from ADMIN');
    assert(response.json.data?.hasOpeningNote === true, 'summary must expose note flag');
    return 'Cash session opened by ADMIN with safe summary';
  });

  await check('CASH-003', 'Cash register', 'Second open cash session is blocked', '409 CASH_SESSION_ALREADY_OPEN', async () => {
    assertError(
      await api('POST', '/cash-sessions/open', {
        token: adminToken,
        body: { openingFloatCents: 0 },
      }),
      409,
      'CASH_SESSION_ALREADY_OPEN',
    );
    return 'Single-open-session invariant enforced';
  });

  await check('CASH-004', 'Cash register', 'Current cash session is readable by STAFF', '200 current OPEN session', async () => {
    const response = await api<{ id: string; status: string }>('GET', '/cash-sessions/current', {
      token: staffToken,
    });
    assertStatus(response.status, 200);
    assert(response.json.data?.id === cashSessionId, 'current session id must match opened session');
    assert(response.json.data?.status === 'OPEN', 'current session must be OPEN');
    return 'STAFF can read current cash session';
  });

  await check('PAY-001', 'Payments', 'ADMIN records full payment for confirmed sale', '201 payment, sale paid summary and no inventory movement', async () => {
    const sale = await api<{ id: string }>('POST', '/sales', {
      token: adminToken,
      body: {
        items: [
          {
            itemType: 'MANUAL',
            description: 'Venta manual pago total',
            quantity: 1,
            unitPriceCents: 5000,
          },
        ],
      },
    });
    assertStatus(sale.status, 201);
    totalPaymentSaleId = required(sale.json.data?.id, 'total payment sale id');
    entityIds.add(totalPaymentSaleId);
    assertStatus((await api('POST', `/sales/${totalPaymentSaleId}/confirm`, { token: adminToken })).status, 200);

    const beforeMovements = await prisma.inventoryMovement.count();
    const payment = await api<{ id: string; cashSessionId: string | null; amountCents: number; method: string; isVoided: boolean }>(
      'POST',
      `/sales/${totalPaymentSaleId}/payments`,
      {
        token: adminToken,
        body: {
          amountCents: 5000,
          method: PaymentMethod.CASH,
          reference: sensitivePaymentReference,
          notes: sensitivePaymentNote,
        },
      },
    );
    assertStatus(payment.status, 201);
    totalPaymentId = required(payment.json.data?.id, 'total payment id');
    entityIds.add(totalPaymentId);
    assert(payment.json.data?.amountCents === 5000, 'payment amount must persist');
    assert(payment.json.data?.method === PaymentMethod.CASH, 'payment method must persist');
    assert(payment.json.data?.cashSessionId === cashSessionId, 'payment must link current cash session');
    assert(payment.json.data?.isVoided === false, 'new payment must be active');

    const detail = await api<{ paidCents: number; balanceCents: number; paymentCount: number; hasVoidedPayments: boolean }>(
      'GET',
      `/sales/${totalPaymentSaleId}`,
      { token: adminToken },
    );
    assertStatus(detail.status, 200);
    assert(detail.json.data?.paidCents === 5000, 'sale paidCents must equal active payment');
    assert(detail.json.data?.balanceCents === 0, 'sale balance must be zero');
    assert(detail.json.data?.paymentCount === 1, 'sale payment count must include active payment');
    assert(detail.json.data?.hasVoidedPayments === false, 'sale must not have voided payments yet');
    assert((await prisma.inventoryMovement.count()) === beforeMovements, 'payment must not create inventory movement');
    return 'Confirmed sale accepted full payment and inventory remained untouched';
  });

  await check('PAY-002', 'Payments', 'Partial payment leaves pending balance', '201 partial payment and derived balance', async () => {
    const sale = await api<{ id: string }>('POST', '/sales', {
      token: adminToken,
      body: {
        items: [
          {
            itemType: 'MANUAL',
            description: 'Venta manual abono',
            quantity: 1,
            unitPriceCents: 10000,
          },
        ],
      },
    });
    assertStatus(sale.status, 201);
    partialPaymentSaleId = required(sale.json.data?.id, 'partial payment sale id');
    entityIds.add(partialPaymentSaleId);
    assertStatus((await api('POST', `/sales/${partialPaymentSaleId}/confirm`, { token: adminToken })).status, 200);

    const payment = await api<{ id: string }>('POST', `/sales/${partialPaymentSaleId}/payments`, {
      token: adminToken,
      body: {
        amountCents: 4000,
        method: PaymentMethod.BANK_TRANSFER,
        reference: 'TRX-4000',
      },
    });
    assertStatus(payment.status, 201);
    partialPaymentId = required(payment.json.data?.id, 'partial payment id');
    entityIds.add(partialPaymentId);

    const detail = await api<{ paidCents: number; balanceCents: number; paymentCount: number }>(
      'GET',
      `/sales/${partialPaymentSaleId}`,
      { token: adminToken },
    );
    assertStatus(detail.status, 200);
    assert(detail.json.data?.paidCents === 4000, 'partial paidCents must be 4000');
    assert(detail.json.data?.balanceCents === 6000, 'partial balance must be 6000');
    assert(detail.json.data?.paymentCount === 1, 'partial sale must have one active payment');
    return 'Partial payment kept remaining balance derived from active payments';
  });

  await check('PAY-003', 'Payments', 'Overpayment is blocked', '409 PAYMENT_OVERPAYMENT', async () => {
    assertError(
      await api('POST', `/sales/${partialPaymentSaleId}/payments`, {
        token: adminToken,
        body: {
          amountCents: 6001,
          method: PaymentMethod.CARD,
          reference: 'Voucher 1234',
        },
      }),
      409,
      'PAYMENT_OVERPAYMENT',
    );
    const detail = await api<{ paidCents: number; balanceCents: number }>('GET', `/sales/${partialPaymentSaleId}`, {
      token: adminToken,
    });
    assertStatus(detail.status, 200);
    assert(detail.json.data?.paidCents === 4000, 'blocked overpayment must not change paidCents');
    assert(detail.json.data?.balanceCents === 6000, 'blocked overpayment must not change balance');
    return 'Overpayment blocked without changing sale balance';
  });

  await check('PAY-004', 'Payments', 'Payments are blocked for DRAFT, CANCELLED and VOIDED sales', '409 PAYMENT_SALE_STATUS_NOT_ALLOWED', async () => {
    const draft = await api<{ id: string }>('POST', '/sales', {
      token: adminToken,
      body: {
        status: 'DRAFT',
        items: [{ itemType: 'MANUAL', description: 'Draft pago bloqueado', quantity: 1, unitPriceCents: 1000 }],
      },
    });
    assertStatus(draft.status, 201);
    const draftSaleId = required(draft.json.data?.id, 'draft payment sale id');
    entityIds.add(draftSaleId);
    assertError(
      await api('POST', `/sales/${draftSaleId}/payments`, {
        token: adminToken,
        body: { amountCents: 1000, method: PaymentMethod.CASH },
      }),
      409,
      'PAYMENT_SALE_STATUS_NOT_ALLOWED',
    );

    assertError(
      await api('POST', `/sales/${staffSaleId}/payments`, {
        token: staffToken,
        body: { amountCents: 1000, method: PaymentMethod.CASH },
      }),
      409,
      'PAYMENT_SALE_STATUS_NOT_ALLOWED',
    );

    assertError(
      await api('POST', `/sales/${directSaleId}/payments`, {
        token: adminToken,
        body: { amountCents: 1000, method: PaymentMethod.CASH },
      }),
      409,
      'PAYMENT_SALE_STATUS_NOT_ALLOWED',
    );
    return 'Draft, cancelled and voided sales rejected payments';
  });

  await check('PAY-005', 'Payments', 'Sale payment list returns received payments', '200 list with active payment', async () => {
    const response = await api<Array<{ id: string; isVoided: boolean; method: string }>>(
      'GET',
      `/sales/${partialPaymentSaleId}/payments`,
      { token: adminToken },
    );
    assertStatus(response.status, 200);
    assert(response.json.data?.some((payment) => payment.id === partialPaymentId && payment.isVoided === false) === true, 'list must include active partial payment');
    assert(response.json.data?.some((payment) => payment.method === PaymentMethod.BANK_TRANSFER) === true, 'list must include method');
    return 'Sale payments listed safely';
  });

  await check('PAY-006', 'Payments', 'STAFF cannot void payments', '403 AUTH_ROLE_DENIED', async () => {
    assertError(
      await api('POST', `/payments/${partialPaymentId}/void`, {
        token: staffToken,
        body: { reason: 'Intento staff.' },
      }),
      403,
      'AUTH_ROLE_DENIED',
    );
    return 'STAFF blocked from payment void';
  });

  await check('PAY-007', 'Payments', 'ADMIN voids payment and balance recalculates', '200 voided payment and sale balance restored', async () => {
    const response = await api<{ id: string; isVoided: boolean; voidedById: string | null }>(
      'POST',
      `/payments/${partialPaymentId}/void`,
      {
        token: adminToken,
        body: { reason: 'Anulacion QA de abono.' },
      },
    );
    assertStatus(response.status, 200);
    assert(response.json.data?.isVoided === true, 'payment must be voided');
    assert(response.json.data?.voidedById === adminUserId, 'voidedById must derive from ADMIN');

    const detail = await api<{ paidCents: number; balanceCents: number; paymentCount: number; hasVoidedPayments: boolean }>(
      'GET',
      `/sales/${partialPaymentSaleId}`,
      { token: adminToken },
    );
    assertStatus(detail.status, 200);
    assert(detail.json.data?.paidCents === 0, 'voided payment must not sum in paidCents');
    assert(detail.json.data?.balanceCents === 10000, 'balance must return to full sale total');
    assert(detail.json.data?.paymentCount === 0, 'active payment count must exclude voided payment');
    assert(detail.json.data?.hasVoidedPayments === true, 'sale must flag voided payments');
    return 'Admin voided payment and active payment summary recalculated';
  });

  await check('PAY-008', 'Payments', 'STAFF records payment on own confirmed sale', '201 own sale payment and ADMIN-only void remains separate', async () => {
    const sale = await api<{ id: string }>('POST', '/sales', {
      token: staffToken,
      body: {
        items: [{ itemType: 'MANUAL', description: 'Pago staff permitido', quantity: 1, unitPriceCents: 3000 }],
      },
    });
    assertStatus(sale.status, 201);
    const ownSaleId = required(sale.json.data?.id, 'staff payment sale id');
    entityIds.add(ownSaleId);
    assertStatus((await api('POST', `/sales/${ownSaleId}/confirm`, { token: staffToken })).status, 200);
    const payment = await api<{ id: string; receivedById: string }>('POST', `/sales/${ownSaleId}/payments`, {
      token: staffToken,
      body: { amountCents: 3000, method: PaymentMethod.OTHER },
    });
    assertStatus(payment.status, 201);
    staffPaymentId = required(payment.json.data?.id, 'staff payment id');
    entityIds.add(staffPaymentId);
    assert(payment.json.data?.receivedById === staffUserId, 'receivedById must derive from STAFF actor');
    return 'STAFF recorded payment for own confirmed sale';
  });

  await check('PAY-009', 'Payments', 'Payment audit is safe', 'payment.created/payment.voided metadata has flags, no reference or notes', async () => {
    const systemEvents = await prisma.systemEvent.findMany({
      where: {
        action: { in: ['payment.created', 'payment.voided'] },
        actorUserId: { in: [adminUserId, staffUserId] },
      },
      select: { action: true, metadata: true },
    });
    assert(systemEvents.some((event) => event.action === 'payment.created'), 'SystemEvent must include payment.created');
    assert(systemEvents.some((event) => event.action === 'payment.voided'), 'SystemEvent must include payment.voided');
    const activities = await prisma.activityLog.findMany({
      where: {
        entityType: ActivityLogEntityType.SALE,
        action: { in: ['payment.created', 'payment.voided'] },
        actorUserId: { in: [adminUserId, staffUserId] },
      },
      select: { action: true, metadata: true },
    });
    assert(activities.some((activity) => activity.action === 'payment.created'), 'ActivityLog must include payment.created');
    assert(activities.some((activity) => activity.action === 'payment.voided'), 'ActivityLog must include payment.voided');
    const serialized = JSON.stringify({ systemEvents, activities });
    for (const requiredKey of ['hasReference', 'hasNotes', 'previousPaidCents', 'newPaidCents', 'balanceCents']) {
      assert(serialized.includes(requiredKey), `payment audit must include ${requiredKey}`);
    }
    for (const forbidden of [
      sensitivePaymentReference,
      sensitivePaymentNote,
      'Anulacion QA de abono.',
      'passwordHash',
      'storageKey',
      'JWT',
    ]) {
      assert(!serialized.includes(forbidden), `payment audit must not contain ${forbidden}`);
    }
    return 'Payment audit used safe IDs, amounts and flags only';
  });

  await check('CASH-005', 'Cash register', 'Cash report separates cash and non-cash payment methods', 'CASH affects expected cash; CARD/OTHER are reported only', async () => {
    const cardSale = await api<{ id: string }>('POST', '/sales', {
      token: adminToken,
      body: {
        items: [
          {
            itemType: 'MANUAL',
            description: 'Venta tarjeta caja',
            quantity: 1,
            unitPriceCents: 2000,
          },
        ],
      },
    });
    assertStatus(cardSale.status, 201);
    const cardSaleId = required(cardSale.json.data?.id, 'card sale id');
    entityIds.add(cardSaleId);
    assertStatus((await api('POST', `/sales/${cardSaleId}/confirm`, { token: adminToken })).status, 200);

    const cardPayment = await api<{ id: string; cashSessionId: string | null }>(
      'POST',
      `/sales/${cardSaleId}/payments`,
      {
        token: adminToken,
        body: {
          amountCents: 2000,
          method: PaymentMethod.CARD,
          reference: 'Voucher 1234',
        },
      },
    );
    assertStatus(cardPayment.status, 201);
    cardPaymentId = required(cardPayment.json.data?.id, 'card payment id');
    entityIds.add(cardPaymentId);
    assert(cardPayment.json.data?.cashSessionId === cashSessionId, 'CARD payment must link cash session');

    const report = await api<{
      currentExpectedCashCents: number;
      cashPaymentsCents: number;
      paymentMethodTotals: Array<{
        method: string;
        activeAmountCents: number;
        activeCount: number;
        voidedAmountCents: number;
      }>;
    }>('GET', `/cash-sessions/${cashSessionId}/report`, { token: adminToken });
    assertStatus(report.status, 200);
    const cash = required(report.json.data?.paymentMethodTotals.find((total) => total.method === PaymentMethod.CASH), 'cash method total');
    const card = required(report.json.data?.paymentMethodTotals.find((total) => total.method === PaymentMethod.CARD), 'card method total');
    const transfer = required(report.json.data?.paymentMethodTotals.find((total) => total.method === PaymentMethod.BANK_TRANSFER), 'bank transfer method total');
    const other = required(report.json.data?.paymentMethodTotals.find((total) => total.method === PaymentMethod.OTHER), 'other method total');
    assert(cash.activeAmountCents === 5000, 'cash active total must include CASH payment');
    assert(card.activeAmountCents === 2000, 'card active total must be reported');
    assert(transfer.voidedAmountCents === 4000, 'voided bank transfer must be reported as voided');
    assert(other.activeAmountCents === 3000, 'OTHER active total must be reported');
    assert(report.json.data?.cashPaymentsCents === 5000, 'only CASH must count as cash payments');
    assert(report.json.data?.currentExpectedCashCents === 15000, 'expected cash must equal opening float plus CASH payments only');
    return 'Report separated payment methods and cash expected correctly';
  });

  await check('CASH-006', 'Cash register', 'Administrative in movement increases expected cash', '201 ADMIN_IN and report expected increases', async () => {
    const movement = await api<{ id: string; type: string; amountCents: number; isVoided: boolean }>(
      'POST',
      `/cash-sessions/${cashSessionId}/movements`,
      {
        token: adminToken,
        body: {
          type: CashMovementType.ADMIN_IN,
          amountCents: 3000,
          reason: `${runId}-private-admin-in-reason`,
          notes: `${runId}-private-admin-in-note`,
        },
      },
    );
    assertStatus(movement.status, 201);
    adminInMovementId = required(movement.json.data?.id, 'admin in movement id');
    entityIds.add(adminInMovementId);
    assert(movement.json.data?.type === CashMovementType.ADMIN_IN, 'movement type must persist');
    assert(movement.json.data?.amountCents === 3000, 'movement amount must persist');
    assert(movement.json.data?.isVoided === false, 'movement must be active');

    const report = await api<{ currentExpectedCashCents: number; movementInCents: number }>(
      'GET',
      `/cash-sessions/${cashSessionId}/report`,
      { token: adminToken },
    );
    assertStatus(report.status, 200);
    assert(report.json.data?.movementInCents === 3000, 'active in movement must be included');
    assert(report.json.data?.currentExpectedCashCents === 18000, 'expected cash must increase by ADMIN_IN');
    return 'ADMIN_IN affected expected cash';
  });

  await check('CASH-007', 'Cash register', 'Administrative out movement decreases expected cash', '201 PETTY_CASH_EXPENSE and report expected decreases', async () => {
    const movement = await api<{ id: string; type: string }>(
      'POST',
      `/cash-sessions/${cashSessionId}/movements`,
      {
        token: adminToken,
        body: {
          type: CashMovementType.PETTY_CASH_EXPENSE,
          amountCents: 1000,
          reason: 'Gasto menor QA.',
        },
      },
    );
    assertStatus(movement.status, 201);
    pettyCashExpenseMovementId = required(movement.json.data?.id, 'petty cash expense movement id');
    entityIds.add(pettyCashExpenseMovementId);
    assert(movement.json.data?.type === CashMovementType.PETTY_CASH_EXPENSE, 'movement type must persist');

    const report = await api<{ currentExpectedCashCents: number; movementOutCents: number }>(
      'GET',
      `/cash-sessions/${cashSessionId}/report`,
      { token: adminToken },
    );
    assertStatus(report.status, 200);
    assert(report.json.data?.movementOutCents === 1000, 'active out movement must be included');
    assert(report.json.data?.currentExpectedCashCents === 17000, 'expected cash must decrease by out movement');
    return 'PETTY_CASH_EXPENSE affected expected cash';
  });

  await check('CASH-008', 'Cash register', 'Voided cash movement is reported but excluded from expected cash', '200 voided movement and expected unchanged', async () => {
    const movement = await api<{ id: string }>('POST', `/cash-sessions/${cashSessionId}/movements`, {
      token: adminToken,
      body: {
        type: CashMovementType.ADMIN_CORRECTION_IN,
        amountCents: 999,
        reason: 'Correccion a anular.',
      },
    });
    assertStatus(movement.status, 201);
    const movementId = required(movement.json.data?.id, 'voided movement id');
    entityIds.add(movementId);

    const voided = await api<{ id: string; isVoided: boolean; voidedById: string | null }>(
      'POST',
      `/cash-movements/${movementId}/void`,
      {
        token: adminToken,
        body: { reason: 'Movimiento duplicado QA.' },
      },
    );
    assertStatus(voided.status, 200);
    assert(voided.json.data?.isVoided === true, 'movement must be voided');
    assert(voided.json.data?.voidedById === adminUserId, 'voidedById must derive from ADMIN');

    const report = await api<{ currentExpectedCashCents: number; movementTotals: { voidedInCents: number } }>(
      'GET',
      `/cash-sessions/${cashSessionId}/report`,
      { token: adminToken },
    );
    assertStatus(report.status, 200);
    assert(report.json.data?.movementTotals.voidedInCents === 999, 'voided in movement must be reported');
    assert(report.json.data?.currentExpectedCashCents === 17000, 'voided movement must not affect expected cash');
    return 'Voided movement stayed visible and excluded from expected cash';
  });

  await check('CASH-009', 'Cash register', 'Closing difference requires note', '400 CASH_SESSION_CLOSING_NOTE_REQUIRED', async () => {
    assertError(
      await api('POST', `/cash-sessions/${cashSessionId}/close`, {
        token: adminToken,
        body: { countedCashCents: 17001 },
      }),
      400,
      'CASH_SESSION_CLOSING_NOTE_REQUIRED',
    );
    return 'Closing with non-zero difference required closing note';
  });

  await check('CASH-010', 'Cash register', 'ADMIN closes cash session with zero difference', '200 CLOSED with expected/count/difference', async () => {
    const response = await api<{ status: string; expectedCashCents: number | null; countedCashCents: number | null; differenceCents: number | null; currentExpectedCashCents: number; closedById: string | null }>(
      'POST',
      `/cash-sessions/${cashSessionId}/close`,
      {
        token: adminToken,
        body: { countedCashCents: 17000 },
      },
    );
    assertStatus(response.status, 200);
    assert(response.json.data?.status === 'CLOSED', 'cash session must be CLOSED');
    assert(response.json.data?.closedById === adminUserId, 'closedById must derive from ADMIN');
    assert(response.json.data?.expectedCashCents === 17000, 'expectedCashCents must be persisted');
    assert(response.json.data?.countedCashCents === 17000, 'countedCashCents must be persisted');
    assert(response.json.data?.differenceCents === 0, 'difference must be zero');
    assert(response.json.data?.currentExpectedCashCents === 17000, 'report expected must match persisted expected');
    return 'Cash session closed terminally with zero difference';
  });

  await check('CASH-011', 'Cash register', 'Closed cash session blocks new movements', '409 CASH_SESSION_CLOSED', async () => {
    assertError(
      await api('POST', `/cash-sessions/${cashSessionId}/movements`, {
        token: adminToken,
        body: {
          type: CashMovementType.ADMIN_IN,
          amountCents: 100,
          reason: 'Intento posterior al cierre.',
        },
      }),
      409,
      'CASH_SESSION_CLOSED',
    );
    return 'Closed session rejected new movement';
  });

  await check('CASH-012', 'Cash register', 'Closed cash session blocks movement void', '409 CASH_SESSION_CLOSED', async () => {
    assertError(
      await api('POST', `/cash-movements/${pettyCashExpenseMovementId}/void`, {
        token: adminToken,
        body: { reason: 'Intento posterior al cierre.' },
      }),
      409,
      'CASH_SESSION_CLOSED',
    );
    return 'Closed session rejected movement void';
  });

  await check('CASH-013', 'Cash register', 'Closed cash session blocks linked payment void', '409 PAYMENT_CASH_SESSION_CLOSED', async () => {
    assertError(
      await api('POST', `/payments/${totalPaymentId}/void`, {
        token: adminToken,
        body: { reason: 'Intento posterior al cierre.' },
      }),
      409,
      'PAYMENT_CASH_SESSION_CLOSED',
    );
    return 'Closed session preserved linked payment history';
  });

  await check('CASH-014', 'Cash register', 'STAFF is blocked from cash mutations', '403 AUTH_ROLE_DENIED for open/close/movement/void', async () => {
    assertError(
      await api('POST', '/cash-sessions/open', {
        token: staffToken,
        body: { openingFloatCents: 0 },
      }),
      403,
      'AUTH_ROLE_DENIED',
    );
    assertError(
      await api('POST', `/cash-sessions/${cashSessionId}/close`, {
        token: staffToken,
        body: { countedCashCents: 17000 },
      }),
      403,
      'AUTH_ROLE_DENIED',
    );
    assertError(
      await api('POST', `/cash-sessions/${cashSessionId}/movements`, {
        token: staffToken,
        body: {
          type: CashMovementType.ADMIN_IN,
          amountCents: 100,
          reason: 'Intento staff.',
        },
      }),
      403,
      'AUTH_ROLE_DENIED',
    );
    assertError(
      await api('POST', `/cash-movements/${adminInMovementId}/void`, {
        token: staffToken,
        body: { reason: 'Intento staff.' },
      }),
      403,
      'AUTH_ROLE_DENIED',
    );
    return 'STAFF cash mutations blocked by role guard';
  });

  await check('CASH-015', 'Cash register', 'Cash audit is safe', 'cash events store IDs/amounts/flags but no notes or reasons', async () => {
    const systemEvents = await prisma.systemEvent.findMany({
      where: {
        action: {
          in: [
            'cash_session.opened',
            'cash_session.closed',
            'cash_movement.created',
            'cash_movement.voided',
            'payment.linked_to_cash_session',
          ],
        },
        actorUserId: { in: [adminUserId, staffUserId] },
      },
      select: { action: true, metadata: true },
    });
    for (const action of [
      'cash_session.opened',
      'cash_session.closed',
      'cash_movement.created',
      'cash_movement.voided',
      'payment.linked_to_cash_session',
    ]) {
      assert(systemEvents.some((event) => event.action === action), `SystemEvent must include ${action}`);
    }
    const activities = await prisma.activityLog.findMany({
      where: {
        entityType: ActivityLogEntityType.CASH_SESSION,
        entityId: cashSessionId,
      },
      select: { action: true, metadata: true, title: true },
    });
    assert(activities.some((activity) => activity.action === 'cash_session.opened'), 'ActivityLog must include cash_session.opened');
    assert(activities.some((activity) => activity.action === 'cash_session.closed'), 'ActivityLog must include cash_session.closed');
    assert(activities.some((activity) => activity.action === 'cash_movement.created'), 'ActivityLog must include cash_movement.created');
    const serialized = JSON.stringify({ systemEvents, activities });
    for (const requiredKey of ['cashSessionId', 'openingFloatCents', 'expectedCashCents', 'countedCashCents', 'differenceCents', 'movementType', 'hasOpeningNote', 'hasClosingNote', 'hasReason', 'hasNotes']) {
      assert(serialized.includes(requiredKey), `cash audit must include ${requiredKey}`);
    }
    for (const forbidden of [
      `${runId}-private-opening-note`,
      `${runId}-private-admin-in-reason`,
      `${runId}-private-admin-in-note`,
      'Movimiento duplicado QA.',
      'Intento posterior al cierre.',
      'passwordHash',
      'storageKey',
      'JWT',
    ]) {
      assert(!serialized.includes(forbidden), `cash audit must not contain ${forbidden}`);
    }
    return 'Cash audit metadata stayed safe';
  });
}

// D9: fixed ADMIN-only discount on quotes and sales, capped at the subtotal.
async function runDiscountTests(): Promise<void> {
  const manualItem = (unitPriceCents: number) => [
    { itemType: 'MANUAL', description: `${runId} Item descuento`, quantity: 1, unitPriceCents },
  ];
  type MoneyResponse = { id: string; status: string; subtotalCents: number; discountCents: number; totalCents: number };
  type SaleMoneyResponse = MoneyResponse & { paidCents: number; balanceCents: number };
  let discountedQuoteId = '';

  await check('DSC-001', 'Discounts', 'ADMIN applies and changes a quote discount', 'total = subtotal - discount and audit keeps previous/new amounts', async () => {
    const created = await api<MoneyResponse>('POST', '/quotes', {
      token: adminToken,
      body: { discountCents: 2500, items: manualItem(10000) },
    });
    assertStatus(created.status, 201);
    discountedQuoteId = required(created.json.data?.id, 'discounted quote id');
    entityIds.add(discountedQuoteId);
    assert(created.json.data?.discountCents === 2500 && created.json.data?.totalCents === 7500, 'created quote total must subtract the discount');

    const updated = await api<MoneyResponse>('PATCH', `/quotes/${discountedQuoteId}`, {
      token: adminToken,
      body: { discountCents: 3000 },
    });
    assertStatus(updated.status, 200);
    assert(updated.json.data?.subtotalCents === 10000 && updated.json.data?.totalCents === 7000, 'updated quote total must use the new discount');

    const stored = await prisma.quote.findUniqueOrThrow({ where: { id: discountedQuoteId } });
    assert(stored.totalCents === stored.subtotalCents - stored.discountCents, 'stored quote must stay consistent');
    const audit = await prisma.systemEvent.findFirst({
      where: { action: 'quote.updated', entityId: discountedQuoteId },
      orderBy: { createdAt: 'desc' },
      select: { metadata: true },
    });
    const metadata = audit?.metadata as { previousDiscountCents?: number; newDiscountCents?: number } | null;
    assert(metadata?.previousDiscountCents === 2500 && metadata?.newDiscountCents === 3000, 'quote audit must record previous and new discount');
    return 'Quote discount applied, changed and audited';
  });

  await check('DSC-002', 'Discounts', 'Discount above subtotal or negative is rejected', '400 *_DISCOUNT_EXCEEDS_SUBTOTAL / VALIDATION_ERROR without changes', async () => {
    assertError(
      await api('POST', '/quotes', { token: adminToken, body: { discountCents: 10001, items: manualItem(10000) } }),
      400,
      'QUOTE_DISCOUNT_EXCEEDS_SUBTOTAL',
    );
    assertError(
      await api('POST', '/quotes', { token: adminToken, body: { discountCents: -1, items: manualItem(10000) } }),
      400,
      'VALIDATION_ERROR',
    );
    assertError(
      await api('PATCH', `/quotes/${discountedQuoteId}`, { token: adminToken, body: { items: manualItem(2000) } }),
      400,
      'QUOTE_DISCOUNT_EXCEEDS_SUBTOTAL',
    );
    assertError(
      await api('POST', '/sales', { token: adminToken, body: { discountCents: 10001, items: manualItem(10000) } }),
      400,
      'SALE_DISCOUNT_EXCEEDS_SUBTOTAL',
    );
    assertError(
      await api('POST', '/sales', { token: adminToken, body: { discountCents: -1, items: manualItem(10000) } }),
      400,
      'VALIDATION_ERROR',
    );
    const stored = await prisma.quote.findUniqueOrThrow({ where: { id: discountedQuoteId } });
    assert(stored.subtotalCents === 10000 && stored.totalCents === 7000, 'rejected update must not change the quote');
    return 'Cap and non-negative rules enforced';
  });

  await check('DSC-003', 'Discounts', 'STAFF cannot apply or change a discount', '403 for quotes, direct sales and the sale discount endpoint', async () => {
    assertError(
      await api('POST', '/quotes', { token: staffToken, body: { discountCents: 100, items: manualItem(10000) } }),
      403,
      'QUOTE_DISCOUNT_ADMIN_ONLY',
    );
    assertError(
      await api('POST', '/sales', { token: staffToken, body: { discountCents: 100, items: manualItem(10000) } }),
      403,
      'SALE_DISCOUNT_ADMIN_ONLY',
    );
    const staffQuote = await api<MoneyResponse>('POST', '/quotes', {
      token: staffToken,
      body: { discountCents: 0, items: manualItem(10000) },
    });
    assertStatus(staffQuote.status, 201);
    entityIds.add(required(staffQuote.json.data?.id, 'staff quote id'));
    const sale = await api<SaleMoneyResponse>('POST', '/sales', { token: adminToken, body: { items: manualItem(10000) } });
    assertStatus(sale.status, 201);
    const saleId = required(sale.json.data?.id, 'staff discount sale id');
    entityIds.add(saleId);
    assertError(
      await api('PATCH', `/sales/${saleId}/discount`, { token: staffToken, body: { discountCents: 100 } }),
      403,
      'AUTH_ROLE_DENIED',
    );
    return 'STAFF blocked; resending zero is allowed';
  });

  await check('DSC-004', 'Discounts', 'Sale from quote inherits the discount and confirm keeps it', 'sale discount/total equal the quote and stay after confirm', async () => {
    assertStatus((await api('POST', `/quotes/${discountedQuoteId}/send`, { token: adminToken })).status, 200);
    assertStatus((await api('POST', `/quotes/${discountedQuoteId}/accept`, { token: adminToken })).status, 200);
    const sale = await api<SaleMoneyResponse>('POST', `/sales/from-quote/${discountedQuoteId}`, { token: adminToken });
    assertStatus(sale.status, 201);
    const saleId = required(sale.json.data?.id, 'quote discount sale id');
    entityIds.add(saleId);
    assert(sale.json.data?.discountCents === 3000 && sale.json.data?.totalCents === 7000, 'sale must inherit quote discount');
    const confirmed = await api<SaleMoneyResponse>('POST', `/sales/${saleId}/confirm`, { token: adminToken });
    assertStatus(confirmed.status, 200);
    assert(confirmed.json.data?.discountCents === 3000 && confirmed.json.data?.totalCents === 7000, 'confirm must not recalculate the discount');
    assertError(
      await api('PATCH', `/sales/${saleId}/discount`, { token: adminToken, body: { discountCents: 0 } }),
      409,
      'SALE_NOT_EDITABLE',
    );
    return 'Quote discount carried into the sale and locked after confirmation';
  });

  await check('DSC-005', 'Discounts', 'Discounted sale drives balance, overpayment and paid floor', 'balance uses the discounted total; discount cannot drop total below payments', async () => {
    const current = await api<{ id: string } | null>('GET', '/cash-sessions/current', { token: adminToken });
    let openedSessionId: string | null = null;
    if (!current.json.data?.id) {
      const opened = await api<{ id: string }>('POST', '/cash-sessions/open', {
        token: adminToken,
        body: { openingFloatCents: 0 },
      });
      assertStatus(opened.status, 201);
      openedSessionId = required(opened.json.data?.id, 'discount cash session id');
      entityIds.add(openedSessionId);
    }

    try {
      const sale = await api<SaleMoneyResponse>('POST', '/sales', {
        token: adminToken,
        body: { status: 'PENDING', items: manualItem(10000) },
      });
      assertStatus(sale.status, 201);
      const saleId = required(sale.json.data?.id, 'pending discount sale id');
      entityIds.add(saleId);

      const discounted = await api<SaleMoneyResponse>('PATCH', `/sales/${saleId}/discount`, {
        token: adminToken,
        body: { discountCents: 1000 },
      });
      assertStatus(discounted.status, 200);
      assert(discounted.json.data?.totalCents === 9000, 'PENDING sale total must subtract the discount');

      const audit = await prisma.systemEvent.findFirst({
        where: { action: 'sale.discount_updated', entityId: saleId },
        select: { metadata: true },
      });
      const metadata = audit?.metadata as { previousDiscountCents?: number; newDiscountCents?: number } | null;
      assert(metadata?.previousDiscountCents === 0 && metadata?.newDiscountCents === 1000, 'sale audit must record previous and new discount');

      const payment = await api('POST', `/sales/${saleId}/payments`, {
        token: adminToken,
        body: { amountCents: 6000, method: PaymentMethod.CARD, reference: 'Voucher descuento' },
      });
      assertStatus(payment.status, 201);
      const afterPayment = await api<SaleMoneyResponse>('GET', `/sales/${saleId}`, { token: adminToken });
      assert(afterPayment.json.data?.balanceCents === 3000, 'balance must use the discounted total');

      assertError(
        await api('PATCH', `/sales/${saleId}/discount`, { token: adminToken, body: { discountCents: 5000 } }),
        409,
        'SALE_DISCOUNT_BELOW_PAID',
      );
      assertError(
        await api('POST', `/sales/${saleId}/payments`, {
          token: adminToken,
          body: { amountCents: 3001, method: PaymentMethod.CARD, reference: 'Voucher sobrepago' },
        }),
        409,
        'PAYMENT_OVERPAYMENT',
      );
      const finalPayment = await api('POST', `/sales/${saleId}/payments`, {
        token: adminToken,
        body: { amountCents: 3000, method: PaymentMethod.CARD, reference: 'Voucher saldo' },
      });
      assertStatus(finalPayment.status, 201);
      const settled = await api<SaleMoneyResponse>('GET', `/sales/${saleId}`, { token: adminToken });
      assert(settled.json.data?.balanceCents === 0 && settled.json.data?.paidCents === 9000, 'sale must settle at the discounted total');
    } finally {
      if (openedSessionId) {
        assertStatus(
          (
            await api('POST', `/cash-sessions/${openedSessionId}/close`, {
              token: adminToken,
              body: { countedCashCents: 0 },
            })
          ).status,
          200,
        );
      }
    }

    return 'Payments, balance and overpayment follow the discounted total';
  });
}

async function runNotificationTests(): Promise<void> {
  const notificationService = new NotificationsService(
    prisma as never,
    new SystemEventsService(prisma as never),
  );

  await check('NOTIF-001', 'Notifications', 'ADMIN can list role and global notifications', 'ADMIN sees own role and global system notifications', async () => {
    const roleNotification = await notificationService.createNotification({
      category: NotificationCategory.SYSTEM,
      severity: NotificationSeverity.INFO,
      title: `${runId} admin role notification`,
      summary: 'Safe admin role summary.',
      recipientRole: UserRole.ADMIN,
      sourceAction: 'qa.notification.admin_role',
      dedupeKey: `${runId}:notification:admin-role`,
      metadata: { runId, safeCount: 1 },
      actorUserId: adminUserId,
    });
    const globalNotification = await notificationService.createNotification({
      category: NotificationCategory.SECURITY,
      severity: NotificationSeverity.WARNING,
      title: `${runId} global admin notification`,
      summary: 'Safe global summary.',
      sourceAction: 'qa.notification.global_admin',
      dedupeKey: `${runId}:notification:global-admin`,
      metadata: { runId, safeFlag: true },
      actorUserId: adminUserId,
    });
    entityIds.add(roleNotification.id);
    entityIds.add(globalNotification.id);

    const response = await api<Array<{ id: string; status: string }>>(
      'GET',
      '/notifications?status=UNREAD&category=SYSTEM&severity=INFO&limit=10',
      { token: adminToken },
    );
    assertStatus(response.status, 200);
    assert(
      response.json.data?.some((notification) => notification.id === roleNotification.id) === true,
      'ADMIN role notification must be listed',
    );

    const globalResponse = await api<Array<{ id: string }>>(
      'GET',
      '/notifications?category=SECURITY&limit=10',
      { token: adminToken },
    );
    assertStatus(globalResponse.status, 200);
    assert(
      globalResponse.json.data?.some((notification) => notification.id === globalNotification.id) === true,
      'Global ADMIN/system notification must be listed for ADMIN',
    );
    return 'ADMIN listed role and global notifications';
  });

  await check('NOTIF-002', 'Notifications', 'STAFF cannot see another user notification', 'STAFF list/detail exclude notification addressed to ADMIN user', async () => {
    const adminOnly = await notificationService.createNotification({
      category: NotificationCategory.SYSTEM,
      severity: NotificationSeverity.ACTION_REQUIRED,
      title: `${runId} direct admin notification`,
      recipientUserId: adminUserId,
      sourceAction: 'qa.notification.direct_admin',
      dedupeKey: `${runId}:notification:direct-admin`,
      metadata: { runId, safeReason: 'direct-admin-only' },
      actorUserId: adminUserId,
    });
    entityIds.add(adminOnly.id);

    const list = await api<Array<{ id: string }>>('GET', '/notifications?limit=100', {
      token: staffToken,
    });
    assertStatus(list.status, 200);
    assert(
      list.json.data?.some((notification) => notification.id === adminOnly.id) === false,
      'STAFF list must not include direct ADMIN notification',
    );
    assertError(
      await api('GET', `/notifications/${adminOnly.id}`, { token: staffToken }),
      404,
      'NOTIFICATION_NOT_FOUND',
    );
    return 'STAFF could not list or read another user notification';
  });

  await check('NOTIF-003', 'Notifications', 'Recipient can mark notification as read', 'PATCH /notifications/:id/read sets READ and readAt', async () => {
    const staffNotification = await notificationService.createNotification({
      category: NotificationCategory.REMINDERS,
      severity: NotificationSeverity.ACTION_REQUIRED,
      title: `${runId} staff read notification`,
      recipientUserId: staffUserId,
      relatedEntityType: 'Reminder',
      relatedEntityId: `${runId}-reminder`,
      sourceAction: 'qa.notification.staff_read',
      dedupeKey: `${runId}:notification:staff-read`,
      metadata: { reminderId: `${runId}-reminder` },
      actorUserId: adminUserId,
    });
    entityIds.add(staffNotification.id);

    const read = await api<{ id: string; status: NotificationStatus; readAt: string | null }>(
      'PATCH',
      `/notifications/${staffNotification.id}/read`,
      { token: staffToken },
    );
    assertStatus(read.status, 200);
    assert(read.json.data?.status === NotificationStatus.READ, 'notification must be READ');
    assert(Boolean(read.json.data?.readAt), 'readAt must be set');

    const event = await prisma.systemEvent.findFirst({
      where: {
        action: 'notification.read',
        entityId: staffNotification.id,
        actorUserId: staffUserId,
      },
      select: { metadata: true },
    });
    assert(Boolean(event), 'notification.read SystemEvent must exist');
    return 'Recipient marked notification as READ';
  });

  await check('NOTIF-004', 'Notifications', 'Recipient can dismiss notification', 'PATCH /notifications/:id/dismiss sets DISMISSED and read does not undismiss it', async () => {
    const staffRoleNotification = await notificationService.createNotification({
      category: NotificationCategory.AGENDA,
      severity: NotificationSeverity.WARNING,
      title: `${runId} staff dismiss notification`,
      recipientRole: UserRole.STAFF,
      relatedEntityType: 'Appointment',
      relatedEntityId: `${runId}-appointment`,
      sourceAction: 'qa.notification.staff_dismiss',
      dedupeKey: `${runId}:notification:staff-dismiss`,
      metadata: { appointmentId: `${runId}-appointment` },
      actorUserId: adminUserId,
    });
    entityIds.add(staffRoleNotification.id);

    const dismissed = await api<{ status: NotificationStatus; dismissedAt: string | null }>(
      'PATCH',
      `/notifications/${staffRoleNotification.id}/dismiss`,
      { token: staffToken },
    );
    assertStatus(dismissed.status, 200);
    assert(dismissed.json.data?.status === NotificationStatus.DISMISSED, 'notification must be DISMISSED');
    assert(Boolean(dismissed.json.data?.dismissedAt), 'dismissedAt must be set');

    const readAfterDismiss = await api<{ status: NotificationStatus }>(
      'PATCH',
      `/notifications/${staffRoleNotification.id}/read`,
      { token: staffToken },
    );
    assertStatus(readAfterDismiss.status, 200);
    assert(
      readAfterDismiss.json.data?.status === NotificationStatus.DISMISSED,
      'DISMISSED notification must not return to READ',
    );
    return 'Recipient dismissed notification and terminal state was preserved';
  });

  await check('NOTIF-005', 'Notifications', 'Notification metadata and audit stay safe', 'Service sanitizes metadata and audit excludes title/summary/full metadata', async () => {
    const sensitiveNotificationTitle = `${runId}-private-notification-title`;
    const sensitiveNotificationSummary = `${runId}-private-notification-summary`;
    const created = await notificationService.createNotification({
      category: NotificationCategory.SECURITY,
      severity: NotificationSeverity.CRITICAL,
      title: sensitiveNotificationTitle,
      summary: sensitiveNotificationSummary,
      recipientRole: UserRole.ADMIN,
      sourceAction: 'qa.notification.safe_metadata',
      dedupeKey: `${runId}:notification:safe-metadata`,
      metadata: {
        safeId: `${runId}-safe-id`,
        passwordHash: `${runId}-passwordHash-secret`,
        storageKey: `${runId}-storage-key-secret`,
        nested: {
          jwt: `${runId}-jwt-secret`,
          safeCount: 2,
        },
      },
      actorUserId: adminUserId,
    });
    entityIds.add(created.id);

    const detail = await api<Record<string, unknown>>('GET', `/notifications/${created.id}`, {
      token: adminToken,
    });
    assertStatus(detail.status, 200);
    const responsePayload = JSON.stringify(detail.json.data);
    assert(responsePayload.includes(`${runId}-safe-id`), 'safe metadata id must remain');
    for (const forbidden of [
      `${runId}-passwordHash-secret`,
      `${runId}-storage-key-secret`,
      `${runId}-jwt-secret`,
    ]) {
      assert(!responsePayload.includes(forbidden), `notification response must not contain ${forbidden}`);
    }

    const events = await prisma.systemEvent.findMany({
      where: {
        action: 'notification.created',
        entityId: created.id,
      },
      select: { message: true, metadata: true },
    });
    const serializedEvents = JSON.stringify(events);
    assert(events.length > 0, 'notification.created SystemEvent must exist');
    for (const forbidden of [
      sensitiveNotificationTitle,
      sensitiveNotificationSummary,
      `${runId}-safe-id`,
      `${runId}-passwordHash-secret`,
      `${runId}-storage-key-secret`,
      `${runId}-jwt-secret`,
      'passwordHash',
      'storageKey',
    ]) {
      assert(!serializedEvents.includes(forbidden), `notification audit must not contain ${forbidden}`);
    }
    return 'Notification response and audit excluded sensitive metadata';
  });

  await check('NOTIF-006', 'Notifications', 'dedupeKey avoids duplicate notifications', 'createOrUpdateByDedupeKey keeps a single row for the same key', async () => {
    const dedupeKey = `${runId}:notification:dedupe`;
    const first = await notificationService.createOrUpdateByDedupeKey({
      category: NotificationCategory.INVENTORY,
      severity: NotificationSeverity.WARNING,
      title: `${runId} low stock first`,
      recipientRole: UserRole.ADMIN,
      relatedEntityType: 'Product',
      relatedEntityId: `${runId}-product`,
      sourceAction: 'inventory.low_stock',
      dedupeKey,
      metadata: { productId: `${runId}-product`, currentStock: 1 },
      actorUserId: adminUserId,
    });
    const second = await notificationService.createOrUpdateByDedupeKey({
      category: NotificationCategory.INVENTORY,
      severity: NotificationSeverity.CRITICAL,
      title: `${runId} low stock updated`,
      recipientRole: UserRole.ADMIN,
      relatedEntityType: 'Product',
      relatedEntityId: `${runId}-product`,
      sourceAction: 'inventory.low_stock',
      dedupeKey,
      metadata: { productId: `${runId}-product`, currentStock: -1 },
      actorUserId: adminUserId,
    });
    entityIds.add(first.id);
    entityIds.add(second.id);

    const count = await prisma.notification.count({ where: { dedupeKey } });
    const persisted = await prisma.notification.findUnique({
      where: { dedupeKey },
      select: { id: true, title: true, severity: true },
    });
    assert(count === 1, 'dedupeKey must keep one notification row');
    assert(first.id === second.id, 'dedupe update must preserve notification id');
    assert(persisted?.title === `${runId} low stock updated`, 'dedupe update must refresh safe fields');
    assert(persisted?.severity === NotificationSeverity.CRITICAL, 'dedupe update must refresh severity');
    return 'createOrUpdateByDedupeKey kept one updated notification';
  });
}

async function runNotificationRuleTests(): Promise<void> {
  const systemEventsService = new SystemEventsService(prisma as never);
  const notificationService = new NotificationsService(
    prisma as never,
    systemEventsService,
  );
  const notificationRulesService = new NotificationRulesService(
    prisma as never,
    notificationService,
    systemEventsService,
  );
  const now = new Date('2026-07-03T12:00:00.000Z');
  const sensitiveReminderNotes = `${runId}-private-reminder-notes`;
  const sensitiveSaleNotes = `${runId}-private-sale-notes`;

  const tutor = await prisma.tutor.create({
    data: {
      firstName: 'QA Notification Rules',
      lastName: runId,
      phone: '+56900000000',
      email: `${runId}-notification-rules@vetlite.local`,
      notes: `${runId}-private-tutor-notes`,
    },
  });
  const pet = await prisma.pet.create({
    data: {
      name: `${runId} Pet Notification Rules`,
      species: 'Canine',
      tutorId: tutor.id,
      notes: `${runId}-private-pet-notes`,
    },
  });
  const lowStockProduct = await prisma.product.create({
    data: {
      name: `${runId} Low Stock Product`,
      salePriceCents: 1200,
      controlsStock: true,
      currentStock: '2',
      minimumStock: '5',
      unitOfMeasure: ProductUnitOfMeasure.UNIT,
    },
  });
  const outOfStockProduct = await prisma.product.create({
    data: {
      name: `${runId} Out Of Stock Product`,
      salePriceCents: 1500,
      controlsStock: true,
      currentStock: '0',
      minimumStock: '5',
      unitOfMeasure: ProductUnitOfMeasure.UNIT,
    },
  });
  const noStockControlProduct = await prisma.product.create({
    data: {
      name: `${runId} No Stock Control Product`,
      salePriceCents: 1800,
      controlsStock: false,
      currentStock: '0',
      minimumStock: '5',
      unitOfMeasure: ProductUnitOfMeasure.UNIT,
      unitCostCents: 900,
    },
  });
  const overdueReminder = await prisma.reminder.create({
    data: {
      title: `${runId} Reminder Rule Title`,
      notes: sensitiveReminderNotes,
      dueAt: new Date(now.getTime() - 60 * 60 * 1000),
      status: ReminderStatus.PENDING,
      petId: pet.id,
    },
  });
  const upcomingAppointment = await prisma.appointment.create({
    data: {
      startAt: new Date(now.getTime() + 2 * 60 * 60 * 1000),
      endAt: new Date(now.getTime() + 3 * 60 * 60 * 1000),
      reason: `${runId}-private-appointment-reason`,
      status: AppointmentStatus.SCHEDULED,
      petId: pet.id,
      createdById: adminUserId,
    },
  });
  const oldPendingSale = await prisma.sale.create({
    data: {
      number: `${runId}-SALE-RULE`,
      status: SaleStatus.PENDING,
      sourceType: SaleSourceType.DIRECT,
      createdById: adminUserId,
      createdAt: new Date(now.getTime() - 9 * 24 * 60 * 60 * 1000),
      issuedAt: new Date(now.getTime() - 9 * 24 * 60 * 60 * 1000),
      subtotalCents: 2500,
      totalCents: 2500,
      notes: sensitiveSaleNotes,
    },
  });

  for (const entityId of [
    tutor.id,
    pet.id,
    lowStockProduct.id,
    outOfStockProduct.id,
    noStockControlProduct.id,
    overdueReminder.id,
    upcomingAppointment.id,
    oldPendingSale.id,
  ]) {
    entityIds.add(entityId);
  }

  const lowStockDedupeKey = `inventory.low_stock:${lowStockProduct.id}`;
  const outOfStockDedupeKey = `inventory.out_of_stock:${outOfStockProduct.id}`;
  const noStockControlDedupeKey = `inventory.out_of_stock:${noStockControlProduct.id}`;
  const reminderDedupeKey = `reminder.overdue:${overdueReminder.id}`;
  const appointmentDedupeKey = `booking.upcoming_unconfirmed:${upcomingAppointment.id}`;
  const saleDedupeKey = `sale.pending_old:${oldPendingSale.id}`;
  const ruleDedupeKeys = [
    lowStockDedupeKey,
    outOfStockDedupeKey,
    reminderDedupeKey,
    appointmentDedupeKey,
    saleDedupeKey,
  ];

  await check('NOTIF-RULE-001', 'Notification rules', 'Inventory rules create low and out-of-stock notifications', 'Active stock-controlled products create ADMIN notifications and products without stock control are ignored', async () => {
    const result = await notificationRulesService.syncInventoryNotifications(now);
    assert(result.lowStock >= 1, 'low stock rule must match at least one product');
    assert(result.outOfStock >= 1, 'out-of-stock rule must match at least one product');

    const [lowStock, outOfStock, noStockControl] = await Promise.all([
      prisma.notification.findUnique({ where: { dedupeKey: lowStockDedupeKey } }),
      prisma.notification.findUnique({ where: { dedupeKey: outOfStockDedupeKey } }),
      prisma.notification.findUnique({ where: { dedupeKey: noStockControlDedupeKey } }),
    ]);

    assert(lowStock?.category === NotificationCategory.INVENTORY, 'low stock category must be INVENTORY');
    assert(lowStock?.severity === NotificationSeverity.WARNING, 'low stock severity must be WARNING');
    assert(lowStock?.recipientRole === UserRole.ADMIN, 'low stock notification must target ADMIN');
    assert(outOfStock?.severity === NotificationSeverity.CRITICAL, 'out-of-stock severity must be CRITICAL');
    assert(noStockControl === null, 'product without stock control must not create notification');
    return 'Inventory rules created expected notifications and skipped non-stock product';
  });

  await check('NOTIF-RULE-002', 'Notification rules', 'Overdue reminder rule is idempotent', 'PENDING reminder with dueAt in the past creates one notification after repeated sync', async () => {
    await notificationRulesService.syncReminderNotifications(now);
    await notificationRulesService.syncReminderNotifications(now);

    const count = await prisma.notification.count({ where: { dedupeKey: reminderDedupeKey } });
    const notification = await prisma.notification.findUnique({
      where: { dedupeKey: reminderDedupeKey },
      select: { category: true, severity: true, recipientRole: true, metadata: true },
    });
    assert(count === 1, 'overdue reminder dedupeKey must keep one row');
    assert(notification?.category === NotificationCategory.REMINDERS, 'reminder category must be REMINDERS');
    assert(notification?.severity === NotificationSeverity.ACTION_REQUIRED, 'reminder severity must require action');
    assert(notification?.recipientRole === UserRole.ADMIN, 'reminder notification must target ADMIN');
    assert(!JSON.stringify(notification.metadata).includes(sensitiveReminderNotes), 'reminder notes must not be copied to metadata');
    return 'Overdue reminder notification stayed idempotent and safe';
  });

  await check('NOTIF-RULE-003', 'Notification rules', 'Upcoming scheduled booking rule creates notification', 'SCHEDULED appointment inside 24 hours creates one ADMIN notification', async () => {
    await notificationRulesService.syncBookingNotifications(now);
    await notificationRulesService.syncBookingNotifications(now);

    const count = await prisma.notification.count({ where: { dedupeKey: appointmentDedupeKey } });
    const notification = await prisma.notification.findUnique({
      where: { dedupeKey: appointmentDedupeKey },
      select: { category: true, severity: true, recipientRole: true, metadata: true },
    });
    assert(count === 1, 'upcoming booking dedupeKey must keep one row');
    assert(notification?.category === NotificationCategory.AGENDA, 'booking category must be AGENDA');
    assert(notification?.severity === NotificationSeverity.ACTION_REQUIRED, 'booking severity must require action');
    assert(notification?.recipientRole === UserRole.ADMIN, 'booking notification must target ADMIN');
    assert(!JSON.stringify(notification.metadata).includes('private-appointment-reason'), 'appointment reason must not be copied to metadata');
    return 'Upcoming unconfirmed booking notification stayed idempotent and safe';
  });

  await check('NOTIF-RULE-004', 'Notification rules', 'Old pending sale rule creates notification', 'PENDING sale older than seven days creates one ADMIN notification without payment/item details', async () => {
    await notificationRulesService.syncSalesNotifications(now);
    await notificationRulesService.syncSalesNotifications(now);

    const count = await prisma.notification.count({ where: { dedupeKey: saleDedupeKey } });
    const notification = await prisma.notification.findUnique({
      where: { dedupeKey: saleDedupeKey },
      select: { category: true, severity: true, recipientRole: true, metadata: true },
    });
    assert(count === 1, 'old pending sale dedupeKey must keep one row');
    assert(notification?.category === NotificationCategory.SALES_PAYMENTS, 'sale category must be SALES_PAYMENTS');
    assert(notification?.severity === NotificationSeverity.WARNING, 'sale severity must be WARNING');
    assert(notification?.recipientRole === UserRole.ADMIN, 'sale notification must target ADMIN');
    assert(!JSON.stringify(notification.metadata).includes(sensitiveSaleNotes), 'sale notes must not be copied to metadata');
    return 'Old pending sale notification stayed idempotent and safe';
  });

  await check('NOTIF-RULE-005', 'Notification rules', 'Initial rules runner is idempotent', 'Running the full sync twice does not duplicate notifications and records a safe sync audit', async () => {
    await notificationRulesService.runInitialNotificationRules(now, {
      requestId: `${runId}-notification-rules-sync-1`,
    });
    await notificationRulesService.runInitialNotificationRules(now, {
      requestId: `${runId}-notification-rules-sync-2`,
    });

    for (const dedupeKey of ruleDedupeKeys) {
      const count = await prisma.notification.count({ where: { dedupeKey } });
      assert(count === 1, `${dedupeKey} must keep exactly one notification`);
    }

    const syncEvent = await prisma.systemEvent.findFirst({
      where: { action: 'notification_rules.synced' },
      orderBy: { createdAt: 'desc' },
      select: { metadata: true, message: true },
    });
    const serializedSyncEvent = JSON.stringify(syncEvent);
    assert(Boolean(syncEvent), 'notification_rules.synced SystemEvent must exist');
    assert(serializedSyncEvent.includes('inventoryLowStock'), 'sync audit must include safe counts');
    for (const forbidden of [
      sensitiveReminderNotes,
      sensitiveSaleNotes,
      'private-appointment-reason',
      'passwordHash',
      'storageKey',
      'JWT',
    ]) {
      assert(!serializedSyncEvent.includes(forbidden), `sync audit must not contain ${forbidden}`);
    }
    return 'Full rules runner stayed idempotent and sync audit was safe';
  });

  await check('NOTIF-RULE-006', 'Notification rules', 'Rule notification metadata stays safe', 'Rule-created notifications exclude costs, suppliers, notes, snapshots, tokens and full payment references', async () => {
    const notifications = await prisma.notification.findMany({
      where: { dedupeKey: { in: ruleDedupeKeys } },
      select: { metadata: true, title: true, summary: true },
    });
    const serialized = JSON.stringify(notifications);
    assert(notifications.length === ruleDedupeKeys.length, 'all rule notifications must exist');
    for (const forbidden of [
      sensitiveReminderNotes,
      sensitiveSaleNotes,
      'private-appointment-reason',
      'unitCostCents',
      'supplier',
      'passwordHash',
      'storageKey',
      'snapshot',
      'diagnosis',
      'treatment',
      'reference',
      'items',
      'JWT',
    ]) {
      assert(!serialized.includes(forbidden), `rule notifications must not contain ${forbidden}`);
    }
    return 'Rule notification payloads stayed within the safe metadata contract';
  });
}

type ReportsDashboardFixture = {
  date: string;
  adminConfirmedTotalCents: number;
  adminPendingBalanceCents: number;
  adminActivePaymentTotalCents: number;
  staffConfirmedTotalCents: number;
  staffActivePaymentTotalCents: number;
  openCashSessionId: string;
  lastClosedCashSessionId: string;
};

async function runReportsDashboardTests(): Promise<void> {
  const fixture = await checkData<ReportsDashboardFixture>(
    'RPT-001',
    'Reports dashboard',
    'ADMIN consulta dashboard y obtiene estructura completa',
    '200 with cash, sales, payments, inventory, operations and notifications sections',
    async () => {
      const data = await createReportsDashboardFixture();
      const response = await api<Record<string, unknown>>(
        'GET',
        `/reports/dashboard?date=${data.date}`,
        { token: adminToken },
      );
      assertStatus(response.status, 200);
      const dashboard = required(response.json.data, 'dashboard response');
      for (const section of [
        'businessDate',
        'range',
        'cash',
        'sales',
        'payments',
        'inventory',
        'operations',
        'notifications',
        'generatedAt',
      ]) {
        assert(section in dashboard, `dashboard must include ${section}`);
      }
      assert(response.json.data?.businessDate === data.date, 'businessDate must match requested date');
      return {
        actual: 'ADMIN dashboard returned the complete compact structure',
        data,
      };
    },
  );

  await check('RPT-002', 'Reports dashboard', 'Ventas confirmadas cuentan; pendientes no cuentan como ingreso confirmado', 'CONFIRMED total excludes DRAFT/PENDING/CANCELLED/VOIDED and pending balance is separate', async () => {
    const response = await api<{
      sales: {
        confirmedCount: number;
        confirmedTotalCents: number;
        pendingCount: number;
        pendingBalanceCents: number;
      };
    }>('GET', `/reports/dashboard?date=${fixture.date}`, { token: adminToken });
    assertStatus(response.status, 200);
    assert(response.json.data?.sales.confirmedCount === 2, 'only two CONFIRMED sales should count');
    assert(
      response.json.data?.sales.confirmedTotalCents === fixture.adminConfirmedTotalCents,
      'confirmed total must include only CONFIRMED sales',
    );
    assert(response.json.data?.sales.pendingCount === 1, 'one PENDING sale should be reported separately');
    assert(
      response.json.data?.sales.pendingBalanceCents === fixture.adminPendingBalanceCents,
      'pending balance must subtract active payments but stay outside confirmed income',
    );
    return 'Confirmed and pending sales were separated correctly';
  });

  await check('RPT-003', 'Reports dashboard', 'Pagos anulados no cuentan como ingreso activo', 'Voided payments are counted and summed separately', async () => {
    const response = await api<{
      payments: {
        activeCount: number;
        activeTotalCents: number;
        voidedCount: number;
        voidedTotalCents: number;
        byMethod: Array<{ method: PaymentMethod; activeAmountCents: number }>;
      };
    }>('GET', `/reports/dashboard?date=${fixture.date}`, { token: adminToken });
    assertStatus(response.status, 200);
    assert(response.json.data?.payments.activeCount === 3, 'active payment count must exclude voided payment');
    assert(
      response.json.data?.payments.activeTotalCents === fixture.adminActivePaymentTotalCents,
      'active total must exclude voided payment amount',
    );
    assert(response.json.data?.payments.voidedCount === 1, 'voided payment count must be separate');
    assert(response.json.data?.payments.voidedTotalCents === 300, 'voided payment amount must be separate');
    const cash = required(
      response.json.data?.payments.byMethod.find((item) => item.method === PaymentMethod.CASH),
      'cash payment total',
    );
    assert(cash.activeAmountCents === 700, 'CASH active total must not include voided payment');
    return 'Voided payments stayed out of active payment totals';
  });

  await check('RPT-004', 'Reports dashboard', 'Caja abierta/cerrada aparece correctamente', 'OPEN current cash and last CLOSED cash are returned; difference is ADMIN-only', async () => {
    const admin = await api<{
      cash: {
        status: string;
        openSession: { id: string; expectedCashCents: number | null } | null;
        lastClosedSession: { id: string; differenceCents: number | null } | null;
      };
    }>('GET', `/reports/dashboard?date=${fixture.date}`, { token: adminToken });
    assertStatus(admin.status, 200);
    assert(admin.json.data?.cash.status === 'OPEN', 'cash status must be OPEN');
    assert(admin.json.data?.cash.openSession?.id === fixture.openCashSessionId, 'open cash session must match fixture');
    assert(admin.json.data?.cash.openSession?.expectedCashCents === 2500, 'ADMIN must see current expected cash');
    assert(
      admin.json.data?.cash.lastClosedSession?.id === fixture.lastClosedCashSessionId,
      'last closed cash session must match fixture',
    );
    assert(admin.json.data?.cash.lastClosedSession?.differenceCents === -50, 'ADMIN must see last cash difference');

    const staff = await api<{
      cash: {
        openSession: { expectedCashCents: number | null } | null;
        lastClosedSession: { differenceCents: number | null } | null;
      };
    }>('GET', `/reports/dashboard?date=${fixture.date}`, { token: staffToken });
    assertStatus(staff.status, 200);
    assert(staff.json.data?.cash.openSession?.expectedCashCents === null, 'STAFF must not see expected cash');
    assert(staff.json.data?.cash.lastClosedSession?.differenceCents === null, 'STAFF must not see cash difference');
    return 'Cash OPEN/CLOSED summary and role masking were correct';
  });

  await check('RPT-005', 'Reports dashboard', 'Inventario refleja bajo/sin stock sin exponer costos a STAFF', 'Low/out/negative stock counts include only active stock-controlled products', async () => {
    const response = await api<{
      inventory: {
        lowStockCount: number;
        outOfStockCount: number;
        negativeStockCount: number;
        lowStockProducts: Array<Record<string, unknown>>;
        outOfStockProducts: Array<Record<string, unknown>>;
      };
    }>('GET', `/reports/dashboard?date=${fixture.date}`, { token: staffToken });
    assertStatus(response.status, 200);
    assert((response.json.data?.inventory.lowStockCount ?? 0) >= 2, 'low stock must include low and out-of-stock products');
    assert((response.json.data?.inventory.outOfStockCount ?? 0) >= 1, 'out-of-stock product must be counted');
    assert(
      typeof response.json.data?.inventory.negativeStockCount === 'number',
      'negative stock count must be present even when DB checks keep it at zero',
    );
    const serialized = JSON.stringify(response.json.data?.inventory);
    assert(!serialized.includes('unitCostCents'), 'inventory dashboard must not expose costs');
    assert(!serialized.includes(`${runId} Reporte sin control`), 'products without stock control must not be listed as stock alerts');
    return 'Inventory dashboard exposed stock alerts without costs';
  });

  await check('RPT-006', 'Reports dashboard', 'Notificaciones se agregan por severidad/status sin metadata sensible', 'Unread visible notifications are aggregated without metadata or detail payloads', async () => {
    const response = await api<{
      notifications: {
        unreadCount: number;
        unreadActionableBySeverity: Array<{ severity: NotificationSeverity; count: number }>;
        unreadByCategory: Array<{ category: NotificationCategory; count: number }>;
      };
    }>('GET', `/reports/dashboard?date=${fixture.date}`, { token: adminToken });
    assertStatus(response.status, 200);
    assert((response.json.data?.notifications.unreadCount ?? 0) >= 2, 'ADMIN must see unread admin/global notifications');
    const actionRequired = required(
      response.json.data?.notifications.unreadActionableBySeverity.find(
        (item) => item.severity === NotificationSeverity.ACTION_REQUIRED,
      ),
      'ACTION_REQUIRED notification count',
    );
    assert(actionRequired.count >= 1, 'ACTION_REQUIRED count must include fixture notification');
    const serialized = JSON.stringify(response.json.data?.notifications);
    for (const forbidden of ['metadata', 'dedupeKey', `${runId}-private-report-notification-secret`]) {
      assert(!serialized.includes(forbidden), `notification aggregate must not include ${forbidden}`);
    }
    return 'Notifications were aggregated without metadata or sensitive detail';
  });

  await check('RPT-007', 'Reports dashboard', 'Permisos STAFF segun variante acotada', 'STAFF receives scoped sales/payments and masked cash financial fields', async () => {
    const response = await api<{
      cash: {
        openSession: { expectedCashCents: number | null } | null;
        lastClosedSession: { differenceCents: number | null } | null;
      };
      sales: { confirmedCount: number; confirmedTotalCents: number };
      payments: { activeCount: number; activeTotalCents: number };
    }>('GET', `/reports/dashboard?date=${fixture.date}`, { token: staffToken });
    assertStatus(response.status, 200);
    assert(response.json.data?.sales.confirmedCount === 1, 'STAFF must see only scoped confirmed sale');
    assert(
      response.json.data?.sales.confirmedTotalCents === fixture.staffConfirmedTotalCents,
      'STAFF confirmed sales total must be scoped',
    );
    assert(response.json.data?.payments.activeCount === 1, 'STAFF must see only scoped active payment');
    assert(
      response.json.data?.payments.activeTotalCents === fixture.staffActivePaymentTotalCents,
      'STAFF active payment total must be scoped',
    );
    assert(response.json.data?.cash.openSession?.expectedCashCents === null, 'STAFF expected cash must be masked');
    assert(response.json.data?.cash.lastClosedSession?.differenceCents === null, 'STAFF cash difference must be masked');
    return 'STAFF received the scoped operational dashboard variant';
  });
}

async function createReportsDashboardFixture(): Promise<ReportsDashboardFixture> {
  const isolatedDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const date = isolatedDate.toISOString().slice(0, 10);
  const from = new Date(`${date}T00:00:00.000Z`);
  const at = (hour: number, minute = 0) =>
    new Date(from.getTime() + (hour * 60 + minute) * 60 * 1000);

  const tutor = await prisma.tutor.create({
    data: {
      firstName: `${runId} Reporte`,
      lastName: 'Tutor',
      phone: '+56922222222',
    },
  });
  const pet = await prisma.pet.create({
    data: {
      name: `${runId} Reporte Mascota`,
      species: 'Canino',
      tutorId: tutor.id,
    },
  });

  const openCashSession = await prisma.cashSession.create({
    data: {
      status: CashSessionStatus.OPEN,
      openingFloatCents: 1000,
      openedAt: at(7),
      openedById: adminUserId,
      movements: {
        create: [
          {
            type: CashMovementType.ADMIN_IN,
            amountCents: 800,
            reason: 'Ajuste operativo QA.',
            occurredAt: at(7, 10),
            createdById: adminUserId,
          },
        ],
      },
    },
  });
  const lastClosedCashSession = await prisma.cashSession.create({
    data: {
      status: CashSessionStatus.CLOSED,
      openingFloatCents: 500,
      openedAt: at(6),
      openedById: adminUserId,
      closedAt: at(6, 50),
      closedById: adminUserId,
      expectedCashCents: 1000,
      countedCashCents: 950,
      differenceCents: -50,
    },
  });

  const adminConfirmedSale = await prisma.sale.create({
    data: {
      number: `${runId}-RPT-CONFIRMED-ADMIN`,
      status: SaleStatus.CONFIRMED,
      sourceType: SaleSourceType.DIRECT,
      createdById: adminUserId,
      issuedAt: at(8),
      confirmedAt: at(8, 10),
      confirmedById: adminUserId,
      subtotalCents: 1000,
      totalCents: 1000,
    },
  });
  const staffConfirmedSale = await prisma.sale.create({
    data: {
      number: `${runId}-RPT-CONFIRMED-STAFF`,
      status: SaleStatus.CONFIRMED,
      sourceType: SaleSourceType.DIRECT,
      createdById: staffUserId,
      issuedAt: at(8, 20),
      confirmedAt: at(8, 30),
      confirmedById: staffUserId,
      subtotalCents: 333,
      totalCents: 333,
    },
  });
  const pendingSale = await prisma.sale.create({
    data: {
      number: `${runId}-RPT-PENDING`,
      status: SaleStatus.PENDING,
      sourceType: SaleSourceType.DIRECT,
      createdById: adminUserId,
      issuedAt: at(9),
      subtotalCents: 2000,
      totalCents: 2000,
    },
  });
  const draftSale = await prisma.sale.create({
    data: {
      number: `${runId}-RPT-DRAFT`,
      status: SaleStatus.DRAFT,
      sourceType: SaleSourceType.DIRECT,
      createdById: adminUserId,
      issuedAt: at(9, 15),
      subtotalCents: 900,
      totalCents: 900,
    },
  });
  const cancelledSale = await prisma.sale.create({
    data: {
      number: `${runId}-RPT-CANCELLED`,
      status: SaleStatus.CANCELLED,
      sourceType: SaleSourceType.DIRECT,
      createdById: adminUserId,
      issuedAt: at(9, 30),
      cancelledAt: at(9, 35),
      cancelledById: adminUserId,
      cancellationReason: 'Cancelacion QA.',
      subtotalCents: 800,
      totalCents: 800,
    },
  });
  const voidedSale = await prisma.sale.create({
    data: {
      number: `${runId}-RPT-VOIDED`,
      status: SaleStatus.VOIDED,
      sourceType: SaleSourceType.DIRECT,
      createdById: adminUserId,
      issuedAt: at(9, 45),
      confirmedAt: at(9, 50),
      confirmedById: adminUserId,
      voidedAt: at(9, 55),
      voidedById: adminUserId,
      voidReason: 'Anulacion QA.',
      subtotalCents: 700,
      totalCents: 700,
    },
  });

  const adminCashPayment = await prisma.payment.create({
    data: {
      saleId: adminConfirmedSale.id,
      cashSessionId: openCashSession.id,
      amountCents: 700,
      method: PaymentMethod.CASH,
      receivedAt: at(10),
      receivedById: adminUserId,
    },
  });
  const staffCardPayment = await prisma.payment.create({
    data: {
      saleId: staffConfirmedSale.id,
      cashSessionId: openCashSession.id,
      amountCents: 333,
      method: PaymentMethod.CARD,
      receivedAt: at(10, 15),
      receivedById: staffUserId,
    },
  });
  const pendingTransferPayment = await prisma.payment.create({
    data: {
      saleId: pendingSale.id,
      cashSessionId: openCashSession.id,
      amountCents: 500,
      method: PaymentMethod.BANK_TRANSFER,
      receivedAt: at(10, 30),
      receivedById: adminUserId,
    },
  });
  const voidedPayment = await prisma.payment.create({
    data: {
      saleId: pendingSale.id,
      cashSessionId: openCashSession.id,
      amountCents: 300,
      method: PaymentMethod.CASH,
      receivedAt: at(10, 40),
      receivedById: adminUserId,
      voidedAt: at(10, 45),
      voidedById: adminUserId,
      voidReason: 'Anulacion QA.',
    },
  });

  const lowStockProduct = await prisma.product.create({
    data: {
      name: `${runId} Reporte bajo stock`,
      salePriceCents: 1000,
      controlsStock: true,
      currentStock: new Prisma.Decimal(1),
      minimumStock: new Prisma.Decimal(2),
      unitOfMeasure: ProductUnitOfMeasure.UNIT,
      unitCostCents: 100,
    },
  });
  const outOfStockProduct = await prisma.product.create({
    data: {
      name: `${runId} Reporte sin stock`,
      salePriceCents: 1000,
      controlsStock: true,
      currentStock: new Prisma.Decimal(0),
      minimumStock: new Prisma.Decimal(1),
      unitOfMeasure: ProductUnitOfMeasure.UNIT,
      unitCostCents: 100,
    },
  });
  const noStockControlProduct = await prisma.product.create({
    data: {
      name: `${runId} Reporte sin control`,
      salePriceCents: 1000,
      controlsStock: false,
      currentStock: new Prisma.Decimal(0),
      minimumStock: new Prisma.Decimal(10),
      unitOfMeasure: ProductUnitOfMeasure.UNIT,
      unitCostCents: 100,
    },
  });
  const adjustment = await prisma.inventoryMovement.create({
    data: {
      productId: lowStockProduct.id,
      type: InventoryMovementType.ADJUSTMENT,
      quantityDelta: new Prisma.Decimal(-1),
      stockBefore: new Prisma.Decimal(2),
      stockAfter: new Prisma.Decimal(1),
      reason: InventoryMovementReason.PHYSICAL_COUNT,
      occurredAt: at(11),
      createdById: adminUserId,
    },
  });

  const scheduledAppointment = await prisma.appointment.create({
    data: {
      startAt: at(12),
      endAt: at(12, 30),
      status: AppointmentStatus.SCHEDULED,
      petId: pet.id,
      createdById: adminUserId,
    },
  });
  const completedAppointment = await prisma.appointment.create({
    data: {
      startAt: at(13),
      endAt: at(13, 30),
      status: AppointmentStatus.COMPLETED,
      petId: pet.id,
      createdById: adminUserId,
    },
  });
  const inProgressWorkSession = await prisma.workSession.create({
    data: {
      status: WorkSessionStatus.IN_PROGRESS,
      startedAt: at(12),
      petId: pet.id,
      tutorId: tutor.id,
      professionalId: staffUserId,
      petNameSnapshot: pet.name,
      petSpeciesSnapshot: pet.species,
      tutorNameSnapshot: `${tutor.firstName} ${tutor.lastName}`,
      tutorPhoneSnapshot: tutor.phone,
      professionalNameSnapshot: 'QA Regression Staff',
    },
  });
  const completedWorkSession = await prisma.workSession.create({
    data: {
      status: WorkSessionStatus.IN_PROGRESS,
      startedAt: at(13),
      petId: pet.id,
      tutorId: tutor.id,
      professionalId: adminUserId,
      petNameSnapshot: pet.name,
      petSpeciesSnapshot: pet.species,
      tutorNameSnapshot: `${tutor.firstName} ${tutor.lastName}`,
      tutorPhoneSnapshot: tutor.phone,
      professionalNameSnapshot: 'QA Regression Admin',
    },
  });
  const completedClinicalRecord = await prisma.clinicalRecord.create({
    data: {
      title: `${runId} Reporte cierre clinico`,
      notes: 'Notas clinicas QA no expuestas por dashboard.',
      petId: pet.id,
      createdById: adminUserId,
      workSessionId: completedWorkSession.id,
    },
  });
  await prisma.workSession.update({
    where: { id: completedWorkSession.id },
    data: {
      status: WorkSessionStatus.COMPLETED,
      closedAt: at(13, 40),
    },
  });
  const cancelledWorkSession = await prisma.workSession.create({
    data: {
      status: WorkSessionStatus.CANCELLED,
      startedAt: at(14),
      closedAt: at(14, 20),
      petId: pet.id,
      tutorId: tutor.id,
      professionalId: adminUserId,
      cancellationReason: 'Cancelacion QA.',
      cancelledById: adminUserId,
      cancelledByNameSnapshot: 'QA Regression Admin',
      petNameSnapshot: pet.name,
      petSpeciesSnapshot: pet.species,
      tutorNameSnapshot: `${tutor.firstName} ${tutor.lastName}`,
      tutorPhoneSnapshot: tutor.phone,
      professionalNameSnapshot: 'QA Regression Admin',
    },
  });

  const adminNotification = await prisma.notification.create({
    data: {
      category: NotificationCategory.SYSTEM,
      severity: NotificationSeverity.ACTION_REQUIRED,
      title: `${runId} Reporte requiere accion`,
      status: NotificationStatus.UNREAD,
      recipientRole: UserRole.ADMIN,
      metadata: { secret: `${runId}-private-report-notification-secret` },
    },
  });
  const globalNotification = await prisma.notification.create({
    data: {
      category: NotificationCategory.SECURITY,
      severity: NotificationSeverity.WARNING,
      title: `${runId} Reporte global`,
      status: NotificationStatus.UNREAD,
    },
  });
  const staffNotification = await prisma.notification.create({
    data: {
      category: NotificationCategory.AGENDA,
      severity: NotificationSeverity.CRITICAL,
      title: `${runId} Reporte staff`,
      status: NotificationStatus.UNREAD,
      recipientRole: UserRole.STAFF,
    },
  });

  for (const entityId of [
    tutor.id,
    pet.id,
    openCashSession.id,
    lastClosedCashSession.id,
    adminConfirmedSale.id,
    staffConfirmedSale.id,
    pendingSale.id,
    draftSale.id,
    cancelledSale.id,
    voidedSale.id,
    adminCashPayment.id,
    staffCardPayment.id,
    pendingTransferPayment.id,
    voidedPayment.id,
    lowStockProduct.id,
    outOfStockProduct.id,
    noStockControlProduct.id,
    adjustment.id,
    scheduledAppointment.id,
    completedAppointment.id,
    inProgressWorkSession.id,
    completedWorkSession.id,
    completedClinicalRecord.id,
    cancelledWorkSession.id,
    adminNotification.id,
    globalNotification.id,
    staffNotification.id,
  ]) {
    entityIds.add(entityId);
  }

  return {
    date,
    adminConfirmedTotalCents: 1333,
    adminPendingBalanceCents: 1500,
    adminActivePaymentTotalCents: 1533,
    staffConfirmedTotalCents: 333,
    staffActivePaymentTotalCents: 333,
    openCashSessionId: openCashSession.id,
    lastClosedCashSessionId: lastClosedCashSession.id,
  };
}

// Database guards from migration 20261020120000_add_money_integrity_and_agenda_guards.
// Each test writes straight through Prisma (bypassing the services) to prove the
// database itself rejects invalid rows, and removes everything it creates.
async function runIntegrityConstraintTests(): Promise<void> {
  const expectConstraint = async (constraint: string, write: () => Promise<unknown>) => {
    try {
      await write();
    } catch (error) {
      assert(
        isConstraintViolation(error, constraint),
        `Expected ${constraint}, received: ${String(error instanceof Error ? error.message : error).slice(0, 240)}`,
      );
      return;
    }
    throw new Error(`Write was accepted; ${constraint} must reject it.`);
  };

  await check('INT-001', 'Integrity', 'Sales reject inconsistent totals and incomplete transitions', 'CHECK constraints reject the writes', async () => {
    await expectConstraint('Sale_total_consistency_check', () =>
      prisma.sale.create({
        data: { number: `${runId}-INT-TOTAL`, sourceType: SaleSourceType.DIRECT, createdById: adminUserId, subtotalCents: 1000, totalCents: 900 },
      }),
    );
    await expectConstraint('Sale_cancellation_fields_check', () =>
      prisma.sale.create({
        data: { number: `${runId}-INT-CANCEL`, status: SaleStatus.CANCELLED, sourceType: SaleSourceType.DIRECT, createdById: adminUserId, cancelledAt: new Date() },
      }),
    );
    await expectConstraint('Sale_source_consistency_check', () =>
      prisma.sale.create({
        data: { number: `${runId}-INT-SOURCE`, sourceType: SaleSourceType.QUOTE, createdById: adminUserId },
      }),
    );
    return 'Inconsistent total, cancellation without actor/reason and QUOTE sale without quote rejected';
  });

  await check('INT-002', 'Integrity', 'Payments and cash movements reject non-positive amounts and partial voids', 'CHECK constraints reject the writes', async () => {
    const openedAt = new Date();
    const sale = await prisma.sale.create({
      data: { number: `${runId}-INT-PAY`, sourceType: SaleSourceType.DIRECT, createdById: adminUserId },
    });
    const session = await prisma.cashSession.create({
      data: {
        status: CashSessionStatus.CLOSED, openedAt, openedById: adminUserId, closedAt: openedAt, closedById: adminUserId,
        expectedCashCents: 0, countedCashCents: 0, differenceCents: 0,
      },
    });
    try {
      await expectConstraint('Payment_amount_positive_check', () =>
        prisma.payment.create({
          data: { saleId: sale.id, amountCents: 0, method: PaymentMethod.CASH, receivedById: adminUserId },
        }),
      );
      await expectConstraint('Payment_void_fields_check', () =>
        prisma.payment.create({
          data: { saleId: sale.id, amountCents: 100, method: PaymentMethod.CASH, receivedById: adminUserId, voidedAt: new Date() },
        }),
      );
      await expectConstraint('CashMovement_amount_positive_check', () =>
        prisma.cashMovement.create({
          data: { cashSessionId: session.id, type: CashMovementType.ADMIN_IN, amountCents: -5, reason: 'QA', createdById: adminUserId },
        }),
      );
    } finally {
      await prisma.payment.deleteMany({ where: { saleId: sale.id } });
      await prisma.cashMovement.deleteMany({ where: { cashSessionId: session.id } });
      await prisma.cashSession.delete({ where: { id: session.id } });
      await prisma.sale.delete({ where: { id: sale.id } });
    }
    return 'Zero payment, half-voided payment and negative cash movement rejected';
  });

  await check('INT-003', 'Integrity', 'Closed cash sessions must reconcile', 'CHECK rejects a wrong difference and an open session with closing data', async () => {
    const openedAt = new Date();
    await expectConstraint('CashSession_closing_fields_check', () =>
      prisma.cashSession.create({
        data: {
          status: CashSessionStatus.CLOSED, openedAt, openedById: adminUserId, closedAt: openedAt, closedById: adminUserId,
          expectedCashCents: 1000, countedCashCents: 900, differenceCents: 0,
        },
      }),
    );
    await expectConstraint('CashSession_closing_fields_check', () =>
      prisma.cashSession.create({
        data: { status: CashSessionStatus.CLOSED, openedAt, openedById: adminUserId },
      }),
    );
    return 'Unreconciled and incomplete closures rejected';
  });

  const agenda = await (async () => {
    const tutor = await prisma.tutor.create({ data: { firstName: `${runId} Agenda`, lastName: 'Integridad', phone: '+56933333333' } });
    const pet = await prisma.pet.create({ data: { name: `${runId} Agenda Mascota`, species: 'Felino', tutorId: tutor.id } });
    const startAt = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
    startAt.setUTCMinutes(0, 0, 0);
    return { tutorId: tutor.id, petId: pet.id, startAt, endAt: new Date(startAt.getTime() + 30 * 60_000) };
  })();

  try {
    await check('INT-004', 'Integrity', 'Database rejects overlapping active appointments for a pet', 'EXCLUDE rejects overlap; cancelled overlap allowed', async () => {
      await prisma.appointment.create({
        data: { petId: agenda.petId, startAt: agenda.startAt, endAt: agenda.endAt, status: AppointmentStatus.SCHEDULED },
      });
      await expectConstraint('Appointment_pet_no_overlap', () =>
        prisma.appointment.create({
          data: {
            petId: agenda.petId,
            startAt: new Date(agenda.startAt.getTime() + 10 * 60_000),
            endAt: new Date(agenda.endAt.getTime() + 10 * 60_000),
            status: AppointmentStatus.CONFIRMED,
          },
        }),
      );
      await prisma.appointment.create({
        data: { petId: agenda.petId, startAt: agenda.startAt, endAt: agenda.endAt, status: AppointmentStatus.CANCELLED },
      });
      // Back-to-back slots share an endpoint but do not overlap ('[)' range).
      await prisma.appointment.create({
        data: { petId: agenda.petId, startAt: agenda.endAt, endAt: new Date(agenda.endAt.getTime() + 30 * 60_000), status: AppointmentStatus.SCHEDULED },
      });
      return 'Overlap rejected by the database; cancelled and back-to-back appointments accepted';
    });

    await check('INT-005', 'Integrity', 'Concurrent bookings for the same slot create exactly one appointment', '1 x 201 and 4 x 409 APPOINTMENT_TIME_CONFLICT', async () => {
      const slotStart = new Date(agenda.startAt.getTime() + 24 * 60 * 60 * 1000);
      const slotEnd = new Date(slotStart.getTime() + 30 * 60_000);
      const responses = await Promise.all(
        Array.from({ length: 5 }, () =>
          api<{ id: string }>('POST', '/appointments', {
            token: adminToken,
            body: { startAt: slotStart.toISOString(), endAt: slotEnd.toISOString(), petId: agenda.petId },
          }),
        ),
      );
      const created = responses.filter((response) => response.status === 201);
      const conflicts = responses.filter((response) => response.status === 409 && response.json.error?.code === 'APPOINTMENT_TIME_CONFLICT');
      assert(created.length === 1 && conflicts.length === 4, `statuses: ${responses.map((response) => `${response.status} ${response.json.error?.code ?? ''}`.trim()).join(', ')}`);
      const stored = await prisma.appointment.count({ where: { petId: agenda.petId, startAt: slotStart } });
      assert(stored === 1, `expected 1 stored appointment, found ${stored}`);
      return '1 created, 4 rejected with APPOINTMENT_TIME_CONFLICT, 1 row stored';
    });
  } finally {
    await prisma.appointment.deleteMany({ where: { petId: agenda.petId } });
    await prisma.pet.delete({ where: { id: agenda.petId } });
    await prisma.tutor.delete({ where: { id: agenda.tutorId } });
  }

  await check('INT-006', 'Integrity', 'Dashboard day follows the business time zone', 'range.from/to match local midnights in BusinessSettings.timeZone', async () => {
    const settings = await prisma.businessSettings.findUnique({ where: { id: 'default' }, select: { timeZone: true } });
    const timeZone = settings?.timeZone ?? DEFAULT_BUSINESS_TIME_ZONE;
    const expected = businessDayRange(timeZone, '2026-07-15');
    const response = await api<{ businessDate: string; range: { from: string; to: string; timeZone: string } }>(
      'GET',
      '/reports/dashboard?date=2026-07-15',
      { token: adminToken },
    );
    assertStatus(response.status, 200);
    const range = required(response.json.data?.range, 'dashboard range');
    assert(range.timeZone === timeZone, `timeZone ${range.timeZone} !== ${timeZone}`);
    assert(new Date(range.from).toISOString() === expected.from.toISOString(), `from ${range.from} !== ${expected.from.toISOString()}`);
    assert(new Date(range.to).toISOString() === expected.to.toISOString(), `to ${range.to} !== ${expected.to.toISOString()}`);
    return `2026-07-15 in ${timeZone}: ${expected.from.toISOString()} -> ${expected.to.toISOString()}`;
  });

  await check('INT-007', 'Integrity', 'Sale and quote numbers carry the business date', 'S-/Q- date part equals the BusinessSettings.timeZone date', async () => {
    const settings = await prisma.businessSettings.findUnique({ where: { id: 'default' }, select: { timeZone: true } });
    const timeZone = resolveBusinessTimeZone(settings?.timeZone);
    // Accept the business date just before or just after each request so the
    // check stays deterministic if it runs across local midnight.
    const expectDatePart = async (prefix: 'S' | 'Q', create: () => Promise<{ status: number; json: ApiResponse<{ id: string; number: string }> }>) => {
      const before = businessDatePart(new Date(), timeZone);
      const response = await create();
      const after = businessDatePart(new Date(), timeZone);
      assertStatus(response.status, 201);
      const id = required(response.json.data?.id, `${prefix} id`);
      entityIds.add(id);
      const number = required(response.json.data?.number, `${prefix} number`);
      const datePart = number.split('-')[1];
      assert(number.startsWith(`${prefix}-`) && (datePart === before || datePart === after), `${number} should use ${before} (${timeZone})`);
      return number;
    };
    const sale = await expectDatePart('S', () =>
      api<{ id: string; number: string }>('POST', '/sales', {
        token: adminToken,
        body: { status: 'DRAFT', items: [{ itemType: 'MANUAL', description: `${runId} numero venta`, quantity: 1, unitPriceCents: 1000 }] },
      }),
    );
    const quote = await expectDatePart('Q', () =>
      api<{ id: string; number: string }>('POST', '/quotes', {
        token: adminToken,
        body: { customerName: `${runId} Cliente numero`, items: [{ itemType: 'MANUAL', description: `${runId} numero cotizacion`, quantity: 1, unitPriceCents: 1000 }] },
      }),
    );
    return `${sale} and ${quote} use the ${timeZone} business date`;
  });
}

async function runPrivacyRequestTests(): Promise<void> {
  const customer = await prisma.tutor.create({
    data: {
      firstName: `Privacy ${runId}`,
      lastName: 'Customer',
      phone: '+56911112222',
      email: `${runId}-privacy-customer@vetlite.local`,
      address: `${runId} privacy street 123`,
      notes: `${runId}-privacy-customer-note`,
    },
  });
  entityIds.add(customer.id);

  const customerSubject = await prisma.pet.create({
    data: {
      name: `Privacy Subject ${runId}`,
      species: 'Perro',
      sex: 'FEMALE',
      notes: `${runId}-privacy-subject-note`,
      tutorId: customer.id,
    },
  });
  entityIds.add(customerSubject.id);

  const bookingStartAt = new Date(Date.now() + 9 * 24 * 60 * 60 * 1000);
  bookingStartAt.setUTCMinutes(0, 0, 0);
  const bookingEndAt = new Date(bookingStartAt.getTime() + 30 * 60 * 1000);
  const customerBooking = await prisma.appointment.create({
    data: {
      startAt: bookingStartAt,
      endAt: bookingEndAt,
      reason: `${runId}-privacy-booking-reason`,
      status: AppointmentStatus.CONFIRMED,
      petId: customerSubject.id,
      createdById: adminUserId,
    },
  });
  entityIds.add(customerBooking.id);

  const customerRecord = await prisma.clinicalRecord.create({
    data: {
      title: `Privacy Record ${runId}`,
      notes: `${runId}-privacy-record-notes`,
      diagnosis: `${runId}-privacy-record-diagnosis`,
      treatment: `${runId}-privacy-record-treatment`,
      petId: customerSubject.id,
      createdById: adminUserId,
    },
  });
  entityIds.add(customerRecord.id);

  const customerReminder = await prisma.reminder.create({
    data: {
      title: `Privacy Reminder ${runId}`,
      notes: `${runId}-privacy-reminder-notes`,
      dueAt: new Date(bookingEndAt.getTime() + 86_400_000),
      petId: customerSubject.id,
      appointmentId: customerBooking.id,
    },
  });
  entityIds.add(customerReminder.id);

  const privacyWorkSession = await prisma.workSession.create({
    data: {
      status: WorkSessionStatus.IN_PROGRESS,
      petId: customerSubject.id,
      tutorId: customer.id,
      professionalId: adminUserId,
      petNameSnapshot: customerSubject.name,
      petSpeciesSnapshot: customerSubject.species,
      tutorNameSnapshot: `${customer.firstName} ${customer.lastName}`,
      tutorPhoneSnapshot: customer.phone,
      tutorEmailSnapshot: customer.email,
      professionalNameSnapshot: 'QA Regression Admin',
    },
  });
  entityIds.add(privacyWorkSession.id);

  const privacyQuote = await prisma.quote.create({
    data: {
      number: `${runId}-PRIV-Q`,
      status: QuoteStatus.DRAFT,
      creationMode: QuoteCreationMode.STANDARD,
      tutorId: customer.id,
      petId: customerSubject.id,
      workSessionId: privacyWorkSession.id,
      createdById: adminUserId,
      customerNameSnapshot: `${customer.firstName} ${customer.lastName}`,
      customerPhoneSnapshot: customer.phone,
      customerEmailSnapshot: customer.email,
      subjectNameSnapshot: customerSubject.name,
      professionalNameSnapshot: 'QA Regression Admin',
      subtotalCents: 1000,
      totalCents: 1000,
      notes: `${runId}-privacy-quote-note`,
    },
  });
  entityIds.add(privacyQuote.id);

  const privacySale = await prisma.sale.create({
    data: {
      number: `${runId}-PRIV-S`,
      status: SaleStatus.CONFIRMED,
      sourceType: SaleSourceType.DIRECT,
      tutorId: customer.id,
      petId: customerSubject.id,
      createdById: adminUserId,
      confirmedById: adminUserId,
      confirmedAt: new Date(),
      customerNameSnapshot: `${customer.firstName} ${customer.lastName}`,
      customerPhoneSnapshot: customer.phone,
      customerEmailSnapshot: customer.email,
      subjectNameSnapshot: customerSubject.name,
      professionalNameSnapshot: 'QA Regression Admin',
      subtotalCents: 1000,
      totalCents: 1000,
      notes: `${runId}-privacy-sale-note`,
    },
  });
  entityIds.add(privacySale.id);

  const privacyCashOpenedAt = new Date();
  const privacyCashSession = await prisma.cashSession.create({
    data: {
      status: CashSessionStatus.CLOSED,
      openingFloatCents: 0,
      openedAt: privacyCashOpenedAt,
      openedById: adminUserId,
      openingNote: `${runId}-privacy-cash-opening`,
      closedAt: privacyCashOpenedAt,
      closedById: adminUserId,
      countedCashCents: 1500,
      differenceCents: 0,
      expectedCashCents: 1500,
    },
  });
  entityIds.add(privacyCashSession.id);

  const privacyPayment = await prisma.payment.create({
    data: {
      saleId: privacySale.id,
      cashSessionId: privacyCashSession.id,
      amountCents: 1000,
      method: PaymentMethod.CASH,
      reference: `${runId}-privacy-payment-reference`,
      notes: `${runId}-privacy-payment-note`,
      receivedById: adminUserId,
    },
  });
  entityIds.add(privacyPayment.id);

  const privacyCashMovement = await prisma.cashMovement.create({
    data: {
      cashSessionId: privacyCashSession.id,
      type: CashMovementType.ADMIN_IN,
      amountCents: 500,
      reason: `${runId}-privacy-cash-reason`,
      notes: `${runId}-privacy-cash-note`,
      createdById: adminUserId,
    },
  });
  entityIds.add(privacyCashMovement.id);

  const requesterEmail = `${runId}-requester@example.com`;
  const requesterPhone = '+56998765432';
  const sensitivePrivacyText = `${runId}-privacy-request-sensitive-text`;
  let privacyRequestId = '';
  let blockRequestId = '';
  let erasureRequestId = '';
  let noCustomerActionRequestId = '';

  await check('PRV-001', 'Privacy requests', 'ADMIN creates ACCESS request', '201 received request with backend-derived createdById', async () => {
    const response = await api<{
      id: string;
      type: string;
      status: string;
      customerId: string | null;
      createdById: string;
      resolvedAt: string | null;
      resolvedById: string | null;
    }>('POST', '/privacy-requests', {
      token: adminToken,
      body: {
        type: PrivacyRequestType.ACCESS,
        requesterName: `Requester ${runId}`,
        requesterEmail,
        requesterPhone,
        subjectName: `Subject ${runId}`,
        subjectEmail: requesterEmail,
        subjectPhone: requesterPhone,
        customerId: customer.id,
        description: sensitivePrivacyText,
        internalNotes: `${sensitivePrivacyText}-internal`,
        dueAt: new Date(Date.now() + 86_400_000).toISOString(),
      },
    });
    assertStatus(response.status, 201);
    const created = required(response.json.data, 'privacy request');
    privacyRequestId = created.id;
    entityIds.add(created.id);
    assert(created.type === PrivacyRequestType.ACCESS, 'type must be ACCESS');
    assert(created.status === PrivacyRequestStatus.RECEIVED, 'status must default to RECEIVED');
    assert(created.customerId === customer.id, 'customerId must persist');
    assert(created.createdById === adminUserId, 'createdById must be derived from JWT');
    assert(created.resolvedAt === null, 'resolvedAt must start null');
    assert(created.resolvedById === null, 'resolvedById must start null');
    return 'ADMIN created ACCESS privacy request';
  });

  await check('PRV-002', 'Privacy requests', 'Listing filters by status/type/search', '200 with matching request only', async () => {
    const response = await api<Array<{ id: string; status: string; type: string }>>(
      'GET',
      `/privacy-requests?status=${PrivacyRequestStatus.RECEIVED}&type=${PrivacyRequestType.ACCESS}&search=${encodeURIComponent(runId)}`,
      { token: adminToken },
    );
    assertStatus(response.status, 200);
    assert(response.json.data?.some((request) => request.id === privacyRequestId) === true, 'created request must be listed');
    assert(
      response.json.data?.every(
        (request) =>
          request.status === PrivacyRequestStatus.RECEIVED &&
          request.type === PrivacyRequestType.ACCESS,
      ) === true,
      'listed requests must match filters',
    );
    return 'Filtered list includes created request';
  });

  await check('PRV-003', 'Privacy requests', 'Detail does not expose secrets or nested actors', '200 without passwordHash/storageKey/customer payload', async () => {
    const response = await api<Record<string, unknown>>(
      'GET',
      `/privacy-requests/${privacyRequestId}`,
      { token: adminToken },
    );
    assertStatus(response.status, 200);
    const serialized = JSON.stringify(response.json);
    assert(!serialized.includes('passwordHash'), 'detail must not expose passwordHash');
    assert(!serialized.includes('storageKey'), 'detail must not expose storageKey');
    assert(!serialized.includes('createdBy"'), 'detail must not include nested createdBy');
    assert(!serialized.includes('resolvedBy"'), 'detail must not include nested resolvedBy');
    assert(!serialized.includes('customer"'), 'detail must not include nested customer payload');
    return 'Detail response exposes only request fields and ids';
  });

  await check('PRV-004', 'Privacy requests', 'STAFF cannot administer privacy requests', '403 AUTH_ROLE_DENIED', async () => {
    const list = await api('GET', '/privacy-requests', { token: staffToken });
    const exported = await api('GET', `/privacy-requests/${privacyRequestId}/export`, {
      token: staffToken,
    });
    const create = await api('POST', '/privacy-requests', {
      token: staffToken,
      body: {
        type: PrivacyRequestType.ACCESS,
        requesterName: `Staff ${runId}`,
        requesterEmail: `${runId}-staff-requester@example.com`,
        subjectName: `Staff Subject ${runId}`,
      },
    });
    const update = await api('PATCH', `/privacy-requests/${privacyRequestId}`, {
      token: staffToken,
      body: { status: PrivacyRequestStatus.IN_REVIEW },
    });
    assertError(list, 403, 'AUTH_ROLE_DENIED');
    assertError(exported, 403, 'AUTH_ROLE_DENIED');
    assertError(create, 403, 'AUTH_ROLE_DENIED');
    assertError(update, 403, 'AUTH_ROLE_DENIED');
    return 'STAFF blocked from list/export/create/update';
  });

  await check('PRV-005', 'Privacy requests', 'Missing customerId returns 404', '404 PRIVACY_REQUEST_CUSTOMER_NOT_FOUND', async () => {
    const response = await api('POST', '/privacy-requests', {
      token: adminToken,
      body: {
        type: PrivacyRequestType.ACCESS,
        requesterName: `Missing Customer ${runId}`,
        requesterEmail: `${runId}-missing-customer@example.com`,
        subjectName: `Missing Customer Subject ${runId}`,
        customerId: `${runId}-missing-customer-id`,
      },
    });
    assertError(response, 404, 'PRIVACY_REQUEST_CUSTOMER_NOT_FOUND');
    return 'Missing customer rejected';
  });

  await check('PRV-006', 'Privacy requests', 'Invalid email or extra payload returns 400', '400 VALIDATION_ERROR', async () => {
    const invalidEmail = await api('POST', '/privacy-requests', {
      token: adminToken,
      body: {
        type: PrivacyRequestType.ACCESS,
        requesterName: `Invalid Email ${runId}`,
        requesterEmail: 'not-an-email',
        subjectName: `Invalid Email Subject ${runId}`,
      },
    });
    const extraPayload = await api('POST', '/privacy-requests', {
      token: adminToken,
      body: {
        type: PrivacyRequestType.ACCESS,
        requesterName: `Extra Payload ${runId}`,
        requesterEmail: `${runId}-extra@example.com`,
        subjectName: `Extra Payload Subject ${runId}`,
        identityDocument: 'must-not-pass',
      },
    });
    assertError(invalidEmail, 400, 'VALIDATION_ERROR');
    assertError(extraPayload, 400, 'VALIDATION_ERROR');
    return 'Invalid email and unknown field rejected';
  });

  await check('PRV-007', 'Privacy requests', 'Changing to IN_REVIEW works', '200 status IN_REVIEW', async () => {
    const response = await api<{ status: string }>(
      'PATCH',
      `/privacy-requests/${privacyRequestId}`,
      {
        token: adminToken,
        body: { status: PrivacyRequestStatus.IN_REVIEW },
      },
    );
    assertStatus(response.status, 200);
    assert(response.json.data?.status === PrivacyRequestStatus.IN_REVIEW, 'status must be IN_REVIEW');
    return 'Status changed to IN_REVIEW';
  });

  await check('PRV-008', 'Privacy requests', 'Completing without resolutionSummary is rejected', '400 PRIVACY_REQUEST_RESOLUTION_REQUIRED', async () => {
    const response = await api('PATCH', `/privacy-requests/${privacyRequestId}`, {
      token: adminToken,
      body: { status: PrivacyRequestStatus.COMPLETED },
    });
    assertError(response, 400, 'PRIVACY_REQUEST_RESOLUTION_REQUIRED');
    return 'Missing resolutionSummary rejected';
  });

  await check('PRV-009', 'Privacy requests', 'Completing with summary derives resolution fields', '200 COMPLETED with resolvedAt/resolvedById', async () => {
    const response = await api<{
      status: string;
      resolvedAt: string | null;
      resolvedById: string | null;
      resolutionSummary: string | null;
    }>('PATCH', `/privacy-requests/${privacyRequestId}`, {
      token: adminToken,
      body: {
        status: PrivacyRequestStatus.COMPLETED,
        resolutionSummary: `${sensitivePrivacyText}-resolution`,
      },
    });
    assertStatus(response.status, 200);
    assert(response.json.data?.status === PrivacyRequestStatus.COMPLETED, 'status must be COMPLETED');
    assert(Boolean(response.json.data?.resolvedAt), 'resolvedAt must be derived');
    assert(response.json.data?.resolvedById === adminUserId, 'resolvedById must be derived from JWT');
    return 'Completed request has derived resolution metadata';
  });

  await check('PRV-010', 'Privacy requests', 'Terminal request cannot reopen', '400 PRIVACY_REQUEST_TERMINAL_STATUS', async () => {
    const response = await api('PATCH', `/privacy-requests/${privacyRequestId}`, {
      token: adminToken,
      body: { status: PrivacyRequestStatus.IN_REVIEW },
    });
    assertError(response, 400, 'PRIVACY_REQUEST_TERMINAL_STATUS');
    return 'Terminal request reopening rejected';
  });

  await check('PRV-011', 'Privacy requests', 'Audit metadata is minimized', 'SystemEvent stores type/status/flags but not full texts or contacts', async () => {
    const systemEvents = await prisma.systemEvent.findMany({
      where: {
        entityType: 'PrivacyRequest',
        entityId: privacyRequestId,
      },
      select: { action: true, metadata: true },
      orderBy: { createdAt: 'asc' },
    });
    const serialized = JSON.stringify(systemEvents);
    for (const action of [
      'privacy_request.created',
      'privacy_request.updated',
      'privacy_request.status_changed',
    ]) {
      assert(systemEvents.some((event) => event.action === action), `SystemEvent must include ${action}`);
    }
    for (const forbidden of [
      sensitivePrivacyText,
      `${sensitivePrivacyText}-internal`,
      `${sensitivePrivacyText}-resolution`,
      requesterEmail,
      requesterPhone,
    ]) {
      assert(!serialized.includes(forbidden), `privacy request audit must not contain ${forbidden}`);
    }
    assert(serialized.includes('changedFields'), 'audit metadata must include changedFields');
    assert(serialized.includes('hasCustomer'), 'audit metadata must include hasCustomer');
    return 'Privacy request audit contains only minimized metadata';
  });

  await check('PRV-012', 'Privacy requests', 'ADMIN exports request personal data', '200 JSON export with versioned sections and download headers', async () => {
    const response = await api<{
      version: string;
      privacyRequest: { id: string; customerId: string | null; internalNotes?: string };
      sections: {
        customer: { id: string };
        subjects: Array<{ id: string }>;
        bookings: Array<{ id: string }>;
        subjectRecords: Array<{ id: string }>;
        reminders: Array<{ id: string }>;
        workSessions: unknown[];
        quotes: unknown[];
        sales: unknown[];
        payments: unknown[];
        documents: unknown[];
        attachments: unknown[];
        privacyRequests: Array<{ id: string; internalNotes?: string }>;
      };
      excluded: Array<{ section: string; reason: string }>;
    }>('GET', `/privacy-requests/${privacyRequestId}/export`, {
      token: adminToken,
    });

    assertStatus(response.status, 200);
    const exported = required(response.json.data, 'privacy export');
    assert(exported.version === '1.0', 'export version must be 1.0');
    assert(exported.privacyRequest.id === privacyRequestId, 'export must reference request id');
    assert(exported.privacyRequest.customerId === customer.id, 'export must reference linked customer');
    assert(!('internalNotes' in exported.privacyRequest), 'main request must omit internalNotes');
    assert(exported.sections.customer.id === customer.id, 'customer section must match customer');
    assert(
      exported.sections.subjects.some((subject) => subject.id === customerSubject.id),
      'subjects section must include linked subject',
    );
    assert(
      exported.sections.bookings.some((booking) => booking.id === customerBooking.id),
      'bookings section must include linked booking',
    );
    assert(
      exported.sections.subjectRecords.some((record) => record.id === customerRecord.id),
      'subjectRecords section must include linked record',
    );
    assert(
      exported.sections.reminders.some((reminder) => reminder.id === customerReminder.id),
      'reminders section must include linked reminder',
    );
    assert(Array.isArray(exported.sections.workSessions), 'workSessions section must be present');
    assert(Array.isArray(exported.sections.quotes), 'quotes section must be present');
    assert(Array.isArray(exported.sections.sales), 'sales section must be present');
    assert(Array.isArray(exported.sections.payments), 'payments section must be present');
    assert(Array.isArray(exported.sections.documents), 'documents section must be present');
    assert(Array.isArray(exported.sections.attachments), 'attachments section must be present');
    assert(
      exported.sections.privacyRequests.every((request) => !('internalNotes' in request)),
      'privacyRequests section must omit internalNotes',
    );
    assert(exported.excluded.length > 0, 'excluded section must document technical omissions');
    assert(
      response.headers.get('content-disposition')?.includes('attachment;') === true,
      'export must include attachment content-disposition',
    );
    return 'ADMIN export returned versioned JSON sections and download header';
  });

  await check('PRV-013', 'Privacy requests', 'Export excludes forbidden technical fields', 'Response does not contain hashes, storage locators, access token acronyms or encoded file payloads', async () => {
    const response = await api('GET', `/privacy-requests/${privacyRequestId}/export`, {
      token: adminToken,
    });
    assertStatus(response.status, 200);
    const serialized = JSON.stringify(response.json);
    for (const forbidden of [
      'passwordHash',
      'tokenHash',
      'jtiHash',
      'storageKey',
      'JWT',
      'base64',
    ]) {
      assert(!serialized.includes(forbidden), `export must not contain ${forbidden}`);
    }
    return 'Forbidden technical field names are absent from export response';
  });

  await check('PRV-014', 'Privacy requests', 'Export requires linked customerId', '400 PRIVACY_REQUEST_EXPORT_CUSTOMER_REQUIRED', async () => {
    const noCustomer = await api<{ id: string }>('POST', '/privacy-requests', {
      token: adminToken,
      body: {
        type: PrivacyRequestType.ACCESS,
        requesterName: `No Customer ${runId}`,
        requesterEmail: `${runId}-no-customer@example.com`,
        subjectName: `No Customer Subject ${runId}`,
      },
    });
    assertStatus(noCustomer.status, 201);
    const noCustomerId = required(noCustomer.json.data?.id, 'no customer request id');
    entityIds.add(noCustomerId);

    const response = await api('GET', `/privacy-requests/${noCustomerId}/export`, {
      token: adminToken,
    });
    assertError(response, 400, 'PRIVACY_REQUEST_EXPORT_CUSTOMER_REQUIRED');
    return 'Request without customerId cannot be exported';
  });

  await check('PRV-015', 'Privacy requests', 'Missing request export returns 404', '404 PRIVACY_REQUEST_NOT_FOUND', async () => {
    const response = await api('GET', `/privacy-requests/${runId}-missing/export`, {
      token: adminToken,
    });
    assertError(response, 404, 'PRIVACY_REQUEST_NOT_FOUND');
    return 'Missing request export rejected with 404';
  });

  await check('PRV-016', 'Privacy requests', 'Export audit metadata is minimized', 'SystemEvent stores IDs, requestId, actor and counts without full personal data', async () => {
    const systemEvents = await prisma.systemEvent.findMany({
      where: {
        entityType: 'PrivacyRequest',
        entityId: privacyRequestId,
        action: 'privacy_request.export_generated',
      },
      select: { actorUserId: true, metadata: true, requestId: true },
      orderBy: { createdAt: 'desc' },
    });
    assert(systemEvents.length >= 1, 'export SystemEvent must exist');
    const event = systemEvents[0];
    const serialized = JSON.stringify(event);
    assert(event.actorUserId === adminUserId, 'export audit actorUserId must be set');
    assert(serialized.includes('counts'), 'export audit must include section counts');
    assert(serialized.includes(privacyRequestId), 'export audit must include request id');
    assert(serialized.includes(customer.id), 'export audit must include customer id');
    for (const forbidden of [
      customer.email ?? '',
      customer.phone,
      customerSubject.name,
      customerRecord.notes,
      sensitivePrivacyText,
      requesterEmail,
    ].filter(Boolean)) {
      assert(!serialized.includes(forbidden), `export audit must not contain ${forbidden}`);
    }
    return 'Export audit contains IDs/counts only';
  });

  await check('PRV-017', 'Privacy requests', 'ADMIN creates action requests', '201 BLOCKING and ERASURE requests linked to customer', async () => {
    const block = await api<{ id: string; type: string; customerId: string | null }>(
      'POST',
      '/privacy-requests',
      {
        token: adminToken,
        body: {
          type: PrivacyRequestType.BLOCKING,
          requesterName: `Block Requester ${runId}`,
          requesterEmail: `${runId}-block-requester@example.com`,
          subjectName: `Block Subject ${runId}`,
          customerId: customer.id,
        },
      },
    );
    const erasure = await api<{ id: string; type: string; customerId: string | null }>(
      'POST',
      '/privacy-requests',
      {
        token: adminToken,
        body: {
          type: PrivacyRequestType.ERASURE,
          requesterName: `Erase Requester ${runId}`,
          requesterEmail: `${runId}-erase-requester@example.com`,
          subjectName: `Erase Subject ${runId}`,
          customerId: customer.id,
        },
      },
    );

    assertStatus(block.status, 201);
    assertStatus(erasure.status, 201);
    blockRequestId = required(block.json.data?.id, 'block request id');
    erasureRequestId = required(erasure.json.data?.id, 'erasure request id');
    entityIds.add(blockRequestId);
    entityIds.add(erasureRequestId);
    assert(block.json.data?.type === PrivacyRequestType.BLOCKING, 'block type must be BLOCKING');
    assert(erasure.json.data?.type === PrivacyRequestType.ERASURE, 'erasure type must be ERASURE');
    assert(block.json.data?.customerId === customer.id, 'block request must link customer');
    assert(erasure.json.data?.customerId === customer.id, 'erasure request must link customer');
    return 'Action requests created';
  });

  await check('PRV-018', 'Privacy requests', 'STAFF cannot execute privacy actions', '403 AUTH_ROLE_DENIED for block and anonymize', async () => {
    const block = await api('POST', `/privacy-requests/${blockRequestId}/block-customer`, {
      token: staffToken,
    });
    const anonymize = await api('POST', `/privacy-requests/${erasureRequestId}/anonymize-customer`, {
      token: staffToken,
    });

    assertError(block, 403, 'AUTH_ROLE_DENIED');
    assertError(anonymize, 403, 'AUTH_ROLE_DENIED');
    return 'STAFF cannot execute privacy actions';
  });

  await check('PRV-019', 'Privacy requests', 'Privacy actions require linked customerId', '400 PRIVACY_REQUEST_CUSTOMER_REQUIRED', async () => {
    const noCustomer = await api<{ id: string }>('POST', '/privacy-requests', {
      token: adminToken,
      body: {
        type: PrivacyRequestType.BLOCKING,
        requesterName: `Action No Customer ${runId}`,
        requesterEmail: `${runId}-action-no-customer@example.com`,
        subjectName: `Action No Customer Subject ${runId}`,
      },
    });
    assertStatus(noCustomer.status, 201);
    noCustomerActionRequestId = required(noCustomer.json.data?.id, 'action no customer request id');
    entityIds.add(noCustomerActionRequestId);

    const block = await api('POST', `/privacy-requests/${noCustomerActionRequestId}/block-customer`, {
      token: adminToken,
    });
    const anonymize = await api('POST', `/privacy-requests/${noCustomerActionRequestId}/anonymize-customer`, {
      token: adminToken,
    });

    assertError(block, 400, 'PRIVACY_REQUEST_CUSTOMER_REQUIRED');
    assertError(anonymize, 400, 'PRIVACY_REQUEST_CUSTOMER_REQUIRED');
    return 'Privacy action without customer rejected';
  });

  await check('PRV-020', 'Privacy requests', 'Missing privacy action request returns 404', '404 PRIVACY_REQUEST_NOT_FOUND', async () => {
    const block = await api('POST', `/privacy-requests/${runId}-missing/block-customer`, {
      token: adminToken,
    });
    const anonymize = await api('POST', `/privacy-requests/${runId}-missing/anonymize-customer`, {
      token: adminToken,
    });

    assertError(block, 404, 'PRIVACY_REQUEST_NOT_FOUND');
    assertError(anonymize, 404, 'PRIVACY_REQUEST_NOT_FOUND');
    return 'Missing privacy action request rejected';
  });

  await check('PRV-021', 'Privacy requests', 'ADMIN blocks customer from BLOCKING request', '200 and customer is BLOCKED without changing contact fields', async () => {
    const response = await api<{ id: string; customerId: string | null }>(
      'POST',
      `/privacy-requests/${blockRequestId}/block-customer`,
      { token: adminToken },
    );
    assertStatus(response.status, 200);
    assert(response.json.data?.id === blockRequestId, 'action must return source request');

    const updated = await prisma.tutor.findUnique({
      where: { id: customer.id },
      select: {
        firstName: true,
        lastName: true,
        phone: true,
        email: true,
        address: true,
        notes: true,
        privacyStatus: true,
        privacyBlockedAt: true,
        privacyBlockedById: true,
        privacyActionSourceRequestId: true,
      },
    });

    assert(updated?.privacyStatus === TutorPrivacyStatus.BLOCKED, 'customer must be BLOCKED');
    assert(Boolean(updated.privacyBlockedAt), 'privacyBlockedAt must be set');
    assert(updated.privacyBlockedById === adminUserId, 'privacyBlockedById must come from JWT');
    assert(updated.privacyActionSourceRequestId === blockRequestId, 'source request id must be set');
    assert(updated.firstName === customer.firstName, 'firstName must not change on block');
    assert(updated.lastName === customer.lastName, 'lastName must not change on block');
    assert(updated.phone === customer.phone, 'phone must not change on block');
    assert(updated.email === customer.email, 'email must not change on block');
    assert(updated.address === customer.address, 'address must not change on block');
    assert(updated.notes === customer.notes, 'notes must not change on block');
    return 'Customer blocked without modifying contact fields';
  });

  await check('PRV-022', 'Privacy requests', 'Double block returns clear error', '400 PRIVACY_REQUEST_CUSTOMER_ALREADY_BLOCKED', async () => {
    const response = await api('POST', `/privacy-requests/${blockRequestId}/block-customer`, {
      token: adminToken,
    });
    assertError(response, 400, 'PRIVACY_REQUEST_CUSTOMER_ALREADY_BLOCKED');
    return 'Double block rejected';
  });

  await check('PRV-023', 'Privacy requests', 'ADMIN anonymizes customer master record', '200, current PII minimized and historical records preserved', async () => {
    const beforeCounts = await countPrivacyCustomerHistory(customer.id, customerSubject.id);
    const response = await api<{ id: string; customerId: string | null }>(
      'POST',
      `/privacy-requests/${erasureRequestId}/anonymize-customer`,
      { token: adminToken },
    );
    assertStatus(response.status, 200);
    assert(response.json.data?.id === erasureRequestId, 'action must return source request');

    const [updated, publicCustomer, afterCounts] = await Promise.all([
      prisma.tutor.findUnique({
        where: { id: customer.id },
        select: {
          firstName: true,
          lastName: true,
          phone: true,
          email: true,
          address: true,
          notes: true,
          privacyStatus: true,
          privacyAnonymizedAt: true,
          privacyAnonymizedById: true,
          privacyActionSourceRequestId: true,
        },
      }),
      api<{
        firstName: string;
        lastName: string;
        phone: string;
        email: string | null;
        address: string | null;
        notes: string | null;
        privacyStatus: string;
      }>('GET', `/customers/${customer.id}`, { token: adminToken }),
      countPrivacyCustomerHistory(customer.id, customerSubject.id),
    ]);

    assertStatus(publicCustomer.status, 200);
    assert(updated?.privacyStatus === TutorPrivacyStatus.ANONYMIZED, 'customer must be ANONYMIZED');
    assert(Boolean(updated.privacyAnonymizedAt), 'privacyAnonymizedAt must be set');
    assert(updated.privacyAnonymizedById === adminUserId, 'privacyAnonymizedById must come from JWT');
    assert(updated.privacyActionSourceRequestId === erasureRequestId, 'source request id must be erasure request');
    assert(updated.firstName === 'Cliente', 'firstName must be neutral');
    assert(updated.lastName === 'Anonimizado', 'lastName must be neutral');
    assert(updated.email === null, 'email must be null');
    assert(updated.phone === 'Anonimizado', 'required phone must be neutral');
    assert(updated.address === null, 'address must be null');
    assert(updated.notes === null, 'notes must be null');
    assert(publicCustomer.json.data?.email === null, 'customer API must not expose old email');
    assert(publicCustomer.json.data?.phone === 'Anonimizado', 'customer API must not expose old phone');
    assert(publicCustomer.json.data?.address === null, 'customer API must not expose old address');
    assert(publicCustomer.json.data?.notes === null, 'customer API must not expose old notes');
    assert(publicCustomer.json.data?.privacyStatus === TutorPrivacyStatus.ANONYMIZED, 'customer API must expose privacy status');
    assert(JSON.stringify(beforeCounts) === JSON.stringify(afterCounts), 'historical counts must stay unchanged');
    return 'Customer master record anonymized and historical relations preserved';
  });

  await check('PRV-024', 'Privacy requests', 'Double anonymize and block after anonymize return clear errors', '400 already anonymized', async () => {
    const anonymize = await api('POST', `/privacy-requests/${erasureRequestId}/anonymize-customer`, {
      token: adminToken,
    });
    const block = await api('POST', `/privacy-requests/${blockRequestId}/block-customer`, {
      token: adminToken,
    });

    assertError(anonymize, 400, 'PRIVACY_REQUEST_CUSTOMER_ALREADY_ANONYMIZED');
    assertError(block, 400, 'PRIVACY_REQUEST_CUSTOMER_ALREADY_ANONYMIZED');
    return 'Repeated incompatible privacy actions rejected';
  });

  await check('PRV-025', 'Privacy requests', 'Privacy action audit metadata is minimized', 'SystemEvent stores action IDs/statuses without full PII or secrets', async () => {
    const systemEvents = await prisma.systemEvent.findMany({
      where: {
        entityType: 'PrivacyRequest',
        action: {
          in: [
            'privacy_request.customer_blocked',
            'privacy_request.customer_anonymized',
          ],
        },
        entityId: { in: [blockRequestId, erasureRequestId] },
      },
      select: { action: true, actorUserId: true, metadata: true },
      orderBy: { createdAt: 'asc' },
    });
    const serialized = JSON.stringify(systemEvents);
    assert(
      systemEvents.some((event) => event.action === 'privacy_request.customer_blocked'),
      'blocked audit must exist',
    );
    assert(
      systemEvents.some((event) => event.action === 'privacy_request.customer_anonymized'),
      'anonymized audit must exist',
    );
    assert(
      systemEvents.every((event) => event.actorUserId === adminUserId),
      'privacy action audit actor must be admin',
    );
    for (const requiredToken of [
      blockRequestId,
      erasureRequestId,
      customer.id,
      TutorPrivacyStatus.BLOCKED,
      TutorPrivacyStatus.ANONYMIZED,
    ]) {
      assert(serialized.includes(requiredToken), `audit must include ${requiredToken}`);
    }
    for (const forbidden of [
      customer.firstName,
      customer.lastName,
      customer.email ?? '',
      customer.phone,
      customer.address ?? '',
      customer.notes ?? '',
      customerRecord.notes,
      privacyPayment.reference ?? '',
      privacyPayment.notes ?? '',
      'passwordHash',
      'tokenHash',
      'jtiHash',
      'storageKey',
    ].filter(Boolean)) {
      assert(!serialized.includes(forbidden), `privacy action audit must not contain ${forbidden}`);
    }
    return 'Privacy action audit contains only safe metadata';
  });
}

async function countPrivacyCustomerHistory(
  customerId: string,
  subjectId: string,
): Promise<Record<string, number>> {
  const [
    subjects,
    bookings,
    subjectRecords,
    reminders,
    workSessions,
    quotes,
    sales,
    payments,
    cashSessions,
    cashMovements,
  ] = await Promise.all([
    prisma.pet.count({ where: { tutorId: customerId } }),
    prisma.appointment.count({ where: { petId: subjectId } }),
    prisma.clinicalRecord.count({ where: { petId: subjectId } }),
    prisma.reminder.count({ where: { petId: subjectId } }),
    prisma.workSession.count({ where: { tutorId: customerId } }),
    prisma.quote.count({ where: { tutorId: customerId } }),
    prisma.sale.count({ where: { tutorId: customerId } }),
    prisma.payment.count({ where: { sale: { tutorId: customerId } } }),
    prisma.cashSession.count({
      where: { payments: { some: { sale: { tutorId: customerId } } } },
    }),
    prisma.cashMovement.count({
      where: {
        cashSession: {
          payments: { some: { sale: { tutorId: customerId } } },
        },
      },
    }),
  ]);

  return {
    subjects,
    bookings,
    subjectRecords,
    reminders,
    workSessions,
    quotes,
    sales,
    payments,
    cashSessions,
    cashMovements,
  };
}

async function runPrivacyAndAuditTests(): Promise<void> {
  await check('AUD-001', 'Audit and privacy', 'Visible activity exists for business actions', 'Activity endpoints return actor and safe events', async () => {
    for (const entityType of [
      ActivityLogEntityType.CUSTOMER,
      ActivityLogEntityType.SUBJECT,
      ActivityLogEntityType.BOOKING,
      ActivityLogEntityType.SERVICE,
      ActivityLogEntityType.SUBJECT_RECORD,
      ActivityLogEntityType.REMINDER,
      ActivityLogEntityType.PRODUCT,
    ]) {
      const entityId = await findEntityIdForActivity(entityType);
      const response = await api<Array<{ actorUser?: { name?: string } }>>(
        'GET',
        `/activity/${entityType}/${entityId}`,
        { token: adminToken },
      );
      assertStatus(response.status, 200);
      assert((response.json.data?.length ?? 0) > 0, `${entityType} must have activity`);
    }
    return 'Six entity timelines contain visible activity';
  });

  await check('AUD-002', 'Audit and privacy', 'Audit metadata excludes sensitive content', 'No clinical/custom/prescription secret in SystemEvent or ActivityLog', async () => {
    const systemEvents = await prisma.systemEvent.findMany({
      where: {
        OR: [
          { requestId: { startsWith: runId } },
          { actorUserId: { in: [adminUserId, staffUserId] } },
        ],
      },
      select: { metadata: true, message: true },
    });
    const activities = await prisma.activityLog.findMany({
      where: { actorUserId: { in: [adminUserId, staffUserId] } },
      select: { metadata: true, title: true, description: true },
    });
    const serialized = JSON.stringify({ systemEvents, activities });
    for (const secret of [
      sensitiveClinicalText,
      sensitiveCustomValue,
      sensitivePrescriptionText,
      sensitiveCancellationReason,
      initialPassword,
      resetPassword,
    ]) {
      assert(!serialized.includes(secret), `audit must not contain ${secret}`);
    }
    assert(!serialized.includes('storageKey'), 'audit must not contain storageKey');
    assert(!serialized.includes('passwordHash'), 'audit must not contain passwordHash');
    return 'No sensitive test content found in audit/activity metadata';
  });

  await check('AUD-003', 'Audit and privacy', 'Database stores hashes instead of plaintext credentials', 'Argon2 passwordHash; no password/token/JWT plaintext columns', async () => {
    const user = await prisma.user.findUnique({ where: { id: adminUserId } });
    assert(user?.passwordHash.startsWith('$argon2id$') === true, 'password must use Argon2id');
    const schema = await readSchemaText();
    assert(!/\bpassword\s+String/.test(schema), 'schema must not have plaintext password column');
    assert(!/\btoken\s+String/.test(schema), 'schema must not have plaintext token column');
    assert(!/\bjti\s+String/.test(schema), 'schema must not have plaintext jti column');
    return 'Argon2id and hash-only credential models confirmed';
  });
}

async function runPasswordResetAndLogoutTests(): Promise<void> {
  await check('AUTH-005', 'Auth', 'Password reset request does not enumerate users', 'Existing and missing email return same message', async () => {
    const existing = await api<{ message: string; devResetToken?: string }>(
      'POST',
      '/auth/password-reset/request',
      { body: { email: `${runId}-admin@vetlite.local` } },
    );
    const missing = await api<{ message: string }>('POST', '/auth/password-reset/request', {
      body: { email: `${runId}-missing@vetlite.local` },
    });
    assertStatus(existing.status, 200);
    assertStatus(missing.status, 200);
    assert(existing.json.data?.message === missing.json.data?.message, 'responses must use same message');
    assert(Boolean(existing.json.data?.devResetToken), 'test environment must expose dev reset token');
    return 'Generic message matches for existing and missing email';
  });

  await check('AUTH-006', 'Auth', 'Password reset is single-use and changes login', 'Old password fails; new succeeds; token reuse fails', async () => {
    const request = await api<{ devResetToken?: string }>('POST', '/auth/password-reset/request', {
      body: { email: `${runId}-admin@vetlite.local` },
    });
    const token = required(request.json.data?.devResetToken, 'dev reset token');
    const confirmed = await api('POST', '/auth/password-reset/confirm', {
      body: { token, newPassword: resetPassword },
    });
    assertStatus(confirmed.status, 200);
    assertError(
      await api('POST', '/auth/login', {
        body: { email: `${runId}-admin@vetlite.local`, password: initialPassword },
      }),
      401,
      'AUTH_INVALID_CREDENTIALS',
    );
    const newLogin = await login(`${runId}-admin@vetlite.local`, resetPassword);
    adminToken = newLogin.accessToken;
    assertError(
      await api('POST', '/auth/password-reset/confirm', {
        body: { token, newPassword: initialPassword },
      }),
      401,
      'AUTH_PASSWORD_RESET_TOKEN_INVALID',
    );
    return 'Password changed and token reuse rejected';
  });

  await check('AUTH-007', 'Auth', 'Logout revokes current JWT', '200 logout then 401 AUTH_TOKEN_REVOKED', async () => {
    const tokenToRevoke = adminToken;
    assertStatus((await api('POST', '/auth/logout', { token: tokenToRevoke })).status, 200);
    assertError(await api('GET', '/tutors', { token: tokenToRevoke }), 401, 'AUTH_TOKEN_REVOKED');
    adminToken = (await login(`${runId}-admin@vetlite.local`, resetPassword)).accessToken;
    return 'JWT revoked and rejected after logout';
  });
}

async function runRateLimitTest(): Promise<void> {
  await check('AUTH-008', 'Auth', 'Rate limit blocks repeated failed login', 'Attempts 1-5 return 401; attempt 6 returns 429 with Retry-After', async () => {
    const email = `${runId}-rate-limit@vetlite.local`;
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const response = await api('POST', '/auth/login', {
        body: { email, password: 'wrong-password' },
      });
      assertError(response, 401, 'AUTH_INVALID_CREDENTIALS');
    }
    const blocked = await api('POST', '/auth/login', {
      body: { email, password: 'wrong-password' },
    });
    assertError(blocked, 429, 'RATE_LIMIT_EXCEEDED');
    assert(Boolean(blocked.headers.get('retry-after')), 'Retry-After header must be present');
    return 'Attempt 6 blocked with 429 and Retry-After';
  });
}

async function cleanupQaData(): Promise<void> {
  try {
    const attachmentWhere: Prisma.AttachmentWhereInput = {
      OR: [
        { entityId: { in: [...entityIds, ...createdDocumentIds, ...createdTemplateIds] } },
        { fileName: { contains: runId } },
      ],
    };
    const attachments = await prisma.attachment.findMany({
      where: attachmentWhere,
      select: { id: true, storageKey: true },
    });
    for (const attachment of attachments) {
      try {
        await unlink(path.resolve(process.cwd(), 'uploads', ...attachment.storageKey.split('/')));
      } catch {
        // Missing files are already clean.
      }
    }

    const terminalWorkSessionIds = (
      await prisma.workSession.findMany({
        where: {
          id: { in: [...entityIds] },
          status: {
            in: [WorkSessionStatus.COMPLETED, WorkSessionStatus.CANCELLED],
          },
        },
        select: { id: true },
      })
    ).map((workSession) => workSession.id);

    if (terminalWorkSessionIds.length > 0) {
      // The application trigger intentionally protects terminal history. The
      // isolated QA transaction removes only this run's records and restores
      // the trigger before committing.
      await prisma.$transaction(async (transaction) => {
        const terminalSales = await transaction.sale.findMany({
          where: { workSessionId: { in: terminalWorkSessionIds } },
          select: { id: true },
        });
        const terminalSaleIds = terminalSales.map((sale) => sale.id);
        if (terminalSaleIds.length > 0) {
          await transaction.payment.deleteMany({
            where: { saleId: { in: terminalSaleIds } },
          });
          await transaction.saleItem.deleteMany({
            where: { saleId: { in: terminalSaleIds } },
          });
          await transaction.sale.deleteMany({
            where: { id: { in: terminalSaleIds } },
          });
        }
        await transaction.reminder.deleteMany({
          where: { workSessionId: { in: terminalWorkSessionIds } },
        });
        await transaction.$executeRawUnsafe(
          'ALTER TABLE "ClinicalRecord" DISABLE TRIGGER "ClinicalRecord_enforce_work_session_integrity"',
        );
        await transaction.clinicalRecord.deleteMany({
          where: { workSessionId: { in: terminalWorkSessionIds } },
        });
        await transaction.$executeRawUnsafe(
          'ALTER TABLE "ClinicalRecord" ENABLE TRIGGER "ClinicalRecord_enforce_work_session_integrity"',
        );
        await transaction.$executeRawUnsafe(
          'ALTER TABLE "WorkSessionService" DISABLE TRIGGER "WorkSessionService_require_in_progress"',
        );
        await transaction.$executeRawUnsafe(
          'ALTER TABLE "WorkSessionProduct" DISABLE TRIGGER "WorkSessionProduct_require_in_progress"',
        );
        await transaction.workSessionService.deleteMany({
          where: { workSessionId: { in: terminalWorkSessionIds } },
        });
        await transaction.workSessionProduct.deleteMany({
          where: { workSessionId: { in: terminalWorkSessionIds } },
        });
        await transaction.$executeRawUnsafe(
          'ALTER TABLE "WorkSession" DISABLE TRIGGER "WorkSession_protect_completed"',
        );
        await transaction.workSession.deleteMany({
          where: { id: { in: terminalWorkSessionIds } },
        });
        await transaction.$executeRawUnsafe(
          'ALTER TABLE "WorkSession" ENABLE TRIGGER "WorkSession_protect_completed"',
        );
        await transaction.$executeRawUnsafe(
          'ALTER TABLE "WorkSessionService" ENABLE TRIGGER "WorkSessionService_require_in_progress"',
        );
        await transaction.$executeRawUnsafe(
          'ALTER TABLE "WorkSessionProduct" ENABLE TRIGGER "WorkSessionProduct_require_in_progress"',
        );
      });
    }

    await prisma.$transaction([
      prisma.activityLog.deleteMany({
        where: {
          OR: [
            { actorUserId: { in: [adminUserId, staffUserId].filter(Boolean) } },
            { entityId: { in: [...entityIds] } },
          ],
        },
      }),
      prisma.systemEvent.deleteMany({
        where: {
          OR: [
            { requestId: { startsWith: runId } },
            { actorUserId: { in: [adminUserId, staffUserId].filter(Boolean) } },
          ],
        },
      }),
      prisma.notification.deleteMany({
        where: {
          OR: [
            { id: { in: [...entityIds] } },
            { relatedEntityId: { in: [...entityIds] } },
            { recipientUserId: { in: [adminUserId, staffUserId].filter(Boolean) } },
            { dedupeKey: { startsWith: runId } },
          ],
        },
      }),
      prisma.tutor.updateMany({
        where: { id: { in: [...entityIds] } },
        data: {
          privacyBlockedById: null,
          privacyAnonymizedById: null,
          privacyActionSourceRequestId: null,
        },
      }),
      prisma.privacyRequest.deleteMany({
        where: {
          OR: [
            { id: { in: [...entityIds] } },
            { customerId: { in: [...entityIds] } },
            { createdById: { in: [adminUserId, staffUserId].filter(Boolean) } },
            { resolvedById: { in: [adminUserId, staffUserId].filter(Boolean) } },
          ],
        },
      }),
      prisma.attachment.deleteMany({ where: attachmentWhere }),
      prisma.generatedDocument.deleteMany({ where: { id: { in: [...createdDocumentIds] } } }),
      prisma.documentTemplate.deleteMany({ where: { id: { in: [...createdTemplateIds] } } }),
      prisma.payment.deleteMany({
        where: {
          OR: [
            { id: { in: [...entityIds] } },
            { saleId: { in: [...entityIds] } },
            { receivedById: { in: [adminUserId, staffUserId].filter(Boolean) } },
            { voidedById: { in: [adminUserId, staffUserId].filter(Boolean) } },
          ],
        },
      }),
      prisma.cashMovement.deleteMany({
        where: {
          OR: [
            { id: { in: [...entityIds] } },
            { cashSessionId: { in: [...entityIds] } },
            { createdById: { in: [adminUserId, staffUserId].filter(Boolean) } },
            { voidedById: { in: [adminUserId, staffUserId].filter(Boolean) } },
          ],
        },
      }),
      prisma.cashSession.deleteMany({
        where: {
          OR: [
            { id: { in: [...entityIds] } },
            { openedById: { in: [adminUserId, staffUserId].filter(Boolean) } },
            { closedById: { in: [adminUserId, staffUserId].filter(Boolean) } },
          ],
        },
      }),
      prisma.saleItem.deleteMany({
        where: {
          OR: [
            { id: { in: [...entityIds] } },
            { saleId: { in: [...entityIds] } },
            { productId: { in: [...entityIds] } },
            { serviceId: { in: [...entityIds] } },
            { quoteItemId: { in: [...entityIds] } },
            { sourceId: { in: [...entityIds] } },
          ],
        },
      }),
      prisma.sale.deleteMany({
        where: {
          OR: [
            { id: { in: [...entityIds] } },
            { quoteId: { in: [...entityIds] } },
            { workSessionId: { in: [...entityIds] } },
            { tutorId: { in: [...entityIds] } },
            { petId: { in: [...entityIds] } },
          ],
        },
      }),
      prisma.quoteItem.deleteMany({
        where: {
          OR: [
            { quoteId: { in: [...entityIds] } },
            { productId: { in: [...entityIds] } },
            { serviceId: { in: [...entityIds] } },
          ],
        },
      }),
      prisma.quote.deleteMany({ where: { id: { in: [...entityIds] } } }),
      prisma.customFieldValue.deleteMany({
        where: { entityId: { in: [...entityIds] } },
      }),
      prisma.customFieldDefinition.deleteMany({
        where: { key: { startsWith: runId.replace(/-/g, '_') } },
      }),
      prisma.reminder.deleteMany({ where: { id: { in: [...entityIds] } } }),
      prisma.clinicalRecord.deleteMany({ where: { id: { in: [...entityIds] } } }),
      prisma.workSessionService.deleteMany({
        where: { workSessionId: { in: [...entityIds] } },
      }),
      prisma.workSessionProduct.deleteMany({
        where: {
          OR: [
            { id: { in: [...entityIds] } },
            { workSessionId: { in: [...entityIds] } },
            { productId: { in: [...entityIds] } },
          ],
        },
      }),
      prisma.workSession.deleteMany({ where: { id: { in: [...entityIds] } } }),
      prisma.inventoryMovement.deleteMany({
        where: {
          OR: [
            { id: { in: [...entityIds] } },
            { productId: { in: [...entityIds] } },
            { supplierId: { in: [...entityIds] } },
          ],
        },
      }),
      prisma.product.deleteMany({ where: { id: { in: [...entityIds] } } }),
      prisma.supplier.deleteMany({ where: { id: { in: [...entityIds] } } }),
      prisma.productCategory.deleteMany({ where: { id: { in: [...entityIds] } } }),
      prisma.appointment.deleteMany({ where: { id: { in: [...entityIds] } } }),
      prisma.pet.deleteMany({ where: { id: { in: [...entityIds] } } }),
      prisma.service.deleteMany({ where: { id: { in: [...entityIds] } } }),
      prisma.tutor.deleteMany({ where: { id: { in: [...entityIds] } } }),
      prisma.passwordResetToken.deleteMany({
        where: {
          userId: {
            in: [adminUserId, staffUserId, managedUserId].filter(Boolean),
          },
        },
      }),
      prisma.authRevokedToken.deleteMany({
        where: {
          userId: {
            in: [adminUserId, staffUserId, managedUserId].filter(Boolean),
          },
        },
      }),
    ]);

    if (originalBusinessSettings) {
      const {
        id,
        createdAt,
        updatedAt,
        ...settings
      } = originalBusinessSettings;
      await prisma.businessSettings.update({
        where: { id },
        data: {
          ...settings,
          privacySettings: settings.privacySettings as Prisma.InputJsonValue,
        },
      });
    }

    await prisma.user.deleteMany({
      where: {
        id: {
          in: [
            adminUserId,
            staffUserId,
            inactiveUserId,
            managedUserId,
          ].filter(Boolean),
        },
      },
    });
  } catch (error) {
    console.error('QA cleanup failed:', error);
    process.exitCode = 1;
  }
}

async function api<T = unknown>(
  method: string,
  route: string,
  options: RequestOptions = {},
): Promise<{
  status: number;
  headers: Headers;
  json: ApiResponse<T>;
}> {
  const headers = new Headers({
    accept: 'application/json',
    'x-request-id': `${runId}-${++requestSequence}`,
  });
  if (options.token) {
    headers.set('authorization', `Bearer ${options.token}`);
  }
  if (options.body !== undefined) {
    headers.set('content-type', 'application/json');
  }

  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers,
    body:
      options.form ??
      (options.body === undefined ? undefined : JSON.stringify(options.body)),
  });
  const text = await response.text();
  let json: ApiResponse<T> = {};
  if (text) {
    try {
      json = JSON.parse(text) as ApiResponse<T>;
    } catch {
      throw new Error(`${method} ${route} returned non-JSON: ${text.slice(0, 200)}`);
    }
  }
  return { status: response.status, headers: response.headers, json };
}

async function rawApi(
  method: string,
  route: string,
  options: RequestOptions = {},
): Promise<{ status: number; headers: Headers; bytes: Buffer }> {
  const headers = new Headers({
    'x-request-id': `${runId}-${++requestSequence}`,
  });
  if (options.token) {
    headers.set('authorization', `Bearer ${options.token}`);
  }
  const response = await fetch(`${baseUrl}${route}`, { method, headers });
  return {
    status: response.status,
    headers: response.headers,
    bytes: Buffer.from(await response.arrayBuffer()),
  };
}

async function login(
  email: string,
  password: string,
): Promise<{ accessToken: string; user: { role: string } }> {
  const response = await api<{ accessToken: string; user: { role: string } }>(
    'POST',
    '/auth/login',
    { body: { email, password } },
  );
  assertStatus(response.status, 200);
  return required(response.json.data, 'login data');
}

function fileForm(buffer: Buffer, name: string, type: string): FormData {
  const form = new FormData();
  form.append('file', new Blob([Uint8Array.from(buffer)], { type }), name);
  return form;
}

function attachmentForm(
  buffer: Buffer,
  name: string,
  type: string,
  category: string,
): FormData {
  const form = fileForm(buffer, name, type);
  form.append('category', category);
  return form;
}

async function check(
  id: string,
  module: string,
  title: string,
  expected: string,
  action: () => Promise<string>,
): Promise<void> {
  const startedAt = Date.now();
  try {
    const actual = await action();
    results.push({
      id,
      module,
      title,
      expected,
      actual,
      status: 'PASSED',
      durationMs: Date.now() - startedAt,
    });
    console.log(`PASS ${id} ${title}`);
  } catch (error) {
    const actual = error instanceof Error ? error.message : String(error);
    results.push({
      id,
      module,
      title,
      expected,
      actual,
      status: 'FAILED',
      durationMs: Date.now() - startedAt,
    });
    console.error(`FAIL ${id} ${title}: ${actual}`);
  }
}

async function checkData<T>(
  id: string,
  module: string,
  title: string,
  expected: string,
  action: () => Promise<{ actual: string; data: T }>,
): Promise<T> {
  let captured: T | undefined;
  await check(id, module, title, expected, async () => {
    const result = await action();
    captured = result.data;
    return result.actual;
  });
  if (!captured) {
    throw new Error(`${id} failed and dependent tests cannot continue.`);
  }
  return captured;
}

async function assertRejected(
  action: () => Promise<unknown>,
  message: string,
): Promise<void> {
  let rejected = false;
  try {
    await action();
  } catch {
    rejected = true;
  }
  assert(rejected, message);
}

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function assertStatus(actual: number, expected: number): void {
  assert(actual === expected, `Expected HTTP ${expected}, received ${actual}.`);
}

function assertError(
  response: { status: number; json: ApiResponse },
  expectedStatus: number,
  expectedCode: string,
): void {
  assertStatus(response.status, expectedStatus);
  assert(
    response.json.error?.code === expectedCode,
    `Expected ${expectedCode}, received ${response.json.error?.code ?? 'no error code'}.`,
  );
}

function required<T>(value: T | null | undefined, label: string): T {
  if (value === null || value === undefined || value === '') {
    throw new Error(`${label} is required.`);
  }
  return value;
}

async function findEntityIdForActivity(
  entityType: ActivityLogEntityType,
): Promise<string> {
  const activity = await prisma.activityLog.findFirst({
    where: {
      entityType,
      actorUserId: adminUserId,
    },
    select: { entityId: true },
  });
  return required(activity?.entityId, `${entityType} activity entity id`);
}

async function getProductStockAndMovementCount(productId: string): Promise<{
  currentStock: string;
  movementCount: number;
}> {
  const [product, movementCount] = await Promise.all([
    prisma.product.findUnique({
      where: { id: productId },
      select: { currentStock: true },
    }),
    prisma.inventoryMovement.count({
      where: { productId },
    }),
  ]);

  return {
    currentStock: required(product?.currentStock, 'product current stock').toFixed(3),
    movementCount,
  };
}

async function readSchemaText(): Promise<string> {
  const { readFile } = await import('fs/promises');
  return readFile(path.resolve(process.cwd(), 'prisma', 'schema.prisma'), 'utf8');
}

async function writeReport(): Promise<void> {
  const reportDir = path.resolve(process.cwd(), 'test-results');
  await mkdir(reportDir, { recursive: true });
  await writeFile(
    path.join(reportDir, 'latest-regression.json'),
    JSON.stringify(
      {
        runId,
        generatedAt: new Date().toISOString(),
        total: results.length,
        passed: results.filter((result) => result.status === 'PASSED').length,
        failed: results.filter((result) => result.status === 'FAILED').length,
        results,
      },
      null,
      2,
    ),
    'utf8',
  );
}

function printSummary(): void {
  const passed = results.filter((result) => result.status === 'PASSED').length;
  const failed = results.filter((result) => result.status === 'FAILED').length;
  console.log(`\nRegression summary: ${passed}/${results.length} passed, ${failed} failed.`);
  console.log('Detailed report: backend/test-results/latest-regression.json');
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
