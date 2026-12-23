#!/bin/sh
set -eu
umask 077
cd /out
[ -z "$(ls -A)" ] || { echo "Refusing to overwrite existing secrets" >&2; exit 1; }
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
for name in db_root_password api_db_password radius_db_password jwt_key radius_secret; do
  openssl rand -hex 32 > "$name"
done
for ca in db eap; do
  openssl req -x509 -newkey rsa:3072 -nodes -days 365 -subj "/CN=Turbospot dev $ca" \
    -addext "basicConstraints=critical,CA:TRUE" -keyout "$scratch/$ca.key" -out "${ca}_ca" 2>/dev/null
done

issue() {
  name=$1
  ca=$2
  openssl req -new -newkey rsa:2048 -nodes -subj "/CN=$3" -keyout "${name}_key" \
    -out "$scratch/request" 2>/dev/null
  printf 'basicConstraints=CA:FALSE\nsubjectAltName=%s\nextendedKeyUsage=%s\n' "$4" "$5" > "$scratch/ext"
  openssl x509 -req -in "$scratch/request" -CA "${ca}_ca" -CAkey "$scratch/$ca.key" \
    -set_serial "0x$(openssl rand -hex 16)" -days 90 -extfile "$scratch/ext" -out "${name}_cert"
}
issue db db mariadb DNS:mariadb serverAuth
issue api db api DNS:api clientAuth
issue radius db radius DNS:radius clientAuth
issue eap eap radius.local DNS:radius.local serverAuth
issue web eap localhost DNS:localhost,IP:127.0.0.1 serverAuth
