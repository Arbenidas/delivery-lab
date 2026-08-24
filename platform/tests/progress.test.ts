import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearProgress,
  completeLesson,
  deriveState,
  exportProgress,
  getLesson,
  importProgress,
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
