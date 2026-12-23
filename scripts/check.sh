#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose --env-file .env.example --profile development config --quiet
for script in certs/generate.sh mariadb/*.sh radius/start.sh tests/eap/check.sh; do
  sh -n "$script"
done
if git ls-files | grep -E '(^|/)(\.env$|sftp\.json$|node_modules/|dist/|[^/]*-key\.pem$)'; then
  echo "Sensitive or generated paths are tracked" >&2
  exit 1
fi
git check-ignore -q --no-index .env
git check-ignore -q --no-index nested/.env
if git grep -IlE '^-----BEGIN ([A-Z0-9 ]+ )?PRIVATE KEY-----'; then
  echo "Review tracked private keys" >&2
  exit 1
fi
for project in node angular; do
  npm --prefix "$project" ci --engine-strict --strict-peer-deps --ignore-scripts --no-audit --no-fund
  npm --prefix "$project" ls --all > /dev/null
  npm --prefix "$project" run lint
  npm --prefix "$project" test
done
npm --prefix angular run build
