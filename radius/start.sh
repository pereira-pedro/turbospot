#!/bin/sh
set -eu
private=/run/radius-private
chown freerad:freerad "$private"
chmod 0700 "$private"
case "$RADIUS_REALM" in *[!A-Za-z0-9.-]*|'') exit 1 ;; esac
printf 'realm LOCAL {\n}\nrealm %s {\n}\n' "$RADIUS_REALM" > "$private/realm.conf"
for file in db_ca radius_key radius_cert eap_key eap_cert eap_ca; do
  install -o freerad -m 0400 "/run/secrets/$file" "$private/$file"
done
for name in radius_db_password radius_secret; do
  value=$(cat "/run/secrets/$name")
  case "$value" in *[!0-9a-f]*|'') exit 1 ;; esac
  [ "${#value}" -eq 64 ] || exit 1
  printf '%s = "%s"\n' "$name" "$value" > "$private/$name"
  chown freerad:freerad "$private/$name"
  chmod 0400 "$private/$name"
done
exec freeradius -f -l stdout "$@"
