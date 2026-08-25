import { expect, test } from '@playwright/test';

const lesson = '/lecciones/operar-con-seguridad-modelo/';

test('guarda respuestas, notas y finalización después de recargar', async ({ page }) => {
  await page.goto(lesson);
  await page.locator('[data-answer]').first().fill('Predigo que pwd no modifica archivos.');
  await page.locator('[data-note]').fill('Evidencia: la salida mostró la carpeta esperada.');
  await page.getByRole('button', { name: 'Guardar evidencia' }).click();
  await expect(page.locator('[data-message]')).toContainText('Evidencia guardada');
  await page.reload();
  await expect(page.locator('[data-answer]').first()).toHaveValue(
    'Predigo que pwd no modifica archivos.',
  );
  await expect(page.locator('[data-note]')).toHaveValue(
    'Evidencia: la salida mostró la carpeta esperada.',
  );
  await page.getByRole('button', { name: 'Confirmado por mí' }).click();
  await expect(page.locator('[data-state]')).toHaveText('Completada');
  await page.goto('/progreso/');
  await expect(page.locator('[data-count]')).toHaveText('1 / 165');
});

test('sincroniza una finalización entre pestañas', async ({ context }) => {
  const summary = await context.newPage();
  const study = await context.newPage();
  await summary.goto('/progreso/');
  await study.goto('/lecciones/configurar-git-y-pedir-ayuda-modelo/');
  await study.getByRole('button', { name: 'Confirmado por mí' }).click();
  await expect(study.locator('[data-state]')).toHaveText('Completada');
  await expect(summary.locator('[data-count]')).toHaveText('1 / 165');
});

test('exporta, borra e importa un respaldo validado', async ({ page }) => {
  await page.goto(lesson);
  await page.locator('[data-note]').fill('Nota recuperable');
  await page.getByRole('button', { name: 'Guardar evidencia' }).click();
  await expect(page.locator('[data-message]')).toContainText('Evidencia guardada');
  await page.goto('/ajustes/datos/');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar JSON' }).click();
  const download = await downloadPromise;
  const backupPath = await download.path();
  expect(backupPath).toBeTruthy();
  await page.getByRole('button', { name: 'Borrar datos' }).click();
  await expect(page.locator('[data-data-message]')).toContainText('Datos borrados');
  await page.locator('[data-file]').setInputFiles(backupPath!);
  await expect(page.locator('[data-preview]')).toBeVisible();
  await page.getByRole('button', { name: 'Reemplazar con respaldo' }).click();
  await expect(page.locator('[data-data-message]')).toContainText('Importación completada');
  await page.goto('/notas/');
  await expect(page.getByText('Nota recuperable')).toBeVisible();
});

test('resuelve un repaso vencido', async ({ page }) => {
  await page.goto(lesson);
  await page.getByRole('button', { name: 'Confirmado por mí' }).click();
  await expect(page.locator('[data-state]')).toHaveText('Completada');
  await page.evaluate(async () => {
    const request = indexedDB.open('delivery-lab-progress');
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const transaction = database.transaction('lessonProgress', 'readwrite');
    const store = transaction.objectStore('lessonProgress');
    const rowRequest = store.get('O00-L01');
    const row = await new Promise<Record<string, unknown>>((resolve, reject) => {
      rowRequest.onsuccess = () => resolve(rowRequest.result);
      rowRequest.onerror = () => reject(rowRequest.error);
    });
    row.reviewDueAtUtc = '2020-01-01T00:00:00.000Z';
    store.put(row);
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();
  });
  await page.goto('/repasos/');
  await expect(page.locator('[data-review-count]')).toHaveText('1');
  await page.getByRole('button', { name: 'Lo recuperé' }).click();
  await expect(page.locator('[data-review-count]')).toHaveText('0');
});

const contrastLesson = '/lecciones/working-tree-index-y-commit-modelo/';

test('el contraste se abre tras 01–03, exige veredicto y llega al cuaderno', async ({ page }) => {
  await page.goto(contrastLesson);
  await expect(page.locator('[data-revealed]')).toBeHidden();

  const answers = page.locator('[data-answer]');
  await expect(answers).toHaveCount(3);
  await answers.nth(0).fill('Creo que el commit guarda timeout_seconds=45, lo último que edité.');
  await answers.nth(1).fill('En el caso B el archivo queda modificado después de confirmar.');
  await answers.nth(2).fill('git-add dice que sólo agrega el contenido al momento de ejecutarse.');
  await page.getByRole('radio', { name: /Alta/ }).check();

  await page.getByRole('button', { name: 'Revelar el contraste' }).click();
  await expect(page.locator('[data-revealed]')).toBeVisible();
  await expect(
    page.getByText('El commit guarda timeout_seconds=20: la versión que tenía el archivo'),
  ).toBeVisible();

  // Sin veredicto la lección no se cierra: la comparación es el cierre.
  await page.getByRole('button', { name: 'Cerrar lección' }).click();
  await expect(page.locator('[data-message]')).toContainText('Registra el contraste');
  await expect(page.locator('[data-state]')).toHaveText('En progreso');

  await page.getByRole('radio', { name: /Me equivoqué/ }).check();
  await page.locator('[data-misconception]').first().check();
  await page.locator('[data-delta]').fill('Creía que commit fotografía el disco.');
  await page.getByRole('button', { name: 'Cerrar lección' }).click();
  await expect(page.locator('[data-state]')).toHaveText('Completada');

  await page.reload();
  await expect(page.locator('[data-revealed]')).toBeVisible();
  await expect(page.locator('[data-delta]')).toHaveValue('Creía que commit fotografía el disco.');

  await page.goto('/notas/');
  await expect(page.getByText('Creía que commit fotografía el disco.')).toBeVisible();

  await page.goto('/progreso/');
  await expect(page.locator('[data-calibration-signal]')).toContainText('confianza alta');
});

test('revelar sin completar 01–03 avisa antes y queda registrado', async ({ page }) => {
  await page.goto(contrastLesson);
  const reveal = page.getByRole('button', { name: /Revelar el contraste/ });
  await expect(reveal).toBeVisible();
  await reveal.click();
  await expect(page.locator('[data-early-warning]')).toBeVisible();
  await expect(page.locator('[data-revealed]')).toBeHidden();
  await page.getByRole('button', { name: 'Revelar de todos modos' }).click();
  await expect(page.locator('[data-revealed]')).toBeVisible();
  await expect(page.locator('[data-message]')).toContainText(
    'Contraste revelado antes de completar 01–03',
  );
});
