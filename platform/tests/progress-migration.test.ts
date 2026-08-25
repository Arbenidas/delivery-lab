import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';

// Este archivo abre una base con el esquema v1 ANTES de importar el módulo de
// progreso, para que la apertura en v2 dispare la migración real de Dexie.
describe('migración del almacén v1 a v2', () => {
  it('conserva lo guardado y rellena los campos del Ciclo de Contraste', async () => {
    const legacy = new Dexie('delivery-lab-progress');
    legacy.version(1).stores({
      meta: 'key',
      lessonProgress: 'id, completedAtUtc, reviewDueAtUtc, updatedAtUtc',
    });
    await legacy.open();
    await legacy.table('lessonProgress').put({
      id: 'G02-L01',
      attempts: 3,
      answers: { 'predice-modelo': 'lo que pensé en la versión anterior' },
      hintsViewed: ['pista-1'],
      note: 'nota escrita antes de la migración',
      evidence: { sha: 'a84f2c1' },
      startedAtUtc: '2026-08-23T12:00:00.000Z',
      reviewStage: 2,
      updatedAtUtc: '2026-08-23T12:00:00.000Z',
    });
    legacy.close();

    const { getLesson } = await import('../src/lib/progress');
    const row = await getLesson('G02-L01');

    expect(row?.note).toBe('nota escrita antes de la migración');
    expect(row?.evidence.sha).toBe('a84f2c1');
    expect(row?.answers['predice-modelo']).toBe('lo que pensé en la versión anterior');
    expect(row?.reviewStage).toBe(2);
    expect(row?.delta).toBe('');
    expect(row?.missedMisconceptions).toEqual([]);
  });
});
