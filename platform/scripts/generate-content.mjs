import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { modules } from './curriculum-data.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const moduleDir = path.join(root, 'src/content/modules');
const lessonDir = path.join(root, 'src/content/lessons');
await rm(moduleDir, { recursive: true, force: true });
await rm(lessonDir, { recursive: true, force: true });
await mkdir(moduleDir, { recursive: true });
await mkdir(lessonDir, { recursive: true });

const slugify = (value) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
const commandList = (commands) => commands.map((command) => `\`${command}\``).join(', ');

function activities(module, order) {
  if (order === 1)
    return [
      {
        id: 'predice-modelo',
        kind: 'predict',
        prompt: `Antes de ejecutar, dibuja o describe qué cambiará en el modelo de ${module.title}.`,
        hints: [
          'Nombra primero el estado inicial.',
          'Separa dato, referencia y comando.',
          `Contrasta tu predicción con ${module.ref.label}.`,
        ],
      },
      {
        id: 'diagrama-modelo',
        kind: 'diagram',
        prompt: `Representa ${module.model}`,
        hints: [
          'Usa flechas con verbos.',
          'Marca lo que Git conoce y lo que no.',
          'Evita usar “subir” si realmente quieres decir commit o push.',
        ],
      },
      {
        id: 'explica-modelo',
        kind: 'explain',
        prompt: 'Explícalo con tus palabras sin repetir la definición.',
        hints: [
          'Usa un ejemplo concreto.',
          'Incluye una confusión frecuente.',
          'Termina con una regla verificable.',
        ],
      },
    ];
  if (order === 2)
    return [
      {
        id: 'predice-comando',
        kind: 'predict',
        prompt: 'Predice salida, archivos o referencias afectadas antes de cada comando.',
        hints: [
          'Lee --help si una opción no es clara.',
          'Anota el estado antes y después.',
          'No copies una salida inventada.',
        ],
      },
      {
        id: 'ejecuta-lab',
        kind: module.id.startsWith('Y') ? 'yaml' : 'command',
        prompt: `Ejecuta desde el sandbox: ${commandList(module.commands)}.`,
        hints: [
          'Confirma la carpeta actual.',
          'Ejecuta una línea cada vez.',
          'Guarda SHA, diff o salida relevante.',
        ],
      },
      {
        id: 'sustenta-evidencia',
        kind: 'docs',
        prompt: `Relaciona tu evidencia con una sección exacta de ${module.ref.label}.`,
        hints: [
          'Busca la firma o sintaxis.',
          'Comprueba versión y alcance.',
          'Parafrasea; no pegues un párrafo completo.',
        ],
      },
    ];
  return [
    {
      id: 'diagnostica-incidente',
      kind: 'debug',
      prompt: module.incident,
      hints: [
        'Detén las modificaciones.',
        'Captura estado y referencias.',
        'Formula una hipótesis que puedas refutar.',
      ],
    },
    {
      id: 'argumenta-correccion',
      kind: 'explain',
      prompt: 'Elige una corrección, explica el riesgo y descarta al menos una alternativa.',
      hints: [
        'Diferencia recuperar archivos de reescribir historia.',
        'Indica quién más puede verse afectado.',
        'Incluye el comando de verificación final.',
      ],
    },
    {
      id: 'transfiere-regla',
      kind: 'transfer',
      prompt: 'Reaplica la regla en una rama o fixture distinto y registra nueva evidencia.',
      hints: [
        'Cambia una condición.',
        'No reutilices la misma salida.',
        'Resume qué parte del modelo se mantuvo.',
      ],
    },
  ];
}

function body(module, order) {
  const headings = ['Modelo mental', 'Laboratorio guiado', 'Incidente y transferencia'];
  const intros = [
    `Esta lección construye el mapa antes de pedirte comandos. ${module.model}`,
    `Ahora convertirás el modelo en evidencia local. Trabajarás en un sandbox desechable; nada depende de una interfaz gráfica.`,
    `Un incidente comprueba si entendiste la regla o solo memorizaste una secuencia. ${module.incident}`,
  ];
  const steps =
    order === 1
      ? [
          'Escribe el estado inicial.',
          'Dibuja las relaciones con flechas etiquetadas.',
          'Predice un cambio.',
          'Consulta la fuente oficial.',
          'Corrige el dibujo y explica por qué.',
        ]
      : order === 2
        ? [
            'Abre una terminal.',
            'Entra en `labs/git-sandbox/workspace`.',
            'Ejecuta `../scripts/status.sh` para capturar el estado.',
            ...module.commands.map((command) => `Ejecuta \`${command}\`.`),
            'Guarda evidencia en tu nota de la lección.',
          ]
        : [
            'No ejecutes un comando correctivo todavía.',
            'Captura `git status --short --branch` y `git log --graph --oneline --decorate --all`.',
            'Formula dos hipótesis.',
            'Elige la prueba más barata.',
            'Corrige, verifica y explica la alternativa descartada.',
          ];
  return `## ${headings[order - 1]}\n\n${intros[order - 1]}\n\n## Antes de tocar el repositorio\n\nPENSAR separa observación y acción. **Predice** qué debería ocurrir; **Ejecuta** una acción pequeña; **Nombra** la regla; **Sustenta** con documentación; **Argumenta** la decisión; **Recupera** la idea en otro escenario.\n\n> La plataforma no ejecuta Git por ti. Una casilla marcada sin salida, SHA, diff o captura no constituye evidencia.\n\n## Procedimiento\n\n${steps.map((step, index) => `${index + 1}. ${step}`).join('\n')}\n\n## Lo que debes poder explicar\n\n- Qué estado observaste antes y después.\n- Qué parte fue interpretada por Git y cuál por tu shell.\n- Qué comando usarías solo para inspeccionar.\n- Qué riesgo tendría repetir la acción en una rama compartida.\n\n## Lee la fuente oficial\n\nAbre [${module.ref.label}](${module.ref.url}). Primero identifica la versión y el tipo de página. Después busca el término exacto, lee la sintaxis de arriba hacia abajo y construye un experimento mínimo. Parafrasea la regla en dos frases; si no puedes hacerlo, todavía no la dominas.\n\n## Criterio de cierre\n\nLa lección termina cuando tu predicción, la evidencia real y tu explicación coinciden. Si no coinciden, conserva la discrepancia: ese es el material de aprendizaje.\n`;
}

let previousAvailableLesson;
for (const module of modules) {
  const slug = slugify(module.title);
  const lessonIds =
    module.status === 'available' ? [1, 2, 3].map((order) => `${module.id}-L0${order}`) : [];
  const previousModule = modules
    .filter((item) => item.order < module.order && item.status === 'available')
    .at(-1);
  const moduleJson = {
    id: module.id,
    prefix: module.prefix,
    order: module.order,
    delivery: module.delivery,
    slug,
    title: module.title,
    summary: module.summary,
    status: module.status,
    estimatedHours: module.status === 'available' ? 3 : 4,
    prerequisites: previousModule ? [previousModule.id] : [],
    lessonIds,
    competencies: module.competencies,
  };
  await writeFile(
    path.join(moduleDir, `${module.id}.json`),
    `${JSON.stringify(moduleJson, null, 2)}\n`,
  );
  if (module.status !== 'available') continue;

  for (const order of [1, 2, 3]) {
    const id = `${module.id}-L0${order}`;
    const lessonSlug = `${slug}-${['modelo', 'laboratorio', 'incidente'][order - 1]}`;
    const data = {
      id,
      moduleId: module.id,
      order,
      slug: lessonSlug,
      title: [
        `${module.title}: el modelo`,
        `${module.title}: práctica guiada`,
        `${module.title}: incidente`,
      ][order - 1],
      summary: [
        module.model,
        `Ejecuta y documenta ${module.commands.length} comandos en un repositorio desechable.`,
        module.incident,
      ][order - 1],
      estimatedMinutes: [35, 55, 45][order - 1],
      objectives: [
        module.competencies[0],
        order === 1
          ? 'Explicar el modelo sin depender de una interfaz'
          : 'Producir evidencia reproducible',
      ],
      prerequisites: previousAvailableLesson ? [previousAvailableLesson] : [],
      activities: activities(module, order),
      officialRefs: [module.ref],
      reviewPrompts: [
        `Dibuja de memoria el modelo de ${module.title}.`,
        '¿Qué comando usarías para observar sin modificar?',
        '¿Qué evidencia demostraría que tu hipótesis era incorrecta?',
        'Explica una alternativa y el riesgo que evitaste.',
      ],
      ...(module.visualization
        ? { visualization: { type: module.visualization, fixture: module.id.toLowerCase() } }
        : {}),
      ...(order === 2
        ? {
            lab: {
              workspace: 'labs/git-sandbox/workspace',
              targetFile: module.id.startsWith('Y') ? 'fixtures/workflow-basic.yml' : '.',
              runFrom: 'labs/git-sandbox/workspace',
              commands: module.commands,
              expectedEvidence: [
                'salida del estado inicial',
                'SHA o diff final',
                'explicación propia',
              ],
            },
          }
        : {}),
    };
    await writeFile(
      path.join(lessonDir, `${id}.md`),
      `---\n${JSON.stringify(data, null, 2)}\n---\n\n${body(module, order)}`,
    );
    previousAvailableLesson = id;
  }
}

console.log(`Contenido generado: ${modules.length} módulos y 39 lecciones publicadas.`);
