import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { modules } from './curriculum-data.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const projectRoot = path.resolve(root, '..');
const lessonDir = path.join(root, 'src/content/lessons');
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
  'developer.mozilla.org',
  'learning.postman.com',
  '12factor.net',
  'martinfowler.com',
  'oauth.net',
  'auth0.com',
  'jwt.io',
  'www.rfc-editor.org',
  'owasp.org',
  'cheatsheetseries.owasp.org',
  'openid.net',
  'csrc.nist.gov',
  'www.cisa.gov',
  'curl.se',
  'everything.curl.dev',
  'kamilgrzybek.com',
  'www.kamilgrzybek.com',
  'mcfunley.com',
  'cognitect.com',
  'queue.acm.org',
  'pragprog.com',
  'flutter.dev',
  'docs.flutter.dev',
  'api.flutter.dev',
  'dart.dev',
  'pub.dev',
  'riverpod.dev',
]);

// Raíces de documentación que no sustentan nada por sí solas. Una lección del
// Ciclo de Contraste debe enlazar la página que responde su pregunta.
const documentationRoots = new Set(
  [
    'https://git-scm.com/docs',
    'https://git-scm.com/book/es/v2',
    'https://yaml.org/spec/1.2.2/',
    'https://docs.github.com/es',
    'https://docs.github.com/es/actions',
    'https://docs.oracle.com/en/java/javase/21/docs/api/',
    'https://quarkus.io/guides/',
    'https://docs.docker.com/',
    'https://cloud.google.com/run/docs',
  ].map((url) => url.replace(/\/$/, '')),
);

const normalize = (value) => value.trim().replace(/\s+/g, ' ').toLowerCase();
const seenReferenceAnswers = new Map();
const seenRules = new Map();

function checkRef(lessonId, ref) {
  const url = new URL(ref.url);
  if (url.protocol !== 'https:' || !officialHosts.has(url.hostname))
    errors.push(`${lessonId}: ${ref.url} no es una fuente oficial admitida.`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ref.lastVerified))
    errors.push(`${lessonId}: lastVerified inválido.`);
}

function checkLegacy(lessonId, lesson) {
  if (lesson.activities.length !== 3)
    errors.push(`${lessonId}: una lección legacy debe tener exactamente 3 actividades.`);
  if (lesson.reviewPrompts.length !== 4)
    errors.push(`${lessonId}: debe tener exactamente 4 preguntas de repaso.`);
  if (lesson.activities.some((activity) => activity.hints.length > 3))
    errors.push(`${lessonId}: una actividad supera 3 pistas.`);
  for (const ref of lesson.officialRefs) checkRef(lessonId, ref);
}

async function checkContrast(lessonId, lesson) {
  const { commit, core, source, contrast } = lesson;

  // 01 · Compromiso: la pregunta debe poder resultar falsa.
  if (/^(explica|describe|resume)\b/i.test(commit.keyQuestion.trim()))
    errors.push(
      `${lessonId}: keyQuestion debe ser falsable, no una consigna de redacción ("explica…").`,
    );

  // 03 · Fuente: página concreta, no raíz de la documentación.
  checkRef(lessonId, source.ref);
  if (documentationRoots.has(source.ref.url.replace(/\/$/, '')))
    errors.push(
      `${lessonId}: ${source.ref.url} es una raíz de documentación. Enlaza la página que responde "${source.mustAnswer}".`,
    );
  if (new URL(source.ref.url).pathname.split('/').filter(Boolean).length < 2)
    errors.push(`${lessonId}: la fuente debe apuntar a una página concreta.`);

  // 04 · Contraste: autoría real. Si dos lecciones comparten respuesta de
  // referencia o regla, volvió la plantilla.
  const answerKey = normalize(contrast.referenceAnswer);
  if (seenReferenceAnswers.has(answerKey))
    errors.push(
      `${lessonId}: comparte referenceAnswer con ${seenReferenceAnswers.get(answerKey)}. Cada lección responde su propia pregunta.`,
    );
  else seenReferenceAnswers.set(answerKey, lessonId);
  const ruleKey = normalize(contrast.rule);
  if (seenRules.has(ruleKey))
    errors.push(`${lessonId}: comparte la regla con ${seenRules.get(ruleKey)}.`);
  else seenRules.set(ruleKey, lessonId);
  if (contrast.misconceptions.length < 2)
    errors.push(`${lessonId}: se necesitan al menos 2 confusiones frecuentes.`);
  const misconceptionIds = new Set();
  for (const item of contrast.misconceptions) {
    if (misconceptionIds.has(item.id))
      errors.push(`${lessonId}: confusión duplicada "${item.id}".`);
    misconceptionIds.add(item.id);
    if (!item.whyWrong?.trim() || !item.tell?.trim())
      errors.push(`${lessonId}: la confusión "${item.id}" necesita whyWrong y tell.`);
  }

  // 02 · Núcleo.
  if (core.kind === 'discriminate') {
    const [first, second] = core.cases;
    if (normalize(first.setup) !== normalize(second.setup))
      errors.push(
        `${lessonId}: los casos contrastantes deben partir del mismo estado inicial; sólo puede diferir "${core.dimension}".`,
      );
    if (normalize(first.label) === normalize(second.label))
      errors.push(`${lessonId}: los dos casos contrastantes son el mismo.`);
    if (normalize(first.outcome) === normalize(second.outcome))
      errors.push(`${lessonId}: si el resultado no difiere, el contraste no enseña nada.`);
  }
  if (core.kind === 'proof') {
    await access(path.join(projectRoot, core.workspace));
    // El workspace del sandbox lo crea reset.sh y no está versionado: se
    // comprueba el script que lo produce, no un árbol que todavía no existe.
    if (core.runFrom.endsWith('git-sandbox/workspace'))
      await access(path.join(projectRoot, core.workspace, 'scripts/reset.sh'));
    else {
      await access(path.join(projectRoot, core.workspace, core.targetFile));
      await access(path.join(projectRoot, core.runFrom));
    }
    for (const step of core.steps) {
      if (!step.expectedShape?.trim())
        errors.push(`${lessonId}: "${step.command}" no describe la forma esperada de su salida.`);
      if (/\b(rm -rf|git reset --hard|git push --force)\b/.test(step.command))
        errors.push(`${lessonId}: comando destructivo sin protección: ${step.command}`);
    }
  }
  if (core.kind === 'diagnose' && core.hypotheses.length < 2)
    errors.push(`${lessonId}: un diagnóstico necesita al menos dos hipótesis que compitan.`);
}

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
      const lessonPath = path.join(lessonDir, `${lessonId}.md`);
      await access(lessonPath);
      const source = await readFile(lessonPath, 'utf8');
      const match = source.match(/^---\n([\s\S]*?)\n---/);
      if (!match) {
        errors.push(`${lessonId}: frontmatter ausente.`);
        continue;
      }
      const lesson = JSON.parse(match[1]);
      if (lesson.id !== lessonId) errors.push(`${lessonId}: el archivo no conserva el ID.`);
      if (lesson.method === 'contrast') await checkContrast(lessonId, lesson);
      else if (lesson.method === 'legacy') checkLegacy(lessonId, lesson);
      else errors.push(`${lessonId}: method debe ser "contrast" o "legacy".`);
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

// Ninguna lección debe quedar huérfana en el directorio.
for (const file of (await readdir(lessonDir)).filter((name) => name.endsWith('.md'))) {
  const id = file.replace(/\.md$/, '');
  if (!lessonIds.has(id)) errors.push(`${id}: la lección no está enlazada por ningún módulo.`);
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
const rewritten = seenReferenceAnswers.size;
console.log(
  `Contenido válido: ${modules.length} módulos, ${lessonIds.size} lecciones (${rewritten} en Ciclo de Contraste, ${lessonIds.size - rewritten} pendientes de reescritura), 0 errores.`,
);
