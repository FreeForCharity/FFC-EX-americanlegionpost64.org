#!/usr/bin/env bash
set -euo pipefail

# Builds the site with the fictional Zeffy campaigns and the fictional newsletter
# sign-up form in tests/fixtures, and checks the Donate and Memorial Wall embeds and
# the newsletter pop-up at the host root and at the Pages project path. The tests
# answer every request for those fixtures themselves. The fixture build is removed
# at the end so it cannot be previewed or deployed by mistake.
cd "$(dirname "$0")/.."
export POST64_ZEFFY_CAMPAIGNS=tests/fixtures/post-64-zeffy-campaigns.json
export POST64_NEWSLETTER_SIGNUP=tests/fixtures/post-64-newsletter-signup.json
repository="${GITHUB_REPOSITORY:-FFC-EX-americanlegionpost64.org}"
project="/${repository##*/}"
trap 'rm -rf out' EXIT

NEXT_PUBLIC_BASE_PATH= pnpm run build
CI=true NEXT_PUBLIC_BASE_PATH= pnpm run test:e2e tests/post-64-zeffy.spec.ts tests/post-64-newsletter.spec.ts

export NEXT_PUBLIC_BASE_PATH="$project"
pnpm run build
# Mount the export only at the project path, as scripts/test-policy-links-project-path.sh does.
preview_root=$(mktemp -d ./pages-preview.XXXXXX)
mv out "${preview_root}${NEXT_PUBLIC_BASE_PATH}"
mv "$preview_root" out
CI=true pnpm run test:e2e tests/post-64-zeffy.spec.ts tests/post-64-newsletter.spec.ts
