import { test, expect } from './fixtures';

/**
 * P-02 (D-15): el enlace de recuperación de contraseña del acceso debe
 * respetar el basePath /academia. Antes de la corrección apuntaba a
 * /forgot-password en la raíz del dominio.
 */
test('P-02: el enlace de recuperación respeta /academia', async ({ page }) => {
  await page.goto('login');
  const enlace = page.getByRole('link', { name: /Recup[eé]ra(la aquí|r contraseña)/ });
  await expect(enlace).toHaveAttribute('href', '/academia/forgot-password');
  await enlace.click();
  await page.waitForURL(/\/academia\/forgot-password$/);
  await expect(page.getByRole('heading', { name: /Recuperar contraseña/ })).toBeVisible();
});
