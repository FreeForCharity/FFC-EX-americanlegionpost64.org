#!/usr/bin/env bash
set -euo pipefail

# GITHUB_REPOSITORY is owner/name in Actions. Local reviews can set the mount.
repository="${GITHUB_REPOSITORY:-FFC-EX-americanlegionpost64.org}"
export NEXT_PUBLIC_BASE_PATH="${NEXT_PUBLIC_BASE_PATH:-/${repository##*/}}"
if [[ ! "$NEXT_PUBLIC_BASE_PATH" =~ ^/[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$ ]]; then
  echo "Expected a single Pages project path." >&2
  exit 1
fi
pnpm run build

# Playwright serves out/ at the host root. Mount the export only at the project path
# so links that escape the project cannot reach a second copy of the site.
preview_root=$(mktemp -d ./pages-preview.XXXXXX)
mv out "${preview_root}${NEXT_PUBLIC_BASE_PATH}"
mv "$preview_root" out

# Always start a fresh preview, even when running this check locally.
CI=true pnpm run test:e2e tests/policy-links.spec.ts
