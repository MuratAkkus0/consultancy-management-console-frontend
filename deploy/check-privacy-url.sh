#!/usr/bin/env bash
# Fails unless NEXT_PUBLIC_ORG_PRIVACY_URL is a usable https:// URL (AKK-541).
# The intake acknowledgement links to the consultancy's own privacy notice;
# there is no fallback, so a deploy without it must stop before the build and
# before anything touches the server. Prints no value, only the verdict.
set -euo pipefail

url="${NEXT_PUBLIC_ORG_PRIVACY_URL:-}"

if [[ -z "$url" ]]; then
  echo "NEXT_PUBLIC_ORG_PRIVACY_URL is not set for this environment" >&2
  exit 1
fi
if [[ "$url" != https://* ]]; then
  echo "NEXT_PUBLIC_ORG_PRIVACY_URL must start with https://" >&2
  exit 1
fi
# A host is required, and no whitespace or newline (it is written as one
# KEY=value line into the .env file).
if [[ ! "$url" =~ ^https://[^/[:space:]]+([/?#][^[:space:]]*)?$ ]]; then
  echo "NEXT_PUBLIC_ORG_PRIVACY_URL is not a valid https URL" >&2
  exit 1
fi
echo "NEXT_PUBLIC_ORG_PRIVACY_URL ok"
