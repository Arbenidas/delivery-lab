# Arquitectura de Delivery Lab

## Límites

El repositorio contiene dos productos relacionados, pero independientes:

1. `platform/` genera HTML estático. Solo el progreso personal usa JavaScript e IndexedDB.
2. `labs/` contiene artefactos que el estudiante ejecuta en su computadora o copia a su repositorio público de capstone.

El sitio de Netlify nunca recibe tokens de GitHub o Google Cloud. Tampoco ejecuta código del estudiante.

## Contenido

`platform/scripts/curriculum-data.mjs` es la fuente editorial del mapa. `generate-content.mjs` produce colecciones Markdown y JSON tipadas. El validador impide publicar un módulo disponible con menos o más de tres lecciones.

Los IDs son permanentes. Un título, slug u orden puede cambiar sin invalidar progreso.

## Progreso

Dexie administra dos tablas IndexedDB: `meta` y `lessonProgress`. El estado se deriva de evidencia y repaso; no se guarda un porcentaje. BroadcastChannel informa cambios entre pestañas. Si IndexedDB falla, un repositorio en memoria mantiene la sesión y muestra un aviso.

## Publicación

Astro genera `platform/dist`, Pagefind agrega el índice y Netlify publica ese directorio. El CI verifica la plataforma y la API, pero no autentica contra GCP ni despliega recursos.
