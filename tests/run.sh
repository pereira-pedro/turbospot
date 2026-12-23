#!/usr/bin/env bash
# Run only against this script's new, randomly named, loopback-only project.
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d)
export COMPOSE_PROJECT_NAME="turbospot-verify-$(openssl rand -hex 8)"
export TURBOSPOT_SECRETS="$work/secrets"
export COMPOSE_DISABLE_ENV_FILE=1
export WEB_HOST=localhost HTTPS_BIND=127.0.0.1:0 RADIUS_AUTH_BIND=127.0.0.1:0 RADIUS_ACCT_BIND=127.0.0.1:0
export RADIUS_REALM=radius.local
mkdir -m 700 "$TURBOSPOT_SECRETS"
compose_check() {
  docker compose --env-file /dev/null -f docker-compose.yml -f tests/compose.yaml \
    --profile test --profile development -p "$COMPOSE_PROJECT_NAME" "$@"
}
cleanup() {
  compose_check down --volumes --rmi local --timeout 5
  rm -rf "$work"
}
trap cleanup EXIT
compose_check config --quiet
compose_check build --pull
compose_check run --no-deps --rm --user "$(id -u):$(id -g)" certs_generator
compose_check up -d --no-build --wait --wait-timeout 120 web radius
export TEST_ADMIN_FILE="$work/admin"
openssl rand -hex 20 > "$TEST_ADMIN_FILE"
compose_check exec -T api node bootstrap.js < "$TEST_ADMIN_FILE"
export TEST_ORIGIN="https://$(compose_check port web 443)"
export NODE_EXTRA_CA_CERTS="$TURBOSPOT_SECRETS/eap_ca"
node tests/flows.mjs
npm --prefix angular run e2e
compose_check run --no-deps --rm -T import-test
