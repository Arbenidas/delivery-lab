import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('recorre onboarding, ruta y primera lección', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Preparar laboratorio' }).click();
  await expect(page.getByRole('heading', { name: /Prepara una terminal/ })).toBeVisible();
  await page.goto('/ruta/');
  await page.getByRole('link', { name: 'Abrir módulo' }).first().click();
  await page.getByRole('link', { name: 'Abrir lección' }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
test('el código es legible en móvil sin desbordar la página', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/inicio/');
  const pre = page.locator('pre').first();
  await expect(pre).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
  expect(await pre.evaluate((element) => element.scrollWidth >= element.clientWidth)).toBe(true);
});
test('simuladores exponen alternativa textual', async ({ page }) => {
  await page.goto('/simuladores/');
  await page.getByRole('button', { name: 'Commit en rama actual' }).click();
  await expect(page.getByText(/c2 en main/)).toBeVisible();
});
test('la portada no tiene violaciones axe', async ({ page }) => {
  await page.goto('/');
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test('la lección del Ciclo de Contraste no tiene violaciones axe', async ({ page }) => {
  await page.goto('/lecciones/working-tree-index-y-commit-modelo/');
  await expect(page.getByRole('button', { name: /Revelar el contraste/ })).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test('busca contenido generado con Pagefind', async ({ page }) => {
  await page.goto('/buscar/');
  await page.getByRole('searchbox').fill('HEAD');
  await expect(page.locator('[data-search-results] a').first()).toBeVisible();
});

test('publica el starter y conserva enlaces profundos y 404', async ({ page, request }) => {
  const starter = await request.get('/downloads/delivery-lab-starter.zip');
  expect(starter.ok()).toBe(true);
  expect((await starter.body()).subarray(0, 2).toString()).toBe('PK');

  await page.goto('/ruta/refs-head-y-ramas/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('HEAD');

  const response = await page.goto('/esta-ruta-no-existe/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Esta referencia no apunta');
});
