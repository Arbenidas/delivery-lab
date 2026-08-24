import Dexie, { type EntityTable } from 'dexie';

export type ReviewStage = 0 | 1 | 2 | 3 | 4;
export type LessonState = 'not_started' | 'in_progress' | 'completed' | 'retained';

export interface LessonProgress {
  id: string;
  attempts: number;
  answers: Record<string, string>;
  hintsViewed: string[];
  note: string;
  evidence: { runUrl?: string; sha?: string; digest?: string; revision?: string };
  startedAtUtc: string;
  completedAtUtc?: string;
  reviewStage: ReviewStage;
  reviewDueAtUtc?: string;
  updatedAtUtc: string;
}

interface MetaRow {
  key: string;
  value: string;
}
class ProgressDatabase extends Dexie {
  meta!: EntityTable<MetaRow, 'key'>;
  lessonProgress!: EntityTable<LessonProgress, 'id'>;
  constructor() {
    super('delivery-lab-progress');
    this.version(1).stores({
      meta: 'key',
      lessonProgress: 'id, completedAtUtc, reviewDueAtUtc, updatedAtUtc',
    });
  }
}

const memory = new Map<string, LessonProgress>();
let database: ProgressDatabase | undefined;
let temporary = false;
const channel =
  typeof BroadcastChannel !== 'undefined'
    ? new BroadcastChannel('delivery-lab-progress')
    : undefined;

function now() {
  return new Date().toISOString();
}
function plusDays(source: Date, days: number) {
  const result = new Date(source);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString();
}
function empty(id: string): LessonProgress {
  const utc = now();
  return {
    id,
    attempts: 0,
    answers: {},
    hintsViewed: [],
    note: '',
    evidence: {},
    startedAtUtc: utc,
    reviewStage: 0,
    updatedAtUtc: utc,
  };
}

async function db() {
  if (temporary) return undefined;
  if (!database) database = new ProgressDatabase();
  try {
    await database.open();
    return database;
  } catch {
    temporary = true;
    document.dispatchEvent(new CustomEvent('delivery-storage-fallback'));
    return undefined;
  }
}

export function deriveState(progress?: LessonProgress): LessonState {
  if (!progress) return 'not_started';
  if (progress.reviewStage >= 4) return 'retained';
  if (progress.completedAtUtc) return 'completed';
  return 'in_progress';
}

export async function getLesson(id: string) {
  const store = await db();
  return store ? store.lessonProgress.get(id) : memory.get(id);
}

export async function listProgress() {
  const store = await db();
  return store ? store.lessonProgress.toArray() : [...memory.values()];
}

export async function saveLesson(id: string, update: Partial<LessonProgress>) {
  const current = (await getLesson(id)) ?? empty(id);
  const next: LessonProgress = { ...current, ...update, id, updatedAtUtc: now() };
  const store = await db();
  if (store) await store.lessonProgress.put(next);
  else memory.set(id, next);
  channel?.postMessage({ type: 'lesson-updated', id });
  return next;
}

export async function completeLesson(id: string, date = new Date()) {
  return saveLesson(id, {
    completedAtUtc: date.toISOString(),
    reviewStage: 0,
    reviewDueAtUtc: plusDays(date, 1),
  });
}

export async function reviewLesson(id: string, correct: boolean, date = new Date()) {
  const current = (await getLesson(id)) ?? empty(id);
  const nextStage = (
    correct ? Math.min(4, current.reviewStage + 1) : current.reviewStage
  ) as ReviewStage;
  const intervals = [1, 3, 7, 21, 0];
  if (nextStage === 4) {
    const completed = await saveLesson(id, { reviewStage: nextStage });
    delete completed.reviewDueAtUtc;
    const store = await db();
    if (store) await store.lessonProgress.put(completed);
    else memory.set(id, completed);
    return completed;
  }
  return saveLesson(id, {
    reviewStage: nextStage,
    reviewDueAtUtc: plusDays(date, correct ? (intervals[nextStage] ?? 1) : 1),
  });
}

export async function clearProgress() {
  const store = await db();
  if (store)
    await store.transaction('rw', store.meta, store.lessonProgress, async () => {
      await store.meta.clear();
      await store.lessonProgress.clear();
    });
  memory.clear();
  channel?.postMessage({ type: 'all-cleared' });
}

export async function exportProgress() {
  const lessons = await listProgress();
  return {
    format: 'delivery-lab-progress',
    schemaVersion: 1,
    exportedAtUtc: now(),
    contentVersion: '2026.08.1',
    meta: { temporary },
    lessons,
  };
}

export async function importProgress(raw: string) {
  if (new Blob([raw]).size > 2 * 1024 * 1024) throw new Error('El archivo supera 2 MB.');
  const data: unknown = JSON.parse(raw);
  if (
    !data ||
    typeof data !== 'object' ||
    !('format' in data) ||
    data.format !== 'delivery-lab-progress' ||
    !('schemaVersion' in data) ||
    data.schemaVersion !== 1 ||
    !('lessons' in data) ||
    !Array.isArray(data.lessons)
  )
    throw new Error('El respaldo no corresponde a Delivery Lab v1.');
  const lessonPattern =
    /^(O00|G0[0-9]|Y0[0-1]|J0[0-9]|Q0[0-5]|D0[0-3]|A0[0-9]|C(?:0[0-9]|10)|CAP00)-L0[1-3]$/;
  const validDate = (value: unknown) =>
    typeof value === 'string' && !Number.isNaN(Date.parse(value));
  const lessons = data.lessons.map((item: unknown) => {
    if (!item || typeof item !== 'object')
      throw new Error('Una lección importada no es un objeto.');
    const row = item as Record<string, unknown>;
    if (typeof row.id !== 'string' || !lessonPattern.test(row.id))
      throw new Error('Una lección importada no tiene ID válido.');
    if (!Number.isInteger(row.attempts) || Number(row.attempts) < 0)
      throw new Error(`${row.id}: intentos inválidos.`);
    if (
      !Number.isInteger(row.reviewStage) ||
      Number(row.reviewStage) < 0 ||
      Number(row.reviewStage) > 4
    )
      throw new Error(`${row.id}: etapa de repaso inválida.`);
    if (
      !validDate(row.startedAtUtc) ||
      !validDate(row.updatedAtUtc) ||
      (row.completedAtUtc !== undefined && !validDate(row.completedAtUtc)) ||
      (row.reviewDueAtUtc !== undefined && !validDate(row.reviewDueAtUtc))
    )
      throw new Error(`${row.id}: fecha UTC inválida.`);
    if (typeof row.note !== 'string' || row.note.length > 10_000)
      throw new Error('Una nota supera el límite permitido.');
    if (!row.answers || typeof row.answers !== 'object' || Array.isArray(row.answers))
      throw new Error(`${row.id}: respuestas inválidas.`);
    const answers = Object.fromEntries(
      Object.entries(row.answers).map(([key, answer]) => {
        if (!/^[a-z0-9-]+$/.test(key) || typeof answer !== 'string' || answer.length > 5_000)
          throw new Error('Una respuesta supera el límite permitido.');
        return [key, answer];
      }),
    );
    if (!Array.isArray(row.hintsViewed) || row.hintsViewed.some((hint) => typeof hint !== 'string'))
      throw new Error(`${row.id}: pistas inválidas.`);
    const evidenceSource =
      row.evidence && typeof row.evidence === 'object' && !Array.isArray(row.evidence)
        ? (row.evidence as Record<string, unknown>)
        : {};
    const evidence = Object.fromEntries(
      ['runUrl', 'sha', 'digest', 'revision'].flatMap((key) => {
        const value = evidenceSource[key];
        if (value === undefined || value === '') return [];
        if (typeof value !== 'string' || value.length > 2_000)
          throw new Error(`${row.id}: evidencia inválida.`);
        return [[key, value]];
      }),
    );
    return {
      id: row.id,
      attempts: Number(row.attempts),
      answers,
      hintsViewed: row.hintsViewed as string[],
      note: row.note,
      evidence,
      startedAtUtc: row.startedAtUtc as string,
      ...(typeof row.completedAtUtc === 'string' ? { completedAtUtc: row.completedAtUtc } : {}),
      reviewStage: Number(row.reviewStage) as ReviewStage,
      ...(typeof row.reviewDueAtUtc === 'string' ? { reviewDueAtUtc: row.reviewDueAtUtc } : {}),
      updatedAtUtc: row.updatedAtUtc as string,
    } satisfies LessonProgress;
  });
  const store = await db();
  if (store)
    await store.transaction('rw', store.lessonProgress, async () => {
      await store.lessonProgress.clear();
      await store.lessonProgress.bulkPut(lessons);
    });
  else {
    memory.clear();
    lessons.forEach((lesson) => memory.set(lesson.id, lesson));
  }
  channel?.postMessage({ type: 'import-complete' });
}

export function onProgressChange(callback: () => void) {
  channel?.addEventListener('message', callback);
  return () => channel?.removeEventListener('message', callback);
}
