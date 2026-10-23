import { expect, test, type Page, type Request } from '@playwright/test';

// Card 14: create forms must not preselect the first record. The API is fully
// mocked with fictitious data, so no backend or real accounts are needed.
const fakeSession = {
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

const fakeTutor = {
  id: 'e2e-tutor-1',
  firstName: 'Tutor',
  lastName: 'Ficticio',
  phone: '+56900000000',
  email: 'tutor-e2e@example.test',
  address: null,
  notes: null,
  privacyStatus: 'ACTIVE',
  privacyBlockedAt: null,
  privacyBlockedById: null,
  privacyAnonymizedAt: null,
  privacyAnonymizedById: null,
  privacyActionSourceRequestId: null,
  createdAt: '2026-10-01T12:00:00.000Z',
  updatedAt: '2026-10-01T12:00:00.000Z',
};

const fakeSettings = {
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
  createdAt: '2026-10-01T12:00:00.000Z',
  updatedAt: '2026-10-01T12:00:00.000Z',
};

async function mockApi(page: Page, writes: Request[]) {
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
          json: { success: false, error: { code: 'E2E_UNEXPECTED_WRITE', message: 'Unexpected write.' } },
        });
      }

      const path = new URL(request.url()).pathname;
      const data = path.startsWith('/business-settings')
        ? fakeSettings
        : path.startsWith('/tutors')
          ? [fakeTutor]
          : [];
      return route.fulfill({ status: 200, json: { success: true, data, meta: {} } });
    },
  );
}

test.describe('formularios sin preseleccion', () => {
  test('crear mascota sin tutor muestra el error y no llama a la API', async ({ page }) => {
    const writes: Request[] = [];
    await mockApi(page, writes);

    await page.goto('/pets');
    await page.getByRole('button', { name: /Crear mascota/i }).click();

    const tutor = page.getByLabel('Tutor', { exact: true });
    await expect(tutor).toHaveValue('');
    await expect(tutor.locator('option', { hasText: 'Tutor Ficticio' })).toHaveCount(1);

    await page.getByLabel('Nombre').fill('Mascota E2E');
    await page.getByLabel('Especie').fill('Perro');
    await page.getByRole('button', { name: 'Guardar' }).click();

    await expect(page.getByText('Selecciona un tutor.')).toBeVisible();
    expect(writes).toHaveLength(0);
  });
});
