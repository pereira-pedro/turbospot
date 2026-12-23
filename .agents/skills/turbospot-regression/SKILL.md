---
name: turbospot-regression
description: Run and compare API, authorization, MariaDB, FreeRADIUS EAP and browser checks for Turbospot.
---

# Turbospot regression checks

Use equivalent synthetic fixtures when comparing revisions. Record pre-existing failures separately. Keep service secrets, request contents, packet captures and browser state out of reports.

## Offline model checks

Run the [account contract suite](scripts/account-contracts.cjs) from the root with `node --test .agents/skills/turbospot-regression/scripts/account-contracts.cjs` after installing the locked API dependencies. It delegates to `node/test/accounts.test.js`. Keep behavioral expectations when changing the adapter.

## Integration coverage

- Run `bash scripts/check.sh` for the two locked installs, dependency trees, lint, model and HTTP tests, UI tests and production build. Supertest needs a loopback listener.
- Follow the root README to install the matching Playwright browser. Run `bash tests/run.sh` with Docker Compose to build a temporary stack. This tests login, access denials, administrator recovery, aborted writes, rename, reset, deletion, EAP-TTLS/PAP, accounting, pagination and the Portuguese browser journey. The import rehearsal checks rollback and populated-target refusal.
- For manual journeys use the Playwright CLI skill with disposable accounts. Keep session state and traces outside Git. Verify deployment-specific EAP methods, certificates and NAS profiles separately.
- Document unrun checks and any remaining release risks. Never run tests against live volumes.
