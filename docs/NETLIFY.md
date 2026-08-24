# Publicación en Netlify

`netlify.toml` fija:

- base: `platform`;
- comando: `npm run build`;
- salida: `platform/dist`;
- Node 24;
- reconstrucción cuando cambia `platform/`, `labs/`, `tokens.css` o la propia configuración.

La regla `ignore` es importante: el ZIP descargable se genera con fuentes de `labs/`, aunque el
sitio se compile desde `platform/`.

Conecta el repositorio privado `Arbenidas/delivery-lab`, elige `main` como rama de producción y desactiva deploy previews si solo quieres producción desde main. No añadas variables GCP al sitio: pertenecen al repositorio público personal del capstone.

Para una prueba manual autenticada:

```bash
netlify login
netlify link
netlify deploy --dir platform/dist
netlify deploy --prod --dir platform/dist
```

El primer comando `deploy` crea una URL de preview. Revísala antes de usar `--prod`.
