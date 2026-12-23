---
name: turbospot-upgrade
description: Plan or implement Turbospot upgrades across Angular, Express, MariaDB, FreeRADIUS and Docker Compose with staged verification and rollback.
---

# Turbospot upgrades

Start with [the implementation status](../../../docs/modernization-plan.md), the actual manifests and the current lockfiles. The audit describes the pre-migration baseline. Use the latest compatible npm versions and independent locks for `node` and `angular`. Check Angular, CLI, Material, RxJS, TypeScript and Node compatibility together.

Use `:latest` for all upstream Docker images, refresh build bases and registry services and compare digests before release. If a tag moves, rebuild and retest. Record resolved versions, CI results and rollback evidence. Rehearse database changes on a separate restore before upgrading persistent data.

Use the regression skill to compare baseline and candidate behavior, including the production bundle. Use the stack skill for the MariaDB migration job, TLS and RADIUS checks. Verify admin roles, API contracts, account lifecycle, EAP and accounting before switching traffic.

Follow [the deployment guide](../../../docs/deployment.md) for staging, migration and rollback. Preserve the previous working images, backups and client trust. Never use the original MySQL directory as a MariaDB volume.
