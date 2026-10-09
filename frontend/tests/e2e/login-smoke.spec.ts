import { expect, test } from '@playwright/test';

test.describe('acceso sin sesion', () => {
  test('redirige al login y expone controles accesibles', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveURL(/\/login$/);
    await expect(page).toHaveTitle('Acceso | VetLite');
    await expect(
      page.getByRole('heading', { name: 'Acceso operativo' }),
    ).toBeVisible();
    await expect(page.getByLabel('Email')).toHaveValue('admin@vetlite.local');
    await expect(page.getByLabel('Password')).toBeEditable();
    await expect(
      page.getByRole('button', { name: 'Entrar al panel' }),
    ).toBeEnabled();
  });

  test('valida credenciales incompletas sin llamar a la API', async ({ page }) => {
    await page.goto('/login');
    const email = page.getByLabel('Email');
    await email.fill('email-invalido');
    await page.getByRole('button', { name: 'Entrar al panel' }).click();

    expect(
      await email.evaluate(
        (element) => (element as HTMLInputElement).validity.typeMismatch,
      ),
    ).toBe(true);

    await email.fill('admin@vetlite.local');
    await page.getByRole('button', { name: 'Entrar al panel' }).click();
    await expect(page.getByText('Ingresa la password.')).toBeVisible();
  });
});
