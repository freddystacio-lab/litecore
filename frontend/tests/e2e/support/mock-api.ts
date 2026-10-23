import type { Page, Request } from '@playwright/test';

// Shared helpers for e2e tests that run without a backend: a fake ADMIN
// session in localStorage and a mocked API that only returns fictitious data.
export const fakeTimestamp = '2026-10-01T12:00:00.000Z';

export const fakeSession = {
  accessToken: 'e2e-fake-token',
  tokenType: 'Bearer',
  expiresIn: '1h',
  user: {
    id: 'e2e-admin',
    name: 'Admin E2E',
    email: 'admin-e2e@example.test',
    role: 'ADMIN',
    lastLoginAt: null,
  },
};

export const fakeSettings = {
  id: 'default',
  businessName: 'Veterinaria E2E',
  contact: { email: null, phone: null, address: null },
  localization: { currencyCode: 'CLP', timeZone: 'America/Santiago' },
  branding: { logoUrl: null, primaryColor: null, secondaryColor: null },
  labels: {
    tutor: 'Tutor',
    pet: 'Mascota',
    appointment: 'Cita',
    service: 'Servicio',
    clinicalRecord: 'Ficha clinica',
    reminder: 'Recordatorio',
  },
  modules: {
    agenda: true,
    inventory: true,
    reports: true,
    customFields: false,
    documents: true,
    quotes: true,
    sales: true,
  },
  security: {
    twoFactorRequired: false,
    captchaRequired: false,
    unsupportedConfiguredFeatures: [],
  },
  privacySettings: {
    activePurposes: [],
    communicationChannels: [],
    externalProviders: [],
    privacyContactEmail: null,
    retentionSummary: null,
    policyVersion: null,
    policyLastUpdatedAt: null,
    rightsRequestInstructions: null,
  },
  createdAt: fakeTimestamp,
  updatedAt: fakeTimestamp,
};

/**
 * Mocks every API call. `resolve(path)` returns the `data` for a GET path, or
 * undefined to fall back to `[]`. Non-GET requests are recorded in `writes`
 * and rejected, so a test can assert that nothing was sent.
 */
export async function mockApi(
  page: Page,
  resolve: (path: string) => unknown,
  writes: Request[] = [],
) {
  await page.addInitScript((session) => {
    window.localStorage.setItem('vetlite.auth.v1', JSON.stringify(session));
  }, fakeSession);

  await page.route(
    (url) => url.port !== '4173',
    async (route) => {
      const request = route.request();
      if (!['fetch', 'xhr'].includes(request.resourceType())) {
        return route.continue();
      }

      if (request.method() !== 'GET') {
        writes.push(request);
        return route.fulfill({
          status: 500,
          json: {
            success: false,
            error: { code: 'E2E_UNEXPECTED_WRITE', message: 'Unexpected write.' },
          },
        });
      }

      const path = new URL(request.url()).pathname;
      const data = path.startsWith('/business-settings')
        ? fakeSettings
        : (resolve(path) ?? []);
      return route.fulfill({ status: 200, json: { success: true, data, meta: {} } });
    },
  );
}
