#!/usr/bin/env bash
#
# Script de deploy/atualização do frontend Yellow BC.
#
# Fluxo:
#   1. git pull da branch indicada (padrão: main)
#   2. npm install (sincroniza dependências)
#   3. npm run deploy (build atômico: dist-new -> dist-old -> dist)
#
# Uso:
#   ./deploy.sh                 # usa a branch main
#   ./deploy.sh v-2026          # usa a branch v-2026
#
# O build é atômico (sem downtime) e mantém uma cópia do build anterior em
# dist-old para rollback rápido.
set -euo pipefail

BRANCH="${1:-main}"

cd "$(dirname "$0")"

echo "==> Atualizando código (git pull origin ${BRANCH})"
git pull origin "${BRANCH}"

echo "==> Instalando dependências (npm install)"
npm install

echo "==> Gerando build de produção (npm run deploy)"
npm run deploy

echo ""
echo "==> Deploy concluído. Rollback disponível em ./dist-old (basta mover de volta)."
