import { expect, test } from '@playwright/test';

/**
 * Fase 06, INC-01. `verify_certificate` señala un token inexistente con la
 * excepción P0001 (contrato comprobado en producción). Las tres vistas deben
 * distinguir «no existe» de «no se pudo consultar» (O-03-04).
 */
const INEXISTENTE = '0'.repeat(32);
const FALLO = 'f0000000000000000000000000000500';

test.describe('INC-01 · verificación de certificados: inexistente frente a fallo de consulta', () => {
  test('token inexistente (P0001): las tres vistas lo presentan como inexistente', async ({ page }) => {
    await page.goto(`verificar/${INEXISTENTE}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Certificado no válido' })).toBeVisible();

    await page.goto(`verificar-certificado/${INEXISTENTE}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Certificado no verificable' })).toBeVisible();

    const r = await page.goto(`certificado/${INEXISTENTE}`);
    expect(r?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1, name: 'Página no encontrada' })).toBeVisible();
    await expect(page.getByText('No se pudo consultar el certificado')).toHaveCount(0);
  });

  test('fallo de la consulta: ninguna vista lo presenta como certificado no válido', async ({ page }) => {
    for (const ruta of [`verificar/${FALLO}`, `verificar-certificado/${FALLO}`]) {
      await page.goto(ruta);
      await expect(page.getByRole('heading', { level: 1, name: 'No se pudo verificar el certificado' })).toBeVisible();
      await expect(page.getByText('Consulta no disponible')).toBeVisible();
      await expect(page.getByText(/no válido|no verificable/i)).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible();
    }
    const r = await page.goto(`certificado/${FALLO}`);
    expect(r?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: 'No se pudo consultar el certificado' })).toBeVisible();
  });
});
