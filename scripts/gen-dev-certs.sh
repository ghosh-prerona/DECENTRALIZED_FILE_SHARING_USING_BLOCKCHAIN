#!/usr/bin/env bash
# Self-signed certificate for local TLS testing ONLY. Use cert-manager / ACME in production.
set -euo pipefail
mkdir -p certs
openssl req -x509 -nodes -newkey rsa:2048 -days 365 \
  -keyout certs/privkey.pem -out certs/fullchain.pem \
  -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
echo "Wrote certs/fullchain.pem and certs/privkey.pem"
