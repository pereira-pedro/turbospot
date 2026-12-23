# Deployment and migration

## Prepare an isolated stack

Keep each installation in its own Compose project. Use a new project name for MariaDB. Never mount `mysql/data` into MariaDB. The [Compose file](../docker-compose.yml) uses new, project-scoped data and socket volumes. Only HTTPS and RADIUS UDP ports are published, on loopback by default. Change the bind addresses only for approved interfaces and restrict UDP traffic to enrolled network access servers.

Use the latest Compose plugin and upstream `:latest` images. Before each deployment, run the following in a staging environment equivalent to production.

```bash
docker compose version
docker compose --env-file .env.example config --quiet
docker compose pull --ignore-buildable --policy always
docker compose build --pull --provenance=mode=min --sbom=true
bash tests/run.sh
```

Record the registry digests from the builds, the local image IDs, per-platform inventories and the source revision. Compare current registry digests at promotion time. If an upstream tag changed, rebuild and retest. Check a database engine change against a restored copy before starting it on a persistent volume. Preserve the previous working images and backups for rollback.

## Provision secrets

Point `TURBOSPOT_SECRETS` at a restricted directory outside source control. Use one file per [Compose secret](https://docs.docker.com/compose/how-tos/use-secrets/). Supply independent values from your secret manager. Only use the generator for local tests. It creates disposable certificates valid for 90 days and discards the CA keys.

| Files | Required material |
| --- | --- |
| `db_root_password` | High-entropy MariaDB root password. Root is limited to the local socket. |
| `api_db_password`, `radius_db_password`, `radius_secret` | Three distinct, randomly generated 64-character lowercase hexadecimal values. The last is for the local RADIUS client. |
| `jwt_key` | Independent random signing secret with at least 32 bytes of entropy. Rotation expires sessions. |
| `db_ca`, `db_cert`, `db_key` | Database CA, server certificate valid for DNS name `mariadb` and key. |
| `api_cert`, `api_key`, `radius_cert`, `radius_key` | Separate client identities signed by the database CA, with client authentication usage. |
| `eap_ca`, `eap_cert`, `eap_key` | EAP trust chain and server identity for the name configured on supplicants. Development uses `radius.local`. |
| `web_cert`, `web_key` | HTTPS chain and key for the public UI host. Set `WEB_HOST` to a matching DNS name for the readiness check. |

Use PEM certificates and noninteractive private keys protected by the runtime secret store. Rotate credentials previously tracked in Git, including historical environment values, the SFTP profile and CA material. Distribute new client trust before retiring the old CA. Verify old identities are rejected. Untracking credentials cannot revoke them or erase prior commits. Never restore compromised keys during rollback.

## Replace an existing MySQL installation

1. **Inventory and backup.** Record the real database version, schema, SQL modes, time zone, collations, procedures, scheduled jobs, highest IDs and open sessions. Identify active EAP methods, realm handling, static clients and `nas` entries. Take an encrypted backup, test a restore and keep the original volume intact. Rehearse on an isolated source restore first.
2. **Prepare the source.** Create a TLS-only read account with SELECT on the nine application tables. Supply its connection files in a directory outside the checkout, readable only by the operator. File names are `host`, `user`, `password`, `ca`, `cert` and `key`. The host must resolve from the import container and match the server certificate. The importer uses the `radius` schema on port 3306. Use transactional tables, stop writes and schema changes for the final copy, and drain or buffer incoming accounting events.
3. **Start only the new database and migrate the schema.** Use a fresh project and the secret files above. Run the existing migration files in order through the migration job. Add new numbered migrations for future changes. The job records completed versions and reconciles service accounts each time it runs.

```bash
docker compose up -d --wait mariadb
docker compose run --rm --no-deps migrate
```

4. **Transfer data.** Set `LEGACY_CONNECTION_DIR` to the absolute source configuration directory. The [importer](../node/import-legacy.js) streams allowlisted application tables from a read-only snapshot into an empty target in one transaction. It compares counts and ordered content digests before commit. Credentials and row values stay out of progress output. It skips server users, grants and routines, blanks old post-auth passwords and redundant non-admin verifiers, and disables the historical seeded `admin` web credential. Resolve duplicate or orphaned network credentials on the isolated copy before retrying. Never clear a populated target automatically.

```bash
docker compose -f docker-compose.yml -f mariadb/import.yaml run --build --rm --no-deps import-legacy
```

5. **Verify before opening access.** Compare counts, auto-increment positions, name uniqueness, RADIUS attributes, NAS clients, session timestamps and historical accounting against the approved snapshot. Correct any source high-water marks above the largest surviving IDs before creating new accounts. Set `RADIUS_REALM` to the local DNS suffix used by clients. The shipped EAP profile is TTLS with PAP. Test the actual access points and supplicants. Enroll external clients through the restricted `nas` table with individual shared secrets and restart RADIUS after changes.
6. **Recover administrative access.** Start just the API with `docker compose up -d --wait api`. For an imported `admin` account, pipe a fresh password from a trusted source into `docker compose exec -T api node bootstrap.js --rotate admin`. This replaces only the web verifier and invalidates earlier sessions. Rotate all exposed accounts separately. Other compatible legacy admin verifiers upgrade to Argon2id on successful login. If no administrators exist, use the [first-user command](../README.md#start-a-new-development-stack).
7. **Pilot the cutover.** Run `docker compose up -d --wait`. Check the guarded UI, edit without a password, explicit reset, rollback on duplicate, role demotion, login rename, EAP accept and reject, accounting start and stop and deletion. Compare failures and accounting volume to the baseline before resuming writes. Confirm both clients reconnect after a database restart. Retire the temporary import credentials.

The first administrator has web access only. The API stores an Argon2id verifier for web authentication. Network access has a separate salted verifier in RADIUS. Supply the optional network password when an administrator also needs network access. Blank fields preserve existing credentials. A promotion requires a new web password, and a web-only account needs a network password when changing to a network-only role. Rotate both credentials if an old deployment used the same password for both.

## Rollback

Stop the pilot on lost records, unexpected access, authorization failures or accounting gaps. Quiesce both writers. Retain the MariaDB copy and protected evidence. Reconcile or replay all accepted writes and buffered accounting events into a restored source copy before switching clients back. Verify the last compatible API and UI images, RADIUS settings and fresh trust chain against that copy. Never point either engine at the other's data directory. Keep write access suspended until both data and authentication checks pass.
