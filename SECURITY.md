# Seguridad

## Secretos

No aceptes claves JSON de Google Cloud, tokens de GitHub ni archivos `gha-creds-*.json`. El capstone usa OIDC y Workload Identity Federation con una condición que restringe repositorio y rama.

## Dependencias web

La plataforma mantiene Astro 6 porque es un requisito explícito de esta versión. Al 23 de agosto de 2026, `npm audit` informa avisos en Astro/esbuild/sharp cuya corrección automática requiere Astro 7. La superficie publicada es estática, no usa CMS ni contenido no confiable, pero la migración a Astro 7 debe tratarse como actualización prioritaria y verificarse con toda la suite.

## Reporte

Mientras el repositorio permanezca privado, abre un issue privado o contacta al propietario. No publiques credenciales ni pruebas que contengan datos sensibles.
