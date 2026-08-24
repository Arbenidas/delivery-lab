import { expect, test } from '@playwright/test';

test('la teoría, los comandos y las fuentes funcionan sin JavaScript', async ({ page }) => {
  await page.goto('/lecciones/operar-con-seguridad-laboratorio/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('code').filter({ hasText: 'git --version' }).first()).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Documentación oficial de Git', exact: true }),
  ).toBeVisible();
  await page.goto('/ruta/');
  await expect(page.getByRole('link', { name: 'Abrir módulo' }).first()).toBeVisible();
});
