#!/bin/sh
set -eu
export MYSQL_PWD="$(cat /run/secrets/db_root_password)"
sql() {
  mariadb --protocol=socket -uroot --batch --skip-column-names radius "$@"
}
sql -e 'CREATE TABLE IF NOT EXISTS schema_versions (version varchar(128) PRIMARY KEY, applied_at timestamp DEFAULT CURRENT_TIMESTAMP)'
for file in /migrations/sql/[0-9]*.sql; do
  version=$(basename "$file")
  if [ "$(sql -e "SELECT COUNT(*) FROM schema_versions WHERE version='$version'")" = 0 ]; then
    sql < "$file"
    sql -e "INSERT INTO schema_versions(version) VALUES('$version')"
    echo "Applied $version"
  fi
done

# Read only high-entropy hex values. Never put passwords in arguments or logs.
for account in api radius; do
  password=$(cat "/run/secrets/${account}_db_password")
  case "$password" in *[!0-9a-f]*|'') exit 1 ;; esac
  [ "${#password}" -eq 64 ] || exit 1
  sql 2>/dev/null <<SQL
CREATE USER IF NOT EXISTS '$account'@'%' ACCOUNT LOCK;
ALTER USER '$account'@'%' IDENTIFIED BY '$password' REQUIRE X509 ACCOUNT UNLOCK;
SQL
done
sql < /migrations/sql/grants.sql
