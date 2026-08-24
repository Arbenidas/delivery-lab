# Delivery Lab

Academia visual y práctica, en español latinoamericano, para aprender Git, YAML, Java 21, Quarkus, Docker, GitHub Actions y despliegues seguros en Google Cloud Run.

La ruta completa contiene **Git + YAML**, **Java + Quarkus**, **Docker + GitHub Actions** y **Cloud Run + capstone**. Cada módulo publica un modelo mental, un laboratorio guiado y un incidente verificable.

## Estructura

- `platform/`: sitio estático Astro, simuladores, progreso local y contenido.
- `labs/git-sandbox/`: repositorio desechable con conflictos y ramas reproducibles.
- `labs/delivery-readiness-api/`: API Quarkus del capstone.
- `.github/workflows/ci.yml`: verifica la plataforma y los laboratorios, pero nunca crea recursos en GCP.

## Desarrollo local

Requisitos: Node 24 LTS y npm.

```bash
cd platform
npm ci
npm run dev
```

Verificación completa:

```bash
cd platform
npm run check
npm run test
npm run build
```

El build queda en `platform/dist/`. Netlify usa `netlify.toml` y publica solo desde `main`.

## Laboratorio Quarkus

Requiere Java 21. No necesita base de datos ni credenciales para compilar o probarse.

```bash
cd labs/delivery-readiness-api
./mvnw verify
```

## Seguridad

- No guardes claves JSON de Google Cloud en GitHub.
- El pipeline final usa Workload Identity Federation.
- El sitio no crea ni despliega recursos cloud.
- El presupuesto de USD 5 y sus alertas no constituyen un límite duro de gasto.

## Licencia

Contenido y código bajo MIT. Consulta [LICENSE](LICENSE).
