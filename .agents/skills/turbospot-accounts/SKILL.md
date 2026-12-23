---
name: turbospot-accounts
description: Maintain Turbospot account integrity across Express, MariaDB procedures, admin authentication, FreeRADIUS credentials, and logical migration.
---

# Turbospot accounts

Trace protected operations from `node/routes/users.js` through the controller, `node/models/user.js` and `mariadb/sql/003-routines.sql`. Check the corresponding client in `angular/src/app/users.ts`. Preserve the API response contracts.

- Only the login endpoint accepts anonymous users. Verify signed ID, expiry, current role and session version on protected operations. Prevent self-deletion and self-demotion. Reject conflicting IDs.
- Enforce role, length and bounded positive pagination inputs before SQL calls. Bind values and sort by name and ID. Check the stored procedure's returned ID against the actual row.
- Preserve both credentials on an untouched edit. An explicit editor reset must confirm the new password. Verify admin Argon2id upgrades, independent admin rotation and per-account salted RADIUS credentials. Avoid printing tokens, hashes, SQL errors or passwords.
- The outer procedure owns the transaction. Lock by ID and move related RADIUS records using the original login. Keep historical accounting and unrelated attributes. Verify duplicate rollback, old-login rejection, new-login acceptance and deletion. Add new numbered migrations for changes to deployed databases.

Run the account and HTTP tests in `node/test` and use the isolated `tests/run.sh` for actual SQL, EAP and browser behavior.
