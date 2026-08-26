#!/usr/bin/env bash

set -euo pipefail

if [[ "$(id -u)" -eq 0 ]]; then
  echo "Run this script as your normal user, not directly as root. It will use sudo for privileged steps."
  exit 1
fi

if ! command -v sudo >/dev/null 2>&1; then
  echo "sudo is required to install Docker Engine on Ubuntu."
  exit 1
fi

if [[ ! -r /etc/os-release ]]; then
  echo "Cannot identify the operating system."
  exit 1
fi

# Docker's official Ubuntu repository supports Ubuntu 24.04 (noble), which is
# the target host used for this project. Fail instead of guessing on another OS.
. /etc/os-release
if [[ "${ID:-}" != "ubuntu" ]]; then
  echo "This installer supports Ubuntu only; detected ${ID:-unknown}."
  exit 1
fi

arch="$(dpkg --print-architecture)"
codename="${UBUNTU_CODENAME:-${VERSION_CODENAME:-}}"
if [[ -z "$codename" ]]; then
  echo "Could not determine the Ubuntu codename."
  exit 1
fi

echo "Installing Docker Engine from Docker's official apt repository for Ubuntu ${codename}/${arch}."
sudo apt update
sudo apt install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

printf '%s\n' \
  "Types: deb" \
  "URIs: https://download.docker.com/linux/ubuntu" \
  "Suites: ${codename}" \
  "Components: stable" \
  "Architectures: ${arch}" \
  "Signed-By: /etc/apt/keyrings/docker.asc" | sudo tee /etc/apt/sources.list.d/docker.sources >/dev/null

sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker

# The docker group grants root-equivalent access. Keep this explicit so the
# operator understands why Docker commands work without sudo afterwards.
sudo usermod -aG docker "$(id -un)"

cat <<'EOF'

Docker Engine and Compose are installed.

Log out and back in (or run: newgrp docker), then verify:
  docker run hello-world
  docker compose version

After that, from the Gym Companion repository run:
  cp .env.example .env
  docker compose up -d --build
  curl http://localhost:3000/api/health
EOF
