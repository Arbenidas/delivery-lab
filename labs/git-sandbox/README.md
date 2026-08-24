# Git Sandbox

Repositorio desechable para practicar historia, ramas, conflictos, reflog y bisect sin poner en riesgo un proyecto real.

```bash
npm ci
./scripts/reset.sh
cd workspace
../scripts/status.sh
```

`reset.sh` solo reemplaza la carpeta `workspace` situada junto a este README. Antes de hacerlo imprime el destino exacto. El historial resultante contiene:

- `main` con una configuración estable;
- `feature/timeout` con una modificación divergente;
- `bug/calculation` con un commit defectuoso para practicar `bisect`;
- un tag anotado `v0.1.0`.
- un remoto local `origin` dentro de `.git/origin.git`, útil para practicar `fetch` y `push` sin
  publicar nada en internet.

Para provocar el conflicto guiado:

```bash
git switch main
git merge feature/timeout
```

Lee `git status`, abre el archivo marcado y decide el resultado. El script nunca resuelve por ti.
