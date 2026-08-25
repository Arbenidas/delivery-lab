import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  calibration,
  clearProgress,
  completeLesson,
  deriveState,
  exportProgress,
  getLesson,
  importProgress,
  listProgress,
  moduleOf,
  reviewLesson,
  saveLesson,
} from '../src/lib/progress';

describe('progreso local', () => {
  beforeEach(async () => {
    await clearProgress();
  });
  it('deriva estados sin almacenar porcentajes', async () => {
    expect(deriveState()).toBe('not_started');
    await saveLesson('G00-L01', { answers: { a: 'predicción' } });
    expect(deriveState(await getLesson('G00-L01'))).toBe('in_progress');
    await completeLesson('G00-L01');
    expect(deriveState(await getLesson('G00-L01'))).toBe('completed');
  });
  it('programa 1, 3, 7 y 21 días', async () => {
    const date = new Date('2026-08-23T12:00:00Z');
    await completeLesson('G00-L01', date);
    expect((await getLesson('G00-L01'))?.reviewDueAtUtc).toBe('2026-08-24T12:00:00.000Z');
    await reviewLesson('G00-L01', true, date);
    expect((await getLesson('G00-L01'))?.reviewDueAtUtc).toBe('2026-08-26T12:00:00.000Z');
    await reviewLesson('G00-L01', true, date);
    expect((await getLesson('G00-L01'))?.reviewDueAtUtc).toBe('2026-08-30T12:00:00.000Z');
    await reviewLesson('G00-L01', true, date);
    expect((await getLesson('G00-L01'))?.reviewDueAtUtc).toBe('2026-09-13T12:00:00.000Z');
    await reviewLesson('G00-L01', true, date);
    expect(deriveState(await getLesson('G00-L01'))).toBe('retained');
  });
  it('exporta e importa el contrato v1', async () => {
    await saveLesson('Y00-L01', { note: 'árbol YAML' });
    const backup = JSON.stringify(await exportProgress());
    await clearProgress();
    await importProgress(backup);
    expect((await getLesson('Y00-L01'))?.note).toBe('árbol YAML');
  });
  it('rechaza formato ajeno y límites', async () => {
    await expect(
      importProgress('{"format":"otro","schemaVersion":1,"lessons":[]}'),
    ).rejects.toThrow(/no corresponde/);
    const oversized = JSON.stringify({
      format: 'delivery-lab-progress',
      schemaVersion: 1,
      lessons: [
        {
          id: 'G00-L01',
          attempts: 1,
          answers: {},
          hintsViewed: [],
          note: 'x'.repeat(10001),
          evidence: {},
          startedAtUtc: '2026-08-23T12:00:00.000Z',
          reviewStage: 0,
          updatedAtUtc: '2026-08-23T12:00:00.000Z',
        },
      ],
    });
    await expect(importProgress(oversized)).rejects.toThrow(/límite/);
  });
});

describe('ciclo de contraste', () => {
  beforeEach(async () => {
    await clearProgress();
  });

  it('no cierra una lección de contraste sin veredicto registrado', async () => {
    await saveLesson('G02-L01', { answers: { compromiso: 'el commit guarda 45' } });
    await expect(completeLesson('G02-L01', new Date(), { requireVerdict: true })).rejects.toThrow(
      /Registra el contraste/,
    );
    expect(deriveState(await getLesson('G02-L01'))).toBe('in_progress');

    await saveLesson('G02-L01', { verdict: 'miss', delta: 'creía que commit mira el disco' });
    await completeLesson('G02-L01', new Date(), { requireVerdict: true });
    expect(deriveState(await getLesson('G02-L01'))).toBe('completed');
  });

  it('cruza confianza y veredicto, y aísla la divergencia con confianza alta', async () => {
    await saveLesson('G02-L01', { confidence: 'high', verdict: 'miss' });
    await saveLesson('G02-L02', { confidence: 'high', verdict: 'match' });
    await saveLesson('G02-L03', { confidence: 'low', verdict: 'match' });
    await saveLesson('G00-L01', { confidence: 'medium', verdict: 'partial' });
    await saveLesson('G00-L02', { note: 'sin contraste todavía' });

    const result = calibration(await listProgress());
    expect(result.total).toBe(4);
    expect(result.matrix.high.miss).toBe(1);
    expect(result.matrix.high.match).toBe(1);
    expect(result.matrix.medium.partial).toBe(1);
    expect(result.overconfident).toEqual(['G02-L01']);
    expect(result.underconfident).toEqual(['G02-L03']);
    expect(result.byModule.G02).toEqual({ total: 3, overconfident: 1, matched: 2 });
    expect(moduleOf('CAP00-L02')).toBe('CAP00');
  });

  it('exporta v2 y acepta un respaldo v1 sin perder lo que ya existía', async () => {
    await saveLesson('G02-L01', {
      confidence: 'high',
      verdict: 'partial',
      delta: 'acerté el resultado, fallé el porqué',
      missedMisconceptions: ['add-marca-archivos'],
    });
    const exported = await exportProgress();
    expect(exported.schemaVersion).toBe(2);

    await clearProgress();
    await importProgress(JSON.stringify(exported));
    const restored = await getLesson('G02-L01');
    expect(restored?.verdict).toBe('partial');
    expect(restored?.missedMisconceptions).toEqual(['add-marca-archivos']);

    // Un respaldo anterior al Ciclo de Contraste entra con los campos vacíos.
    await clearProgress();
    await importProgress(
      JSON.stringify({
        format: 'delivery-lab-progress',
        schemaVersion: 1,
        lessons: [
          {
            id: 'G00-L01',
            attempts: 2,
            answers: { 'predice-modelo': 'una predicción vieja' },
            hintsViewed: [],
            note: 'nota v1',
            evidence: { sha: 'a84f2c1' },
            startedAtUtc: '2026-08-23T12:00:00.000Z',
            reviewStage: 1,
            updatedAtUtc: '2026-08-23T12:00:00.000Z',
          },
        ],
      }),
    );
    const legacy = await getLesson('G00-L01');
    expect(legacy?.note).toBe('nota v1');
    expect(legacy?.evidence.sha).toBe('a84f2c1');
    expect(legacy?.delta).toBe('');
    expect(legacy?.missedMisconceptions).toEqual([]);
    expect(legacy?.verdict).toBeUndefined();
  });

  it('rechaza un veredicto o una confianza que no existen', async () => {
    const backup = (row: Record<string, unknown>) =>
      JSON.stringify({
        format: 'delivery-lab-progress',
        schemaVersion: 2,
        lessons: [
          {
            id: 'G00-L01',
            attempts: 0,
            answers: {},
            hintsViewed: [],
            note: '',
            evidence: {},
            startedAtUtc: '2026-08-23T12:00:00.000Z',
            reviewStage: 0,
            updatedAtUtc: '2026-08-23T12:00:00.000Z',
            ...row,
          },
        ],
      });
    await expect(importProgress(backup({ verdict: 'casi' }))).rejects.toThrow(/veredicto/);
    await expect(importProgress(backup({ confidence: 'altísima' }))).rejects.toThrow(/confianza/);
    await expect(importProgress(backup({ missedMisconceptions: ['NO VÁLIDO'] }))).rejects.toThrow(
      /confusiones/,
    );
  });
});
