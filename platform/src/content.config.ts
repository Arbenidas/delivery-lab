import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const prefix = z.enum(['O', 'G', 'Y', 'J', 'Q', 'D', 'A', 'C', 'CAP']);
const moduleId = z
  .string()
  .regex(/^(O00|G0[0-9]|Y0[0-1]|J0[0-9]|Q0[0-5]|D0[0-3]|A0[0-9]|C(?:0[0-9]|10)|CAP00)$/);
const lessonId = z
  .string()
  .regex(/^(O00|G0[0-9]|Y0[0-1]|J0[0-9]|Q0[0-5]|D0[0-3]|A0[0-9]|C(?:0[0-9]|10)|CAP00)-L0[1-3]$/);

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
  ]),
  prompt: z.string().min(1),
  hints: z.array(z.string().min(1)).max(3),
});

const officialRef = z.object({
  label: z.string().min(1),
  url: z.url().refine((url) => url.startsWith('https://'), 'Debe usar HTTPS'),
  version: z.string().min(1),
  kind: z.enum(['guide', 'reference', 'specification', 'security', 'changelog']),
  lastVerified: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const lab = z.object({
  workspace: z.string().min(1),
  targetFile: z.string().min(1),
  runFrom: z.string().min(1),
  commands: z.array(z.string().min(1)).min(1),
  expectedEvidence: z.array(z.string().min(1)).min(1),
});

const lessons = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/lessons' }),
  schema: z.object({
    id: lessonId,
    moduleId,
    order: z.number().int().min(1).max(3),
    slug: z.string().min(1),
    title: z.string().min(1),
    summary: z.string().min(1),
    estimatedMinutes: z.number().int().positive(),
    objectives: z.array(z.string().min(1)).min(2),
    prerequisites: z.array(lessonId),
    activities: z.array(activity).min(3),
    officialRefs: z.array(officialRef).min(1),
    reviewPrompts: z.array(z.string().min(1)).length(4),
    visualization: z
      .object({
        type: z.enum([
          'git-graph',
          'yaml-tree',
          'workflow-dag',
          'docker-layers',
          'cloud-run-revision',
          'release-flow',
        ]),
        fixture: z.string().min(1),
      })
      .optional(),
    lab: lab.optional(),
  }),
});

export const collections = { modules, lessons };
