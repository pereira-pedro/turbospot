# Turbospot package upgrade matrix

[Modernization plan](modernization-plan.md) · Baseline `9e7f9fc6` · Registry snapshot on 23 December 2026

**Implemented locally.** Both manifests and v3 lockfiles now reflect the target columns below. The API has nine direct dependencies and the UI has 24, including development tools. Clean strict installs, tests and Linux image builds passed. The original ranges, v1 resolutions and undeclared imports describe baseline `9e7f9fc6`.

The direct dependency review found one newer incompatible npm default, TypeScript 7.1.2. The UI uses 6.0.3 to satisfy Angular 22. Indirect dependencies still include older versions required by their parents. The optional WebAssembly resolver conflict and deprecated builder dependency below remain open. No incompatible overrides were applied.

**All 60 baseline npm declarations are covered.** The migration upgraded 17 in place, retired or replaced 43 and added 16 direct declarations. For future updates, recheck the [npm registry](https://registry.npmjs.org/) and peer requirements. Pin compatible stable releases in each manifest and regenerate the applicable lockfile.

## Baseline dependencies

The original UI contained all 39 names and shared the same ranges as the 21 API entries. The baseline UI lock column comes from the original Angular lockfile. No original API lock was available. See the current [UI manifest](../angular/package.json), [UI lock](../angular/package-lock.json), [API manifest](../node/package.json) and [API lock](../node/package-lock.json). A dash means the API does not currently declare that dependency. Numbers in target columns are new direct pins.

| Package | Baseline range | UI lock | UI target or action | API target or action |
| --- | --- | --- | --- | --- |
| `@angular/animations` | `^8.0.0` | `8.0.0` | Replace legacy triggers with CSS and native animation bindings | — |
| `@angular/cdk` | `^8.0.0` | `8.0.0` | `22.3.4` | — |
| `@angular/common` | `~8.0.0` | `8.0.0` | `22.3.4` | — |
| `@angular/compiler` | `~8.0.0` | `8.0.0` | `22.3.4` | — |
| `@angular/core` | `^8.0.0` | `8.0.0` | `22.3.4` | — |
| `@angular/forms` | `~8.0.0` | `8.0.0` | `22.3.4` | — |
| `@angular/material` | `^8.0.0` | `8.0.0` | `22.3.4` | — |
| `@angular/platform-browser` | `~8.0.0` | `8.0.0` | `22.3.4` | — |
| `@angular/platform-browser-dynamic` | `~8.0.0` | `8.0.0` | Replace with standalone bootstrap | — |
| `@angular/router` | `~8.0.0` | `8.0.0` | `22.3.4` | — |
| `core-js` | `^2.5.4` | `2.6.9` | Remove after browser support check | Remove browser polyfill |
| `crypto-js` | `^3.1.9-1` | `3.1.9-1` | Remove unused dependency | Remove unused dependency |
| `express` | `^4.17.1` | `4.17.1` | Remove server code from UI manifest | `5.3.0` |
| `hammerjs` | `^2.0.8` | `2.0.8` | Remove import after touch checks | Remove gesture library |
| `jsonwebtoken` | `^8.5.1` | `8.5.1` | Remove server dependency | `9.0.3` |
| `mysql2` | `^1.6.5` | `1.6.5` | Remove database driver | Replace with `mariadb` |
| `rxjs` | `~6.5.2` | `6.5.2` | `7.8.2` | Remove unused dependency |
| `tslib` | `^1.9.0` | `1.9.3` | `2.9.1` | Remove unused helpers |
| `zone.js` | `~0.9.1` | `0.9.1` | Remove polyfills after zoneless tests | Remove browser dependency |
| `@angular-devkit/build-angular` | `~0.800.0` | `0.800.1` | Replace with `@angular/build` | — |
| `@angular/cli` | `~8.0.1` | `8.0.1` | `22.3.2` | — |
| `@angular/compiler-cli` | `~8.0.0` | `8.0.0` | `22.3.4` | — |
| `@angular/language-service` | `~8.0.0` | `8.0.0` | `22.3.4` | — |
| `@types/jasmine` | `~2.8.8` | `2.8.16` | Replace with Vitest types | — |
| `@types/jasminewd2` | `~2.0.3` | `2.0.6` | Remove WebDriver types | — |
| `@types/node` | `~8.9.4` | `8.9.5` | `26.6.12` | — |
| `codelyzer` | `^5.0.1` | `5.1.0` | Replace with `angular-eslint` | — |
| `jasmine-core` | `~2.99.1` | `2.99.1` | Replace with Vitest | Use `node:test` |
| `jasmine-spec-reporter` | `~4.2.1` | `4.2.1` | Use Vitest reporter | Use built-in reporter |
| `karma` | `~4.0.0` | `4.0.1` | Replace with Vitest | Use `node:test` |
| `karma-chrome-launcher` | `~2.2.0` | `2.2.0` | Use Playwright for browser tests | Remove browser tooling |
| `karma-coverage-istanbul-reporter` | `~2.0.1` | `2.0.5` | Replace with `@vitest/coverage-v8` | Use Node coverage |
| `karma-jasmine` | `~1.1.2` | `1.1.2` | Remove adapter | Remove adapter |
| `karma-jasmine-html-reporter` | `^0.2.2` | `0.2.2` | Use Vitest reporter | Use built-in reporter |
| `nodemon` | `^1.19.1` | `1.19.1` | Remove stale server script | Use `node --watch` |
| `protractor` | `~5.4.0` | `5.4.2` | Replace with `@playwright/test` | Move browser tests to UI |
| `ts-node` | `~7.0.0` | `7.0.1` | Remove legacy test runner hook | Remove unused loader |
| `tslint` | `~5.11.0` | `5.11.0` | Replace with ESLint | Replace with ESLint |
| `typescript` | `~3.4.5` | `3.4.5` | `6.0.3` | Remove unused compiler from JS API |

Angular 22 requires TypeScript **6.0.x**. Version 6.0.3 is the newest stable patch in range. The registry default 7.1.2 is outside both the Angular compiler and TypeScript ESLint peer ranges. Align CLI and build packages on their own patch line. Keep Material and CDK on the same patch. [Angular version compatibility](https://angular.dev/reference/versions) · [Compiler peer metadata](https://registry.npmjs.org/@angular%2Fcompiler-cli/22.3.4)

## New direct dependencies

Install `argon2`, `debug` and `mariadb` as API runtime dependencies. The rest of the additions are development dependencies. The legacy API imported `body-parser` transitively. The new API uses `express.json()` and `express.urlencoded({ extended: false })` and tests both content types. Keep `@types/node` in the UI development dependencies. The MariaDB connector brings its own dependency on `@types/node` into the JavaScript API.

| Package | Add to UI | Add to API | Purpose |
| --- | --- | --- | --- |
| `@angular/build` | `22.3.2` | — | Application builder and test runner |
| `@eslint/js` | `10.0.1` | `10.0.1` | Shared JavaScript lint rules |
| `@playwright/test` | `1.66.1` | — | End-to-end tests with matching browser binaries |
| `@vitest/coverage-v8` | `5.1.2` | — | Coverage matched to Vitest |
| `angular-eslint` | `22.9.0` | — | Angular and template lint rules |
| `argon2` | — | `0.45.3` | Separate admin password verification, subject to native build tests |
| `debug` | — | `4.4.3` | Declare the existing direct import in `node/server.js` |
| `eslint` | `10.17.0` | `10.17.0` | Lint both projects independently |
| `globals` | — | `17.15.1` | Node environment names in ESLint |
| `jsdom` | `31.3.0` | — | DOM for component tests |
| `mariadb` | — | `3.5.6` | [MariaDB Connector/Node.js](https://registry.npmjs.org/mariadb/3.5.6) for the API pool, TLS and parameterized queries |
| `supertest` | — | `7.3.2` | HTTP contract tests |
| `typescript-eslint` | `8.77.0` | — | Parser and TypeScript rules |
| `vitest` | `5.1.2` | — | Component and service tests |

The Playwright CLI skill is separate from the application test runner. Keep skill provenance in [skills-lock.json](../skills-lock.json). Never use the skill's CLI version as the version for `@playwright/test`.

## Transitive dependencies and acceptance

The v1 UI lock contains 1,176 dependency entries and 890 distinct names. The isolated candidate v3 UI lock has 572 entries excluding the project root. Of the original 890 names, **774 disappear, 108 move entirely to newer versions and eight retain at least one original version**. Counts include optional packages. Repeat this comparison on the final lockfile.

For each of those 108 upgrades the lowest candidate version exceeds the highest old version. Nine still occur on multiple major versions. Check the parent requirements for `@babel/parser`, `@babel/types`, `ajv`, `ansi-styles`, `chokidar`, `convert-source-map`, `ignore`, `string-width` and `wrap-ansi` before deduplicating.

| Unchanged UI resolution | Example parent | Latest stable snapshot | Required action |
| --- | --- | --- | --- |
| `get-caller-file@2.0.5` | `yargs` | 2.0.5 | Already current |
| `imurmurhash@0.1.4` | `eslint` | 0.1.4 | Already current |
| `is-extglob@2.1.1` | `is-glob` | 2.1.1 | Already current |
| `require-from-string@2.0.2` | `ajv` | 2.0.2 | Already current |
| `safer-buffer@2.1.2` | `iconv-lite` | 2.1.2 | Already current |
| `isexe@2.0.0` | `which@2.0.2` | 4.0.0 | Resolve the `cross-spawn` → `which` chain requiring 2.x |
| `json-schema-traverse@0.4.1` | ESLint's `ajv@6.15.0` | 1.0.0 | Update or replace the parent requiring 0.4.x |
| `source-map@0.6.1` | `source-map-support@0.5.21` | 0.8.0 | Update or replace the parent requiring 0.6.x |

- **Resolve before closing the upgrade.** Run `npm outdated --all`, `npm ls --all` and `npm explain <name>` in both projects. Compare every locked version with its newest compatible release. Upgrade parents or replace obsolete tools to address the last three rows. Keep any unresolved package visible in the release checklist. Avoid forcing incompatible majors into another package's dependency range. The 188-entry API lock is a new resolution. Obtain an existing deployment inventory for a true before-and-after comparison.
- **Check the optional WebAssembly dependency.** Generating a fresh Angular lock with `--strict-peer-deps` failed at `@oxc-parser/binding-wasm32-wasi@0.158.0`. It pins `@emnapi/core@2.0.0-alpha.6`, outside the peer range declared by `@napi-rs/wasm-runtime@1.2.7`. The normal npm resolver produced a lock that passed strict `npm ci`. Retest fresh strict resolution with the next compatible builder patch or a tested upstream fix. Keep this open until it passes. Avoid `--force` and `--legacy-peer-deps`. [Binding metadata](https://registry.npmjs.org/@oxc-parser%2Fbinding-wasm32-wasi/0.158.0) · [Runtime metadata](https://registry.npmjs.org/@napi-rs%2Fwasm-runtime/1.2.7)
- **Track deprecations.** The candidate UI lock still pulls deprecated `dts-resolver@3.0.0` through `@angular/build` → `rolldown-plugin-dts@0.30.1`. Recheck that parent chain with each builder update.

### How to verify each proposed lock

The review used Node 26.15.1 and npm 12.2.3. Repeat with the current `node:latest` and npm release. Run these checks independently in clean, disposable copies of `angular/` and `node/` after applying the target manifest. Start without a lockfile for the fresh resolution check. Repeat the clean install from the exact lockfile intended for review.

```sh
npm install --package-lock-only --ignore-scripts --engine-strict --strict-peer-deps
npm ci --ignore-scripts --engine-strict --strict-peer-deps
npm ls --all
npm outdated --all --include=dev --include=optional
```

Treat a failed resolution as a blocker. Investigate every outdated row, including packages introduced by the new toolchain. Compare the lockfile itself for platform-specific packages skipped on the test host. After reviewing install scripts, repeat the install and build in each target Linux image. Record the resolved versions, parent chains, deprecations and test results with the change.

## Runtimes, images and system packages

Use the [latest Compose plugin](https://github.com/docker/compose/releases/latest) in development and CI. The local plugin matched the published release, **5.8.1**, at review. Migrate the project configuration as described in the [Compose and MariaDB rollout](modernization-plan.md#4-modernize-docker-compose-and-migrate-to-mariadb).

| Component | Baseline declaration | Proposed disposition |
| --- | --- | --- |
| API runtime and UI builder | Two `node:11` images | Use `node:latest` in each Node stage. Check [Angular compatibility](https://angular.dev/reference/versions) and provision the latest npm explicitly. At review [Node 26.15.1](https://nodejs.org/dist/index.json) bundled npm 11.21.3 and the tested [npm release](https://registry.npmjs.org/npm/12.2.3) was 12.2.3. Verify native Argon2 loading in the production image. |
| UI server | Angular dev server on port 4200 | Use `nginx:latest` for static output. Proxy `/api` and support deep links. |
| Database | `mysql:latest` and a host data directory | Use [`mariadb:latest`](https://hub.docker.com/_/mariadb) on a fresh volume. Port schema, routines, users and TLS settings. Migrate application data by logical export and import. |
| FreeRADIUS | `alpine:latest` with unpinned `freeradius`, `freeradius-mysql`, `freeradius-eap` | Use [`freeradius/freeradius-server:latest`](https://hub.docker.com/r/freeradius/freeradius-server). Verify EAP and `rlm_sql_mysql` support for MariaDB, including the SQL client library, TLS and accounting queries. |
| RADIUS utilities | Unpinned `nano`, `shadow`, `rsyslog`, `openssl` and blanket `apk upgrade` | Remove the editor and UID rewriting. Use the supported service user. Move logging to redacted container output and test the existing log destination before retiring rsyslog. Verify TLS library versions in the image inventory. |
| Certificate utility | Debian Jessie and unpinned OpenSSL | Use `alpine:latest` with current OpenSSL in a development-only profile. The reviewed package was [OpenSSL 3.5.10-r0](https://pkgs.alpinelinux.org/package/v3.25/main/x86_64/openssl). Provision production trust independently. |
| Legacy Python helper | `radius/password_sha256_gen.py` | Only standard library imports. Confirm callers and retire this duplicate credential helper after replacing its operational use. |

### Image update policy

1. **Always resolve the latest images.** Use explicit `:latest` tags for every upstream `image:` and Dockerfile `FROM`. Set [`pull_policy: always`](https://docs.docker.com/reference/compose-file/services/#pull_policy) for registry services. Use [`build.pull: true`](https://docs.docker.com/reference/compose-file/build/#pull) for locally built services. Check the latest Compose release before each rollout.
2. **Refresh before testing.** Validate the configuration with `docker compose --env-file .env.example config --quiet`. With the proposed configuration in an isolated CI project, run `docker compose pull --ignore-buildable --policy always` and [`docker compose build --pull`](https://docs.docker.com/reference/cli/docker/compose/build/). Include the development certificate profile when validating that job.
3. **Check again before deployment.** Compare current upstream digests with the ones tested. If any moved, rebuild and retest before promotion. Rehearse database version changes against an isolated restore first. If the latest release breaks compatibility, stop the rollout and resolve it. Keep the running deployment intact.
4. **Record evidence and rollback assets.** Save the resolved digests, locally built image IDs, per-platform software inventories and prior working artifacts with each release. Keep a recoverable database backup. A mutable tag cannot identify a previous build.

### Latest image snapshot

These Docker Hub indexes all listed Linux amd64 and arm64 on 23 December 2026. The digests document the lookup only. Continue using the latest tags in the configuration.

| Upstream image | Release observed | Index digest at review |
| --- | --- | --- |
| [node:latest](https://hub.docker.com/v2/repositories/library/node/tags/latest) | 26.15.1 | `sha256:92161bd46fb90ae229ff170d73c37f231bb152f52d2264b72b8ac5d00c760f21` |
| [mariadb:latest](https://hub.docker.com/v2/repositories/library/mariadb/tags/latest) | 13.1.2 | `sha256:396c449ce655b679f6abca2ecbcf7c2dfe1df233b3f22d83f2db17d5fcd1006c` |
| [nginx:latest](https://hub.docker.com/v2/repositories/library/nginx/tags/latest) | [1.31.11](https://github.com/docker-library/official-images/blob/master/library/nginx) | `sha256:d7651a0bea498cc758e97b83fd83bfd43971169f4a5ef8009ccda1cec48813e7` |
| [alpine:latest](https://hub.docker.com/v2/repositories/library/alpine/tags/latest) | 3.25.1 | `sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e` |
| [freeradius/freeradius-server:latest](https://hub.docker.com/v2/repositories/freeradius/freeradius-server/tags/latest) | 3.2.11 | `sha256:41846934e7c38c17ac43be6a9e66413849a63d76d6457c1683822063f8392219` |
