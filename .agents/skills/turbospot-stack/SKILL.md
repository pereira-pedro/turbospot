---
name: turbospot-stack
description: Check the Turbospot Docker Compose stack, MariaDB schema, secrets, certificates and FreeRADIUS authentication and accounting.
---

# Turbospot stack

Run `python3 -B .agents/skills/turbospot-stack/scripts/preflight.py` from the repository root. This checks local inputs, file tracking, shell syntax and Compose with the sanitized template. Never print real secrets, rendered Compose settings, certificate contents or raw debug logs.

Follow [deployment instructions](../../../docs/deployment.md). Use a new Compose project for testing. Keep live volumes, published ports and production trust outside tests. The default stack publishes HTTPS and two RADIUS UDP ports on loopback. MariaDB and the API are internal. Use `bash tests/run.sh` after installing the locked UI and Playwright browser to test a disposable project.

- Check `mariadb/server.sh`, the shared socket, `mariadb/migrate.sh` and numbered migrations. The API and RADIUS start after migration success. Check both accounts with verified TLS, also after a database restart.
- Trace `radius/config/default`, `eap`, `inner-tunnel` and `sql`. The mysql SQL dialect uses MariaDB. Verify EAP-TTLS with PAP, failure paths, NAS clients and accounting. Treat EAP identity separately from SQL client identity.
- Inspect runtime secret mounts and service DNS names. The development profile generates disposable certificates only into an empty directory. Never use development certificates for production.
- Use `node/import-legacy.js` only with an authorized read-only restore and fresh target. Never attach a MySQL data directory to MariaDB.
