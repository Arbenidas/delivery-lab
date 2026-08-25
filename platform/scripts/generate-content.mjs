import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { modules } from './curriculum-data.mjs';

// Genera únicamente los módulos: son metadatos derivables (id, orden, entrega,
// prerrequisitos, competencias). Las lecciones son contenido autorado y viven
// como markdown editado a mano en src/content/lessons/; este script no las toca.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const moduleDir = path.join(root, 'src/content/modules');
await rm(moduleDir, { recursive: true, force: true });
await mkdir(moduleDir, { recursive: true });

const slugify = (value) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

for (const module of modules) {
  const previousModule = modules
    .filter((item) => item.order < module.order && item.status === 'available')
    .at(-1);
  const moduleJson = {
    id: module.id,
    prefix: module.prefix,
    order: module.order,
    delivery: module.delivery,
    slug: slugify(module.title),
    title: module.title,
    summary: module.summary,
    status: module.status,
    estimatedHours: module.status === 'available' ? 3 : 4,
    prerequisites: previousModule ? [previousModule.id] : [],
    lessonIds:
      module.status === 'available' ? [1, 2, 3].map((order) => `${module.id}-L0${order}`) : [],
    competencies: module.competencies,
  };
  await writeFile(
    path.join(moduleDir, `${module.id}.json`),
    `${JSON.stringify(moduleJson, null, 2)}\n`,
  );
}

console.log(`Módulos generados: ${modules.length}. Las lecciones no se generan: se escriben.`);
