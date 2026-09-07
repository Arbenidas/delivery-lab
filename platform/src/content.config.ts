import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const prefix = z.enum(['O', 'G', 'Y', 'J', 'Q', 'D', 'A', 'C', 'CAP', 'F', 'P', 'AUTH', 'FLUT']);
const moduleId = z
  .string()
  .regex(
    /^(O00|G0[0-9]|Y0[0-1]|J0[0-9]|Q0[0-5]|D0[0-3]|A0[0-9]|C(?:0[0-9]|10)|CAP00|F0[0-1]|P0[0-2]|AUTH0[0-2]|FLUT0[0-9])$/,
  );
const lessonId = z
  .string()
  .regex(
    /^(O00|G0[0-9]|Y0[0-1]|J0[0-9]|Q0[0-5]|D0[0-3]|A0[0-9]|C(?:0[0-9]|10)|CAP00|F0[0-1]|P0[0-2]|AUTH0[0-2]|FLUT0[0-9])-L0[1-3]$/,
  );

const modules = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/modules' }),
  schema: z.object({
    id: moduleId,
    prefix,
    order: z.number().int().nonnegative(),
    delivery: z.number().int().min(1).max(4),
    slug: z.string().min(1),
    title: z.string().min(1),
    summary: z.string().min(1),
    status: z.enum(['available', 'roadmap']),
    estimatedHours: z.number().positive(),
    prerequisites: z.array(moduleId),
    lessonIds: z.array(lessonId),
    competencies: z.array(z.string().min(1)).min(2),
  }),
});

const officialRef = z.object({
  label: z.string().min(1),
  url: z.url().refine((url) => url.startsWith('https://'), 'Debe usar HTTPS'),
  version: z.string().min(1),
  kind: z.enum(['guide', 'reference', 'specification', 'security', 'changelog']),
  lastVerified: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const visualization = z
  .object({
    type: z.enum([
      'git-graph',
      'yaml-tree',
      'workflow-dag',
      'docker-layers',
      'cloud-run-revision',
      'release-flow',
      'http-inspector',
      'arch-decision',
      'jwt-inspector',
      'flutter-widget',
    ]),
    fixture: z.string().min(1),
  })
  .optional();

const base = {
  id: lessonId,
  moduleId,
  order: z.number().int().min(1).max(3),
  slug: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().min(1),
  estimatedMinutes: z.number().int().positive(),
  objectives: z.array(z.string().min(1)).min(2),
  prerequisites: z.array(lessonId),
  visualization,
};

/* ---------------------------------------------------------------------------
 * Método anterior. Se conserva sin cambios para las lecciones que todavía no se
 * reescriben al Ciclo de Contraste. No se autoran lecciones nuevas en legacy.
 * ------------------------------------------------------------------------- */

const activity = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  kind: z.enum([
    'predict',
    'command',
    'yaml',
    'debug',
    'diagram',
    'docs',
    'explain',
    'deploy',
    'transfer',
    'observe',
    'verify',
  ]),
  prompt: z.string().min(1),
  hints: z.array(z.string().min(1)).max(3),
});

const legacyLesson = z.object({
  ...base,
  method: z.literal('legacy'),
  activities: z.array(activity).min(3),
  officialRefs: z.array(officialRef).min(1),
  reviewPrompts: z.array(z.string().min(1)).length(4),
  lab: z
    .object({
      workspace: z.string().min(1),
      targetFile: z.string().min(1),
      runFrom: z.string().min(1),
      commands: z.array(z.string().min(1)).min(1),
      expectedEvidence: z.array(z.string().min(1)).min(1),
    })
    .optional(),
});

/* ---------------------------------------------------------------------------
 * Ciclo de Contraste: 01 Compromiso · 02 Núcleo · 03 Fuente · 04 Contraste.
 * Los cuatro bloques del schema son los cuatro bloques de la interfaz.
 * ------------------------------------------------------------------------- */

// 01 · Compromiso. Una pregunta falsable, respondida antes de leer nada.
const commit = z.object({
  keyQuestion: z.string().min(20),
  why: z.string().min(1),
});

// 02 · Núcleo, en una de sus tres formas según el tipo de lección.
const discriminate = z.object({
  kind: z.literal('discriminate'),
  dimension: z.string().min(1),
  ask: z.string().min(1),
  cases: z
    .array(
      z.object({
        label: z.string().min(1),
        setup: z.string().min(1),
        outcome: z.string().min(1), // se revela en 04, nunca antes
      }),
    )
    .length(2),
});

const proof = z.object({
  kind: z.literal('proof'),
  workspace: z.string().min(1),
  runFrom: z.string().min(1),
  targetFile: z.string().min(1),
  steps: z
    .array(
      z.object({
        command: z.string().min(1),
        expectedShape: z.string().min(1),
        proves: z.string().min(1),
      }),
    )
    .min(1),
  evidence: z.array(z.enum(['sha', 'diff', 'runUrl', 'digest', 'revision', 'output'])).min(1),
});

const diagnose = z.object({
  kind: z.literal('diagnose'),
  symptom: z.string().min(1),
  observeFirst: z.array(z.string().min(1)).min(1),
  hypotheses: z
    .array(
      z.object({
        claim: z.string().min(1),
        cheapestTest: z.string().min(1),
        refutedBy: z.string().min(1),
      }),
    )
    .min(2),
});

// 03 · Fuente. Enlace profundo, término literal y el límite de la fuente.
const source = z.object({
  ref: officialRef.refine(
    (ref) => new URL(ref.url).pathname.split('/').filter(Boolean).length >= 2,
    'La fuente debe apuntar a una página concreta, no a la raíz de la documentación',
  ),
  lookupTerm: z.string().min(1),
  mustAnswer: z.string().min(1),
  outOfScope: z.string().min(1),
});

// 04 · Contraste. Lo que el contenido afirma, contra lo que tú escribiste.
const contrast = z.object({
  referenceAnswer: z.string().min(240),
  rule: z.string().min(1),
  misconceptions: z
    .array(
      z.object({
        id: z.string().regex(/^[a-z0-9-]+$/),
        claim: z.string().min(1),
        whyWrong: z.string().min(1),
        tell: z.string().min(1),
      }),
    )
    .min(2)
    .max(4),
});

const contrastLesson = z.object({
  ...base,
  method: z.literal('contrast'),
  commit,
  core: z.discriminatedUnion('kind', [discriminate, proof, diagnose]),
  source,
  contrast,
});

const lessons = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/lessons' }),
  schema: z.discriminatedUnion('method', [legacyLesson, contrastLesson]),
});

export const collections = { modules, lessons };
