import Dexie, { type EntityTable } from 'dexie';

export type ReviewStage = 0 | 1 | 2 | 3 | 4;
export type LessonState = 'not_started' | 'in_progress' | 'completed' | 'retained';
export type Confidence = 'low' | 'medium' | 'high';
export type Verdict = 'match' | 'partial' | 'miss';

export const CONFIDENCES: Confidence[] = ['low', 'medium', 'high'];
export const VERDICTS: Verdict[] = ['match', 'partial', 'miss'];

export interface LessonProgress {
  id: string;
  attempts: number;
  answers: Record<string, string>;
  hintsViewed: string[];
  note: string;
  evidence: { runUrl?: string; sha?: string; digest?: string; revision?: string };
  /** 01 · Compromiso: qué tan seguro estabas antes de revelar el contraste. */
  confidence?: Confidence;
  /** 04 · Contraste: cómo se comparó tu respuesta con la del contenido. */
  verdict?: Verdict;
  /** Qué difirió exactamente. Es la nota que alimenta el cuaderno y el repaso. */
  delta: string;
  /** IDs de las confusiones frecuentes en las que caíste. */
  missedMisconceptions: string[];
  revealedAtUtc?: string;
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
    this.version(2)
      .stores({
        meta: 'key',
        lessonProgress: 'id, completedAtUtc, reviewDueAtUtc, updatedAtUtc, verdict',
      })
      .upgrade((transaction) =>
        transaction
          .table<LessonProgress>('lessonProgress')
          .toCollection()
          .modify((row) => {
            row.delta ??= '';
            row.missedMisconceptions ??= [];
          }),
      );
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
    delta: '',
    missedMisconceptions: [],
    startedAtUtc: utc,
    reviewStage: 0,
    updatedAtUtc: utc,
  };
}

export function moduleOf(lessonId: string) {
  return lessonId.split('-')[0] ?? lessonId;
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

/**
 * Una lección del Ciclo de Contraste no se cierra por declaración: se cierra
 * cuando registraste cómo se comparó tu respuesta con la del contenido.
 */
export async function completeLesson(
  id: string,
  date = new Date(),
  { requireVerdict = false }: { requireVerdict?: boolean } = {},
) {
  if (requireVerdict && !(await getLesson(id))?.verdict)
    throw new Error('Registra el contraste antes de cerrar la lección.');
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

export interface Calibration {
  total: number;
  matrix: Record<Confidence, Record<Verdict, number>>;
  /** Alta confianza y no coincidió: donde tu modelo y el contenido divergen sin que lo notes. */
  overconfident: string[];
  /** Baja confianza y coincidió: sabías más de lo que creías. */
  underconfident: string[];
  byModule: Record<string, { total: number; overconfident: number; matched: number }>;
}

export function calibration(rows: LessonProgress[]): Calibration {
  const matrix = Object.fromEntries(
    CONFIDENCES.map((confidence) => [
      confidence,
      Object.fromEntries(VERDICTS.map((verdict) => [verdict, 0])) as Record<Verdict, number>,
    ]),
  ) as Record<Confidence, Record<Verdict, number>>;
  const overconfident: string[] = [];
  const underconfident: string[] = [];
  const byModule: Calibration['byModule'] = {};
  let total = 0;
  for (const row of rows) {
    if (!row.confidence || !row.verdict) continue;
    total += 1;
    matrix[row.confidence][row.verdict] += 1;
    const key = moduleOf(row.id);
    byModule[key] ??= { total: 0, overconfident: 0, matched: 0 };
    byModule[key].total += 1;
    if (row.verdict === 'match') byModule[key].matched += 1;
    if (row.confidence === 'high' && row.verdict !== 'match') {
      overconfident.push(row.id);
      byModule[key].overconfident += 1;
    }
    if (row.confidence === 'low' && row.verdict === 'match') underconfident.push(row.id);
  }
  return { total, matrix, overconfident, underconfident, byModule };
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
    schemaVersion: 2,
    exportedAtUtc: now(),
    contentVersion: '2026.08.2',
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
    (data.schemaVersion !== 1 && data.schemaVersion !== 2) ||
    !('lessons' in data) ||
    !Array.isArray(data.lessons)
  )
    throw new Error('El respaldo no corresponde a Delivery Lab v1 ni v2.');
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
      (row.revealedAtUtc !== undefined && !validDate(row.revealedAtUtc)) ||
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
    if (row.confidence !== undefined && !CONFIDENCES.includes(row.confidence as Confidence))
      throw new Error(`${row.id}: confianza inválida.`);
    if (row.verdict !== undefined && !VERDICTS.includes(row.verdict as Verdict))
      throw new Error(`${row.id}: veredicto de contraste inválido.`);
    if (row.delta !== undefined && (typeof row.delta !== 'string' || row.delta.length > 5_000))
      throw new Error(`${row.id}: el contraste supera el límite permitido.`);
    if (
      row.missedMisconceptions !== undefined &&
      (!Array.isArray(row.missedMisconceptions) ||
        row.missedMisconceptions.some((value) => !/^[a-z0-9-]{1,80}$/.test(String(value))))
    )
      throw new Error(`${row.id}: confusiones registradas inválidas.`);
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
      // Un respaldo v1 no conoce el Ciclo de Contraste: entra con los campos vacíos.
      ...(row.confidence ? { confidence: row.confidence as Confidence } : {}),
      ...(row.verdict ? { verdict: row.verdict as Verdict } : {}),
      delta: typeof row.delta === 'string' ? row.delta : '',
      missedMisconceptions: Array.isArray(row.missedMisconceptions)
        ? (row.missedMisconceptions as string[])
        : [],
      ...(typeof row.revealedAtUtc === 'string' ? { revealedAtUtc: row.revealedAtUtc } : {}),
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
