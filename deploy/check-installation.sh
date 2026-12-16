#!/usr/bin/env bash
#
# The demo must never be built against production (AKK-1017, Aegis AKK-1022 F1).
# Runs in deploy_vps.yml before the build and before SSH. Environment:
#   INST                  prod | demo (from the workflow input)
#   ENV_INSTALLATION      vars.CMP_INSTALLATION (set only in the 'demo' environment)
#   SITE_URL              vars.NEXT_PUBLIC_SITE_URL
#   SERVER_BACKEND_URL    vars.BACKEND_URL
#   CLIENT_BACKEND_URL    vars.NEXT_PUBLIC_BACKEND_URL
#   DEFAULT_LOCALE        vars.NEXT_PUBLIC_DEFAULT_LOCALE (the demo is German)
# A value the 'demo' environment lacks falls back to the repository's production
# value; every demo value is therefore compared with one exact expected value.
# No prefix match: 'https://demo.*' would also accept demo.evil.com.
set -euo pipefail

DEMO_SITE_URL="https://demo.akkusstudio.com"
DEMO_BACKEND_URL="http://127.0.0.1:3040"

INST="${INST:-}"
ENV_INSTALLATION="${ENV_INSTALLATION:-}"

case "$INST" in
  demo)
    if [ "$ENV_INSTALLATION" != "demo" ]; then
      echo "Environment variable CMP_INSTALLATION is '$ENV_INSTALLATION', expected 'demo': the 'demo' environment is not set up." >&2
      exit 1
    fi
    if [ "${SITE_URL:-}" != "$DEMO_SITE_URL" ]; then
      echo "NEXT_PUBLIC_SITE_URL must be exactly $DEMO_SITE_URL for the demo (fell back to production?)." >&2
      exit 1
    fi
    if [ "${DEFAULT_LOCALE:-}" != "de" ]; then
      echo "NEXT_PUBLIC_DEFAULT_LOCALE must be 'de' for the German demo." >&2
      exit 1
    fi
    for url in "${SERVER_BACKEND_URL:-}" "${CLIENT_BACKEND_URL:-}"; do
      if [ "$url" != "$DEMO_BACKEND_URL" ]; then
        echo "BACKEND_URL / NEXT_PUBLIC_BACKEND_URL must be the demo backend $DEMO_BACKEND_URL." >&2
        exit 1
      fi
    done
    ;;
  prod)
    case "$ENV_INSTALLATION" in
      "" | prod) ;;
      *)
        echo "CMP_INSTALLATION is '$ENV_INSTALLATION' in a production deploy." >&2
        exit 1
        ;;
    esac
    ;;
  *)
    echo "Unknown installation '$INST' (prod or demo)." >&2
    exit 1
    ;;
esac
echo "Installation $INST: settings checked."
