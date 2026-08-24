#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
workspace="$(cd "$script_dir/../workspace" && pwd)"

echo "CARPETA"
printf '%s\n\n' "$workspace"
echo "ESTADO"
git -C "$workspace" status --short --branch
printf '\nHISTORIA\n'
git -C "$workspace" log --graph --oneline --decorate --all
