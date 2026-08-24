#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
sandbox_root="$(cd "$script_dir/.." && pwd)"
workspace="$sandbox_root/workspace"

commit_at() {
  local timestamp="$1"
  local message="$2"
  GIT_AUTHOR_DATE="$timestamp" GIT_COMMITTER_DATE="$timestamp" git -C "$workspace" commit -m "$message" --quiet
}

if [[ "$workspace" != "$sandbox_root/workspace" || "$sandbox_root" == "/" ]]; then
  echo "Destino inseguro; se canceló la restauración." >&2
  exit 1
fi

echo "Se reconstruirá únicamente: $workspace"
if [[ -d "$workspace" ]]; then
  rm -rf -- "$workspace"
fi
mkdir -p "$workspace/config"

git -C "$workspace" init -b main --quiet
git -C "$workspace" config user.name "Delivery Lab Student"
git -C "$workspace" config user.email "student@example.invalid"

printf 'timeout_seconds=15\nretries=2\n' > "$workspace/config/service.conf"
printf '# Delivery sandbox\n\nEstado inicial estable.\n' > "$workspace/README.md"
git -C "$workspace" add .
commit_at "2026-01-01T00:00:00Z" "chore: create deterministic sandbox"

printf 'health() { return 200; }\n' > "$workspace/service.js"
git -C "$workspace" add service.js
commit_at "2026-01-01T00:01:00Z" "feat: add health model"
GIT_COMMITTER_DATE="2026-01-01T00:01:30Z" git -C "$workspace" tag -a v0.1.0 -m "v0.1.0"

git -C "$workspace" switch -c feature/timeout --quiet
printf 'timeout_seconds=30\nretries=2\n' > "$workspace/config/service.conf"
git -C "$workspace" add config/service.conf
commit_at "2026-01-01T00:02:00Z" "feat: increase request timeout"

git -C "$workspace" switch main --quiet
printf 'timeout_seconds=10\nretries=3\n' > "$workspace/config/service.conf"
git -C "$workspace" add config/service.conf
commit_at "2026-01-01T00:03:00Z" "fix: retry transient failures"

git -C "$workspace" switch -c bug/calculation --quiet
printf 'health() { return 500; }\n' > "$workspace/service.js"
git -C "$workspace" add service.js
commit_at "2026-01-01T00:04:00Z" "refactor: simplify health calculation"
git -C "$workspace" switch main --quiet

# A bare repository nested under .git acts as a deterministic local origin.
# It is removed together with workspace, so no external repository is touched.
git -C "$workspace" init --bare .git/origin.git --quiet
git -C "$workspace" remote add origin .git/origin.git
git -C "$workspace" push --quiet origin main feature/timeout bug/calculation
git -C "$workspace" push --quiet origin v0.1.0

echo "Sandbox listo. Ramas:"
git -C "$workspace" branch --list
echo "Siguiente paso: cd '$workspace' && ../scripts/status.sh"
