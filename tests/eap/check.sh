#!/bin/sh
set -eu
umask 077
read -r login
read -r password
case "$login" in *[!a-z0-9@.]*|'') exit 2 ;; esac
case "$password" in *[!a-z0-9]*|'') exit 2 ;; esac
cat > /dev/shm/network.conf <<EOF
network={
  key_mgmt=WPA-EAP
  eap=TTLS
  identity="$login"
  anonymous_identity="anonymous"
  password="$password"
  ca_cert="/run/secrets/eap_ca"
  domain_suffix_match="radius.local"
  phase2="auth=PAP"
}
EOF
# The supplicant's debug stream contains credentials. Keep it inside this disposable container.
eapol_test -c /dev/shm/network.conf -a 127.0.0.1 -s "$(cat /run/secrets/radius_secret)" \
  -t 10 > /dev/shm/outcome 2>&1 || true
if grep -qx SUCCESS /dev/shm/outcome; then
  echo accepted
elif grep -q 'Access-Reject' /dev/shm/outcome; then
  echo rejected
else
  echo 'No EAP result' >&2
  exit 1
fi
