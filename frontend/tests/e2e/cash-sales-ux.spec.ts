import { expect, test, type Request } from '@playwright/test';
import {
  cashier,
  openReport,
  openSession,
  pendingSale,
  pendingSaleDetail,
} from './support/cash-sales-fixtures';
import { mockApi } from './support/mock-api';

// Card 15: cash shows names and the computed expected cash, CLP counts are
// whole pesos, and confirming a sale asks first. Fictitious data only.
test.describe('caja y ventas', () => {
  test('caja abierta muestra nombres, esperado calculado y arqueo en pesos enteros', async ({ page }) => {
    await mockApi(page, (path) => {
      if (path === '/cash-sessions/current') return openSession;
      if (path === '/cash-sessions') return [openSession];
      if (path === `/cash-sessions/${openSession.id}/report`) return openReport;
      if (path.startsWith('/users/professionals')) return [cashier];
      return undefined;
    });

    await page.goto('/cash-register');
    const summary = page.getByRole('region', { name: 'Caja actual' });
    await expect(summary.getByText('Cajera Ficticia')).toBeVisible();
    await expect(summary.getByText('$617')).toBeVisible();
    await expect(page.getByText(cashier.id)).toHaveCount(0);

    await page.getByRole('button', { name: 'Cerrar caja' }).click();
    await expect(page.getByLabel('Efectivo contado')).toHaveValue('617');
  });

  test('confirmar una venta pide confirmacion y cancelar no la confirma', async ({ page }) => {
    const writes: Request[] = [];
    await mockApi(
      page,
      (path) => {
        if (path === '/sales') return [pendingSale];
        if (path === `/sales/${pendingSale.id}`) return pendingSaleDetail;
        return undefined;
      },
      writes,
    );

    await page.goto('/sales');
    await page.getByRole('button', { name: 'Confirmar', exact: true }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText(/descontara stock de 1 producto/)).toBeVisible();
    await dialog.getByRole('button', { name: 'Volver' }).click();

    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(writes).toHaveLength(0);
  });
});
