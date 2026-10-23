import { expect, test, type Request } from '@playwright/test';
import { fakeTimestamp, mockApi } from './support/mock-api';

// Card 14: create forms must not preselect the first record. The API is fully
// mocked with fictitious data, so no backend or real accounts are needed.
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
  createdAt: fakeTimestamp,
  updatedAt: fakeTimestamp,
};

test.describe('formularios sin preseleccion', () => {
  test('crear mascota sin tutor muestra el error y no llama a la API', async ({ page }) => {
    const writes: Request[] = [];
    await mockApi(
      page,
      (path) => (path.startsWith('/tutors') ? [fakeTutor] : undefined),
      writes,
    );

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
