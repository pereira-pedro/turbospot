#!/bin/sh
set -eu
for file in db_ca db_cert db_key; do
  install -m 0400 -o mysql "/run/secrets/$file" "/run/db-tls/$file"
done
exec docker-entrypoint.sh mariadbd --require-secure-transport=ON \
  --ssl-ca=/run/db-tls/db_ca --ssl-cert=/run/db-tls/db_cert --ssl-key=/run/db-tls/db_key \
  --general-log=0 --skip-log-bin
