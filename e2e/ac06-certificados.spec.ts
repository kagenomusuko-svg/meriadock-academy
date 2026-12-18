import { test, expect } from './fixtures';

/**
 * Fase 06, ampliación correctiva 01, apartado IV (V-06 y V-11): criterio
 * único de la duración académica en las tres vistas de certificación.
 *
 * - Duración válida registrada → la cifra correspondiente.
 * - Duración ausente, nula, cero o inválida → sin mención a las horas.
 * - Nunca una cifra sustitutiva (120 horas u otra).
 *
 * Certificados ficticios del simulador (DURACIONES_DE_PRUEBA,
 * e2e/mock-supabase.mjs).
 */
const CASOS: Array<{ token: string; caso: string; cifra: string | null }> = [
  { token: 'd0000000000000000000000000000001', caso: 'presente (40)', cifra: '40' },
  { token: 'd0000000000000000000000000000007', caso: 'presente con decimales (7.5)', cifra: '7.5' },
  { token: 'd0000000000000000000000000000008', caso: 'presente como texto numérico («36»)', cifra: '36' },
  { token: 'd0000000000000000000000000000002', caso: 'nula', cifra: null },
  { token: 'd0000000000000000000000000000003', caso: 'ausente', cifra: null },
  { token: 'd0000000000000000000000000000004', caso: 'cero', cifra: null },
  { token: 'd0000000000000000000000000000005', caso: 'negativa (inválida)', cifra: null },
  { token: 'd0000000000000000000000000000006', caso: 'texto no numérico («doce», inválida)', cifra: null },
  { token: 'd0000000000000000000000000000009', caso: '«NaN» (inválida)', cifra: null },
];

test.describe('AC06-IV · duración académica en las tres vistas del certificado', () => {
  for (const { token, caso, cifra } of CASOS) {
    test(`duración ${caso}`, async ({ page }) => {
      // 1. Documento del certificado.
      await page.goto(`certificado/${token}`);
      const documento = page.locator('.certificate-shell');
      await expect(documento).toBeVisible();
      const texto = await documento.innerText();
      expect(texto).not.toMatch(/\b120 horas\b/);
      expect(texto).toContain('PROGRAMA DE PRUEBA en línea');
      if (cifra) {
        expect(texto).toMatch(new RegExp(`carga académica de\\s+${cifra.replace('.', '\\.')} horas`));
      } else {
        expect(texto).not.toMatch(/horas|carga académica/i);
      }

      // 2. Consulta general y 3. verificación mediante token: la misma regla.
      for (const ruta of [`verificar-certificado/${token}`, `verificar/${token}`]) {
        await page.goto(ruta);
        const main = page.locator('main');
        await expect(main).toContainText('PROGRAMA DE PRUEBA');
        const filas = main.getByText('Carga académica', { exact: true });
        if (cifra) {
          await expect(filas).toHaveCount(1);
          await expect(main).toContainText(`${cifra} horas`);
        } else {
          await expect(filas).toHaveCount(0);
          await expect(main).not.toContainText(/horas/);
        }
      }
    });
  }

  test('sin duración, el documento conserva la hoja carta en impresión', async ({ page }) => {
    await page.goto('certificado/d0000000000000000000000000000002');
    await page.emulateMedia({ media: 'print' });
    const hoja = await page.locator('.certificate-shell').boundingBox();
    expect(hoja).not.toBeNull();
    expect(Math.round(hoja!.width)).toBe(816);
    expect(hoja!.height).toBeLessThanOrEqual(1056);
  });
});
