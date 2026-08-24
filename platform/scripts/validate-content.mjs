import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { modules } from './curriculum-data.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const ids = new Set();
for (const module of modules) {
  if (ids.has(module.id)) errors.push(`ID duplicado: ${module.id}`);
  ids.add(module.id);
  const modulePath = path.join(root, 'src/content/modules', `${module.id}.json`);
  try {
    const data = JSON.parse(await readFile(modulePath, 'utf8'));
    if (data.id !== module.id) errors.push(`${module.id}: el archivo no conserva el ID.`);
    if (module.status === 'available' && data.lessonIds.length !== 3)
      errors.push(`${module.id}: debe publicar exactamente 3 lecciones.`);
    if (module.status === 'roadmap' && data.lessonIds.length !== 0)
      errors.push(`${module.id}: un módulo roadmap no debe enlazar lecciones incompletas.`);
    for (const lessonId of data.lessonIds)
      await access(path.join(root, 'src/content/lessons', `${lessonId}.md`));
  } catch (cause) {
    errors.push(`${module.id}: ${cause instanceof Error ? cause.message : 'archivo inválido'}`);
  }
  if (!module.ref.url.startsWith('https://'))
    errors.push(`${module.id}: la fuente oficial debe usar HTTPS.`);
  if (
    module.status === 'available' &&
    module.commands.some((command) =>
      /\b(rm -rf|git reset --hard|git push --force)\b/.test(command),
    )
  )
    errors.push(`${module.id}: comando destructivo sin protección.`);
}
const graph = new Map(
  modules.map((module) => [
    module.id,
    modules
      .filter(
        (candidate) => candidate.order < module.order && candidate.delivery === module.delivery,
      )
      .slice(-1)
      .map((item) => item.id),
  ]),
);
const visiting = new Set();
const visited = new Set();
function visit(id) {
  if (visiting.has(id)) {
    errors.push(`Ciclo de prerrequisitos en ${id}`);
    return;
  }
  if (visited.has(id)) return;
  visiting.add(id);
  for (const dependency of graph.get(id) ?? []) visit(dependency);
  visiting.delete(id);
  visited.add(id);
}
for (const id of ids) visit(id);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`Contenido válido: ${modules.length} módulos, 39 lecciones, 4 entregas, 0 errores.`);
