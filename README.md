# TurboSpot

Portuguese administration for FreeRADIUS users. Angular serves three screens behind an HTTPS Nginx proxy. The Express API and FreeRADIUS connect to MariaDB with separate client certificates. The browser uses the same origin for the UI and `/api`.

## Start a new development stack

Use current Docker Compose and OpenSSL. Run from a fresh checkout. The development generator refuses to overwrite an existing secrets directory. Copy only the nonsecret settings you need from [.env.example](.env.example). Keep existing installations on the [migration path](docs/deployment.md#replace-an-existing-mysql-installation).

```bash
mkdir -p -m 700 secrets
docker compose --profile development run --rm --build --no-deps --user "$(id -u):$(id -g)" certs_generator
docker compose build --pull
docker compose up -d --wait
```

Set the first administrator password from a password manager via stdin. With Bash, use the following commands. Use 16 or more characters. The initial login is `admin` with web access only. A separate network password can be set in the editor.

```bash
read -rsp 'Initial password: ' initial_password
printf '%s\n' "$initial_password" | docker compose exec -T api node bootstrap.js
unset initial_password
```

Visit [https://localhost:8443](https://localhost:8443). The development web certificate is signed by the local test CA in `secrets/eap_ca`. Trust it only in an isolated development browser. Published ports default to loopback. Provision independent production certificates before any external use.

## Verify the code

The reviewed toolchain is Node 26.15.1 with npm 12.2.3. Each npm project has its own lockfile. Use the latest compatible runtime and npm. If Node bundles an older npm, run the first check with `npm exec --yes --package=npm@latest -- bash scripts/check.sh`. The integration suite builds current upstream images, generates test certificates and uses a separate random Compose project. It needs Docker, OpenSSL and a matching Playwright browser.

```bash
bash scripts/check.sh
(cd angular && ./node_modules/.bin/playwright install chromium --only-shell)
bash tests/run.sh
```

The first check installs dependencies, lints, tests contracts and builds the UI. The integration run covers HTTPS, authentication, browser workflows, EAP-TTLS/PAP, accounting, SQL rollback and logical data transfer. It removes only the resources created for that test project.

- [Deployment, migration and rollback](docs/deployment.md)
- [Implementation and verification status](docs/modernization-plan.md)
- [Package and image matrix](docs/package-upgrades.md)
- [Original audit](docs/audit.md)
