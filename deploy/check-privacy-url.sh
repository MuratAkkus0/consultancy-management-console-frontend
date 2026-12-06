#!/usr/bin/env bash
# Fails unless the intake acknowledgement can name and link the controller
# (AKK-541): NEXT_PUBLIC_ORG_NAME must be set (otherwise the text would name
# the platform via the SITE_NAME fallback) and NEXT_PUBLIC_ORG_PRIVACY_URL must
# be a usable https:// URL (no fallback). A deploy without them stops before
# the build and before anything touches the server. Prints no value, only the
# verdict.
set -euo pipefail

org="${NEXT_PUBLIC_ORG_NAME:-}"
# Whitespace-only counts as unset (lib/site-config.ts trims the value).
if [[ -z "${org//[[:space:]]/}" ]]; then
  echo "NEXT_PUBLIC_ORG_NAME is not set for this environment" >&2
  exit 1
fi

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
echo "NEXT_PUBLIC_ORG_NAME and NEXT_PUBLIC_ORG_PRIVACY_URL ok"
