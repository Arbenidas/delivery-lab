# Contrato curricular

Cada módulo publicado contiene exactamente:

1. modelo mental;
2. laboratorio guiado;
3. incidente y transferencia.

## El Ciclo de Contraste

Cada lección reescrita ejecuta cuatro bloques. Los cuatro bloques del schema son los cuatro bloques
de la interfaz: no pueden desalinearse.

| Bloque          | Qué pide                                                                             | Campo en el frontmatter |
| --------------- | ------------------------------------------------------------------------------------ | ----------------------- |
| 01 · Compromiso | Una pregunta falsable respondida antes de leer nada, más la confianza declarada.     | `commit`                |
| 02 · Núcleo     | Cambia según el tipo de lección.                                                     | `core`                  |
| 03 · Fuente     | Página exacta, término literal, pregunta que debe responder y qué queda fuera.       | `source`                |
| 04 · Contraste  | Respuesta de referencia, regla y confusiones frecuentes. Se revela después de 01–03. | `contrast`              |

El bloque 02 toma una de tres formas, porque un modelo mental, un laboratorio y un incidente no son
el mismo ejercicio:

- `discriminate` (modelo): dos casos que parten del **mismo** `setup` y difieren en una sola
  dimensión;
- `proof` (laboratorio): comandos con `expectedShape` y `proves`, más la evidencia exigida;
- `diagnose` (incidente): al menos dos hipótesis con su prueba más barata y qué las refutaría.

La interfaz no declara que un comando funcionó: el estudiante aporta SHA, diff, URL de run, digest o
revisión, y registra el veredicto del contraste (`coincide` / `parcial` / `me equivoqué`). Una
lección del Ciclo de Contraste no se cierra sin ese veredicto.

## Autoría

Las lecciones **no se generan**. `npm run content:generate` produce únicamente los módulos, que son
metadatos derivables. Cada lección es un markdown escrito a mano en `platform/src/content/lessons/`.

`npm run check:content` verifica autoría real, no forma. En particular:

- dos lecciones no pueden compartir `referenceAnswer` ni `rule` — es lo que impide que vuelva la
  plantilla;
- `source.ref.url` no puede ser una raíz de documentación: debe apuntar a la página que responde la
  pregunta;
- cada confusión frecuente necesita `whyWrong` (por qué es falsa) y `tell` (cómo reconocerla en la
  propia respuesta);
- los dos casos de un `discriminate` deben compartir estado inicial y diferir en resultado.

`platform/scripts/curriculum-data.mjs` conserva el `model`, `incident`, `commands` y `targetFile` de
cada módulo. Ya no genera lecciones: es el material de origen para reescribir las que faltan.

## Estado de la reescritura

| `method`   | Significado                                                                            |
| ---------- | -------------------------------------------------------------------------------------- |
| `contrast` | Reescrita al Ciclo de Contraste.                                                       |
| `legacy`   | Conserva el formato anterior y muestra una nota que lo dice. Pendiente de reescritura. |

**G02 «Working tree, index y commit» es la referencia de autoría.** Sus tres lecciones cubren las
tres formas del bloque 02. Para reescribir un módulo, léelas primero.

Las 162 lecciones restantes siguen publicadas y funcionan; declaran su estado en vez de fingir un
método que no ejecutan.

## Entregas

- Entrega 1: O00, G00–G09 y Y00–Y01 — publicada.
- Entrega 2: J00–J09 y Q00–Q05 — publicada.
- Entrega 3: D00–D03 y A00–A09 — publicada.
- Entrega 4: C00–C10 y CAP00 — publicada.

Cada módulo conserva tres `lessonIds` permanentes: modelo, laboratorio e incidente. Las cuatro
entregas están disponibles y encadenadas por prerrequisitos.
