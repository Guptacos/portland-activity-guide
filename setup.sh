#!/usr/bin/env bash
set -euo pipefail

if ! command -v npm >/dev/null 2>&1; then
  echo "Error: npm is not installed. Please install Node.js (https://nodejs.org/) first." >&2
  exit 1
fi

read -rsp "Enter site password for .env: " SITE_PASSWORD
echo ""
if [ -z "$SITE_PASSWORD" ]; then
  echo "Error: Password cannot be empty." >&2
  exit 1
fi
printf "STATICRYPT_PASSWORD=%s\n" "$SITE_PASSWORD" > .env

npm install

mkdir -p src

if [ -f "index.html" ]; then
  make decrypt
fi

echo "Setup complete! Run 'make local' to preview or 'make build' before committing."
