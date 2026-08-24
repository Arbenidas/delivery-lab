import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { modules } from './curriculum-data.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const projectRoot = path.resolve(root, '..');
const errors = [];
const ids = new Set();
const lessonIds = new Set();
const officialHosts = new Set([
  'git-scm.com',
  'yaml.org',
  'docs.github.com',
  'docs.oracle.com',
  'quarkus.io',
  'docs.docker.com',
  'cloud.google.com',
]);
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
    for (const lessonId of data.lessonIds) {
      if (lessonIds.has(lessonId)) errors.push(`ID de lección duplicado: ${lessonId}`);
      lessonIds.add(lessonId);
      const lessonPath = path.join(root, 'src/content/lessons', `${lessonId}.md`);
      await access(lessonPath);
      const source = await readFile(lessonPath, 'utf8');
      const match = source.match(/^---\n([\s\S]*?)\n---/);
      if (!match) {
        errors.push(`${lessonId}: frontmatter ausente.`);
        continue;
      }
      const lesson = JSON.parse(match[1]);
      if (lesson.activities.length !== 3)
        errors.push(`${lessonId}: debe tener exactamente 3 actividades PENSAR.`);
      if (lesson.reviewPrompts.length !== 4)
        errors.push(`${lessonId}: debe tener exactamente 4 preguntas de repaso.`);
      if (lesson.activities.some((activity) => activity.hints.length > 3))
        errors.push(`${lessonId}: una actividad supera 3 pistas.`);
      for (const ref of lesson.officialRefs) {
        const url = new URL(ref.url);
        if (url.protocol !== 'https:' || !officialHosts.has(url.hostname))
          errors.push(`${lessonId}: ${ref.url} no es una fuente oficial admitida.`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(ref.lastVerified))
          errors.push(`${lessonId}: lastVerified inválido.`);
      }
      if (lesson.lab) {
        await access(path.join(projectRoot, lesson.lab.workspace));
        await access(path.join(projectRoot, lesson.lab.workspace, lesson.lab.targetFile));
        if (!lesson.lab.runFrom.endsWith('git-sandbox/workspace'))
          await access(path.join(projectRoot, lesson.lab.runFrom));
      }
    }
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
console.log(
  `Contenido válido: ${modules.length} módulos, ${lessonIds.size} lecciones, 4 entregas, 0 errores.`,
);
