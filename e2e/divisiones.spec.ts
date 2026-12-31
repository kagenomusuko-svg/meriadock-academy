import { expect, test } from './fixtures';

test('de la portada a una división: cursos, diplomados y talleres', async ({ page, request }) => {
  await page.goto('');
  await page.getByRole('link', { name: 'Ciencias Económicas y Empresariales' }).click();
  await expect(page).toHaveURL(/\/divisiones\/ciencias-economicas-y-empresariales$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Ciencias Económicas y Empresariales');
  for (const nombre of ['Cursos', 'Diplomados', 'Talleres']) await expect(page.getByRole('img', { name: nombre, exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  expect((await request.get('divisiones/no-existe')).status()).toBe(404);
});
