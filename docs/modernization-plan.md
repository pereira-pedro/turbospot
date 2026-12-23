# Turbospot modernization plan

**23 December 2026 · Baseline `9e7f9fc6` · Implemented and tested locally**

## Implementation status

The [Compose stack](../docker-compose.yml), [API](../node/package.json), [Angular UI](../angular/package.json), [versioned MariaDB migrations](../mariadb/migrate.sh) and [FreeRADIUS configuration](../radius/config/sql) are implemented. The [deployment guide](deployment.md) covers installation and the production cutover. The checklist below distinguishes local implementation from work requiring deployment evidence.

| Verification | Observed result |
| --- | --- |
| [Clean builds and tests](../scripts/check.sh) | Both locked installs, dependency trees, lint, 11 Node tests, three Angular tests and the production build passed. Initial UI output was about 294 kB, below the 500 kB warning. |
| [Disposable integration run](../tests/run.sh) | HTTPS, TLS failures, database grants, admin access and recovery, account changes, rollback, EAP-TTLS/PAP, start and stop accounting and the Chromium journey passed. Verified 45 distinct users across three pages. Both SQL clients recovered after a database restart. |
| [Logical migration](../node/import-legacy.js) | Tested a synthetic nine-table MySQL 26.10.0 source and MariaDB 13.1.2 target over TLS. Separately verified rollback and rejection of populated targets using disposable MariaDB schemas. |
| Release work | Credential and CA rotation, a protected restore of real data, actual NAS and EAP profiles, release inventories on each shipping architecture, CI on the remote runner and production cutover remain open. No deployed service or live data was changed. |

## Rollout plan

Replace MySQL with **MariaDB** and move the stack to the current Docker Compose specification. Use **`:latest` for every upstream image** and refresh it for every build and deployment. Stabilize account changes first, then upgrade the API and port the eight Angular components. Rehearse the database cutover and the FreeRADIUS upgrade separately.

[Complete package and image matrix](package-upgrades.md) · [Baseline findings](audit.md)

## Target and definition of done

| Layer | Starting point | Proposed target |
| --- | --- | --- |
| API | Node 11, Express 4, mysql2, missing API lock | `node:latest` (26.15.1 at review), npm 12.2.3, [Express 5.3.0](https://expressjs.com/en/guide/migrating-5/), [MariaDB Connector/Node.js 3.5.6](https://registry.npmjs.org/mariadb/3.5.6), jsonwebtoken 9.0.3 |
| UI | Angular 8, Webpack 4, TypeScript 3.4 | Angular, Material and CDK 22.3.4, CLI and builder 22.3.2, [TypeScript 6.0.3](https://angular.dev/reference/versions), RxJS 7.8.2 |
| Tests | No API test script, starter Protractor example | Node test runner, Supertest, [Vitest](https://angular.dev/guide/testing), Playwright |
| Services | MySQL, Alpine with FreeRADIUS packages, Debian Jessie | `mariadb:latest`, `freeradius/freeradius-server:latest`, `nginx:latest` and `alpine:latest` for development certificates |
| Orchestration | Legacy `version: "3"` and service links | [Latest Docker Compose](https://github.com/docker/compose/releases/latest) (5.8.1 at review), service DNS, readiness checks and runtime secrets |

Every existing declaration must be updated, replaced or removed. The [matrix](package-upgrades.md) assigns an action to all 39 UI and 21 API declarations. Pin compatible stable npm packages, commit separate lockfiles and rebuild every image with current system packages. Image versions and digests in the matrix document the review date. Refresh them using the [image update policy](package-upgrades.md#image-update-policy) at implementation and release.

**Completion requires evidence.** Every retained direct package must move off its legacy version. Account for all transitive copies and image packages, including optional and development dependencies. Identify anything still outdated, fix the parent chain or replace the package. A dependency already at its newest release needs no artificial version bump. Keep unresolved upgrades open.

Keep the account fixes, API upgrade, credential migration, UI port, database upgrade and RADIUS image change independently releasable. For each change, record the starting revision, manifests, locks, image digests, test results and rollback procedure. Stop the rollout if a previously passing check fails.

## 1. Establish a safe baseline and fix account behavior

- [ ] Record the deployed image digests, database version and schema, active EAP methods, certificate consumers and service dependencies. Capture a protected backup and prove a restore into an isolated volume before database work.
- [ ] Reproduce the [offline account checks](../.agents/skills/turbospot-regression/SKILL.md#offline-model-checks) on Node 26. Create a disposable MySQL and RADIUS environment matching the deployed versions. Use synthetic accounts and mount test certificates to cover the missing `radius/keys/` input. Keep live volumes, credentials and clients out of this environment.
- [ ] Remove credential logging. Coordinate replacement of any active tracked keys and SFTP credentials. Provision runtime secrets, migrate client trust before retiring the old CA and remove sensitive files from tracking and build contexts. Preserve the ignored local `.env` and the sanitized template. [Compose secrets](https://docs.docker.com/compose/how-tos/use-secrets/)
- [x] Add regression coverage for edits, authorization, renames, rollback, pagination and returned account IDs. Correct blank and omitted password handling before hashing. Use the URL ID, reject conflicting body IDs and verify current admin permissions. Fix the JWT identity mismatch.
- [x] Lock the original login inside a single transaction. Update the correct RADIUS rows, preserve accounting history and roll back all writes on failure. Reconcile pre-existing orphan records in a restored copy before changing live data.
- [x] Fix bounded, ordered pagination and return a filtered total. Keep the existing response fields while the UI migrates.

**Exit check.** All six offline checks pass. Integration tests confirm unchanged credentials after profile edits, an explicit reset, failed-write rollback, old-login rejection, new-login acceptance and deletion. Missing, expired and non-admin sessions cannot write. With 45 synthetic users, the pages contain 20, 20 and 5 distinct records.

## 2. Make installs repeatable and upgrade the API

- [x] In separate clean workspaces, exclude committed dependencies and build output. Capture an API baseline from its actual deployment inventory if available. A newly generated lock cannot reconstruct the deployed versions. Keep the legacy UI build environment isolated while the API moves to Node 26.
- [x] Copy both `package.json` and `package-lock.json` into each build stage before `npm ci`. The [API Dockerfile](../node/Dockerfile) currently copies only the manifest at this point. Use a separate `npm ci --omit=dev` for the API runtime and verify that the approved native install scripts work on Linux.
- [x] Upgrade the API with `node:latest` and the current npm release. Apply the API column of the matrix. Replace redundant middleware, declare direct imports and remove copied frontend tooling. Test Express 5 request parsing, async errors and JWT verification.
- [ ] Replace `mysql2` in [the pool](../node/dbconnection.js) with the [MariaDB connector](https://mariadb.com/docs/connectors/mariadb-connector-nodejs/connector-nodejs-promise-api). Convert the callback-based [user model](../node/models/user.js) and its callers together. Check pooled connections, stored procedure results, insert IDs and count serialization. Convert BigInt values to numbers only within the safe integer range. Run the same HTTP contracts against the isolated source database and MariaDB before switching traffic.
- [x] Correct the missing production database name. Use parameter bindings and least-privilege accounts. Replace the multi-statement create call with a single documented result and verify the returned ID. Disable multi-statement access once callers no longer need it.
- [ ] Once the API upgrade passes, separate admin credentials from network authentication. Add storage for [Argon2id admin passwords](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Deploy support for both formats before migrating admin accounts on successful login or reset. Preserve the working network verifier while testing client compatibility. Test recovery and rollback to a version that reads both formats before retiring legacy admin verification.

**Exit check.** A clean API install, production-only image, native dependency load and HTTP tests pass. Verify the old UI against the new API. Keep the last compatible API image available through the schema transition.

## 3. Port the Angular UI

This phase can proceed alongside the API upgrade once the HTTP contract is tested. The UI has three principal screens. A fresh workspace avoids carrying the Angular 8 builder through fourteen major transitions. If an in-place migration becomes necessary, use [one Angular major per step](https://angular.dev/reference/releases).

- [x] Create the new workspace alongside the legacy UI. Apply the matrix, use standalone bootstrap, preserve reactive forms and check [zoneless change detection](https://angular.dev/guide/zoneless). Remove obsolete polyfills and test gesture and dialog behavior.
- [x] Port login and session restoration, then the list and paginator, then create, edit and delete. Preserve Portuguese labels and routes. Use one authorization interceptor, a relative `/api` URL and HTTPS. Retain form data after errors. Once both routes share an origin, remove wildcard CORS and restrict direct access to the API and database.
- [x] Replace the starter test with browser coverage for guarded links, login, refresh, expiration, save failure, retry and deletion confirmation. Check keyboard navigation and narrow screens. Serve the production bundle through Nginx.
- [x] Once both clean installs work, untrack and ignore generated dependencies and output in a separate change. The reviewed UI tracks 56,150 such files. Keep source, manifests and locks.

**Exit check.** The actual port builds in production mode, passes component and browser tests and meets an agreed bundle budget. Switch traffic only after testing deep links and API proxying. Keep the previous static assets available for rollback.

## 4. Modernize Docker Compose and migrate to MariaDB

### Compose and container builds

- [ ] Use the latest Compose plugin locally and in CI. Validate [the current configuration](../docker-compose.yml) with `docker compose --env-file .env.example config --quiet`. Remove the [obsolete version field](https://docs.docker.com/reference/compose-file/version-and-name/) and replace `links` and fixed IP dependencies with service DNS. Update firewall rules, client grants and TLS certificate names before removing static addresses.
- [x] Replace `mysql_server` and its custom build with `mariadb:latest`. Create a **new named volume** at `/var/lib/mysql`. Keep the existing `./mysql/data` exclusively for the original server. Set `MARIADB_DATABASE=radius`, restrict root to localhost and supply `MARIADB_ROOT_PASSWORD_FILE` through a [runtime secret](https://docs.docker.com/compose/how-tos/use-secrets/). Update `.env.example` and remove obsolete `MYSQL_*` path settings after cutover.
- [x] Use [healthcheck.sh](https://mariadb.com/docs/server/server-management/automated-mariadb-deployment-and-administration/docker-and-mariadb/using-healthcheck-sh) with `--connect --innodb_initialized`. Start the schema migration job after `service_healthy`. Use [`service_completed_successfully`](https://docs.docker.com/compose/how-tos/startup-order/) to gate API and RADIUS startup on that job. Both clients must reconnect after a database restart.
- [x] Expose HTTPS and the intended RADIUS UDP ports only. Keep the database and API internal. Move `certs_generator` behind a development profile. Refresh every base image and remove secret build arguments and certificate copies from Dockerfiles.

The [isolated Compose check](compose.mariadb-check.yaml) runs only MariaDB with networking disabled and temporary storage. **Its data disappears on shutdown.** Production needs the persistent volume above. The [schema check](#reproduce-the-schema-check) below uses this example.

### Schema and data migration

- [ ] Follow the [MariaDB logical migration guide](https://mariadb.com/docs/server/server-management/install-and-upgrade-mariadb/migrating-to-mariadb/moving-from-mysql/mysql-to-mariadb-migration-the-master-guide). Inventory the deployed MySQL version, tables, routines, triggers, events, character sets, collations, SQL modes and time zone. Export a consistent, protected copy of the `radius` application data. Exclude server system tables, users and grants.
- [x] Port [server settings](../mariadb/server.sh) and [account bootstrap](../mariadb/sql/grants.sql). Remove MySQL-specific authentication options, general query logging and the fixed administrator seed. Provision individual accounts and TLS identities for the API and RADIUS. Limit table and routine access to each role. Test rejection of unauthorized writes, untrusted certificates and plaintext remote connections.
- [x] Migrate the [schema and four procedures](../mariadb/sql/003-routines.sql) under version control. Replace the hard-coded root definers with a locked routine owner. Grant only the table operations needed and explicit `EXECUTE` on each procedure. Test the three public calls as the API identity. Only the locked routine owner may call the password helper. Check collation-sensitive login uniqueness and preserve IDs, password verifiers, timestamps and accounting history.
- [ ] Test fresh initialization and a logical import into a separate empty MariaDB instance. Compare row counts, content checksums, next IDs and open sessions. Never mount a MySQL data directory in MariaDB.

### FreeRADIUS and cutover

- [x] Keep `rlm_sql_mysql` and the `mysql` dialect in [FreeRADIUS](../radius/config/sql) for the MariaDB protocol. Verify module availability and queries in `freeradius/freeradius-server:latest`. Use the MariaDB service DNS name and read-only certificate mounts. Separate EAP identity from SQL client identity. Check NAS clients and disable default debug mode.
- [ ] Test each client against both engines. Check old and new logins after renames, rejected credentials, deletion, EAP and accounting start and stop. Validate that neither client can access the other client's privileged operations.
- [ ] Pause API writes and drain or buffer accounting events before the final export. Reconcile data, switch both clients together and confirm the pilot before resuming writes. Keep the source intact and read-only. For rollback, stop new writes, reconcile and replay any accepted changes, then switch both clients back. Rehearse this sequence before the production window.

**Exit check.** Clean bootstrap, restored data, verified TLS, account behavior, accounting continuity and rollback all pass. A healthy database container alone cannot establish application readiness.

## 5. Release and maintain

- [ ] Gate changes on clean locked installs, lint, production builds, contract tests, disposable database and EAP tests, browser tests, dependency inventories and secret checks. Verify Linux amd64 and arm64 images if both will ship.
- [ ] Recheck the [remaining dependency issues](package-upgrades.md#transitive-dependencies-and-acceptance), including optional peers. Record the lockfile diff, image digests and restore evidence for the release.
- [ ] Pilot one change at a time. Compare login success, failed admin actions, database errors and accounting events against the baseline. Halt expansion on unexpected denials, unauthorized access, lost records or incomplete accounting. Roll back the affected application or restore the rehearsed database copy with write reconciliation. Keep rotated secrets in effect.
- [x] Configure weekly npm checks and check image freshness at every build and deployment. Group Angular framework, CLI and Material updates by compatible release line. Review alerts and test updates before merging.

## Historical checks before implementation

| Check | Result |
| --- | --- |
| Current source | TypeScript passed. The Angular 8 production build on Node 26.15.1 failed in Webpack with `ERR_OSSL_EVP_UNSUPPORTED`. |
| Existing offline tests | Two of six passed. Untouched passwords and pages two and three failed. Stack preflight flagged seven key filenames, the SFTP profile and the missing RADIUS build input. |
| Candidate npm projects | In temporary workspaces, both v3 locks passed strict peer and engine checks during `npm ci` with lifecycle scripts disabled. `npm ls --all` passed. Fresh strict UI lock generation still has an optional peer conflict. Linux platform checks were dry runs. |
| Candidate smoke tests | The API dependency imports succeeded on macOS ARM64. A disposable Angular 22 app with Material built and passed two starter tests. Its 534.43 kB initial bundle exceeded the default 500 kB warning threshold. |
| Compose and MariaDB | Compose 5.8.1 ran the isolated check against `mariadb:latest` (13.1.2). All nine tables and four routines loaded. Account creation failed with the original missing definer. A temporary locked owner with table grants and per-routine `EXECUTE` let all four procedures run on synthetic data. The test containers were removed. |
| Pending | The actual UI port, API integration with the MariaDB connector, application image builds, production install, restricted client grants, data transfer, browser journeys, TLS and EAP validation remain implementation work. |

This historical table records the planning phase. See the [implementation status](#implementation-status) for the current results.

### Reproduce the schema check

To reproduce the original failure, run this in Bash at the repository root with baseline commit `9e7f9fc6` available, Docker Compose and OpenSSL. It generates a temporary password, imports only the schema and counts routines with a missing owner. The baseline reports four. The implemented migrations replace those owners. Run `bash tests/run.sh` for current behavior.

```bash
(
  set -eu
  project="turbospot-mariadb-check-$(openssl rand -hex 6)"
  TURBOSPOT_CHECK_ROOT_PASSWORD=$(openssl rand -hex 32)
  export TURBOSPOT_CHECK_ROOT_PASSWORD
  compose_check() {
    docker compose --env-file /dev/null -p "$project" -f docs/compose.mariadb-check.yaml "$@"
  }
  compose_check config --quiet
  trap 'compose_check down --timeout 5' EXIT
  compose_check up --detach --wait --wait-timeout 120
  radius_sql() {
    compose_check exec -T mariadb sh -ec '
      export MYSQL_PWD="$(cat /run/secrets/root_password)"
      exec mariadb --protocol=socket -uroot --batch radius'
  }
  git show 9e7f9fc6:mysql/sql/radius_schema.sql | radius_sql
  radius_sql <<'SQL'
SELECT COUNT(*) AS missing_definers
FROM information_schema.routines AS r
WHERE r.routine_schema = 'radius'
  AND NOT EXISTS (
    SELECT 1 FROM mysql.user AS u
    WHERE CONCAT(u.User, '@', u.Host) = r.definer
  );
SQL
)
```
