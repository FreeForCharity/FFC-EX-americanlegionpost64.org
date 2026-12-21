#!/usr/bin/env bash
set -euo pipefail

# Builds the site with the fictional campaigns in tests/fixtures and checks the
# Donate and Memorial Wall embeds at the host root and at the Pages project path.
# The test answers every request for those campaigns itself. The fixture build is
# removed at the end so it cannot be previewed or deployed by mistake.
cd "$(dirname "$0")/.."
export POST64_ZEFFY_CAMPAIGNS=tests/fixtures/post-64-zeffy-campaigns.json
repository="${GITHUB_REPOSITORY:-FFC-EX-americanlegionpost64.org}"
project="/${repository##*/}"
trap 'rm -rf out' EXIT

NEXT_PUBLIC_BASE_PATH= pnpm run build
CI=true NEXT_PUBLIC_BASE_PATH= pnpm run test:e2e tests/post-64-zeffy.spec.ts

export NEXT_PUBLIC_BASE_PATH="$project"
pnpm run build
# Mount the export only at the project path, as scripts/test-policy-links-project-path.sh does.
preview_root=$(mktemp -d ./pages-preview.XXXXXX)
mv out "${preview_root}${NEXT_PUBLIC_BASE_PATH}"
mv "$preview_root" out
CI=true pnpm run test:e2e tests/post-64-zeffy.spec.ts
