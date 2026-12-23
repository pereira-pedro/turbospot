"""Run local Turbospot configuration checks without starting services."""

import os
from pathlib import Path
import re
import subprocess
import sys


def check_command(label, *command):
    try:
        result = subprocess.run(
            command,
            env={"PATH": os.environ.get("PATH", os.defpath), "HOME": str(Path.home())},
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=30,
        )
    except (OSError, subprocess.TimeoutExpired):
        return f"{label} unavailable or timed out"
    if result.returncode:
        return f"{label} failed"


def tracked_file_findings():
    patterns = {
        "environment files": ":(glob)**/.env",
        "private key filenames": ":(glob)**/*-key.pem",
        "SFTP profiles": ".vscode/sftp.json",
    }
    for label, pattern in patterns.items():
        paths = subprocess.check_output(
            ["git", "ls-files", "-z", "--", pattern], stderr=subprocess.DEVNULL, timeout=30
        )
        count = paths.count(b"\0")
        if count:
            yield f"Tracked {label} for review: {count}"


def copy_input_findings():
    # Validate local COPY inputs. The build checks cross-stage outputs.
    for service in ("angular", "node", "radius", "certs", "tests/eap"):
        dockerfile = Path(service, "Dockerfile")
        if not dockerfile.is_file():
            yield f"Missing {dockerfile}"
            continue
        for number, line in enumerate(dockerfile.read_text(encoding="utf-8").splitlines(), 1):
            parts = line.split()
            if not parts or parts[0].upper() != "COPY":
                continue
            location = f"{dockerfile}:{number}"
            if parts[1].startswith("--from="):
                continue
            for source in parts[1:-1]:
                if (
                    not re.fullmatch(r"[a-zA-Z0-9._][a-zA-Z0-9._*/-]*", source)
                    or ".." in Path(source).parts
                    or "**" in source
                ):
                    yield f"{location} requires manual COPY review"
                elif source != "." and not any(dockerfile.parent.glob(source)):
                    yield f"{location} missing COPY input"


def main():
    if not Path("docker-compose.yml").is_file() or not Path(".env.example").is_file():
        sys.exit("Run from the Turbospot root with docker-compose.yml and .env.example.")
    checks = [
        check_command(
            "Compose validation", "docker", "compose", "--env-file", ".env.example",
            "-p", "turbospot-check", "-f", "docker-compose.yml", "config", "--quiet",
        ),
        check_command("Root .env ignore rule", "git", "check-ignore", "--no-index", "-q", ".env"),
        check_command("Nested .env ignore rule", "git", "check-ignore", "--no-index", "-q", "node/.env"),
        check_command("Certificate script syntax", "sh", "-n", "certs/generate.sh"),
        check_command("RADIUS script syntax", "sh", "-n", "radius/start.sh"),
        check_command("Database startup syntax", "sh", "-n", "mariadb/server.sh"),
        check_command("Migration syntax", "sh", "-n", "mariadb/migrate.sh"),
    ]
    try:
        checks.extend(tracked_file_findings())
        checks.extend(copy_input_findings())
    except (OSError, UnicodeError, subprocess.SubprocessError):
        sys.exit("Could not inspect the Git index or Dockerfiles.")
    findings = [item for item in checks if item]
    for item in findings:
        print(item)
    if findings:
        return 1
    print("Local configuration checks passed. No services started.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
