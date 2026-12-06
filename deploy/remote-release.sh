#!/usr/bin/env bash
#
# Runs ON THE VPS as the installation user cmp_<inst>, rootless (AKK-543).
# Started by the backend repo's deploy gate (deploy/host/cmp-deploy-gate,
# apply step) from the signed release it just unpacked:
#   CMP_INSTALLATION=<inst> CMP_CONF=/etc/cmp/installations/<inst>.conf \
#     bash <release>/.deploy/remote-release.sh <sha> <web-host> <api-host>
#
# The app runs as a systemd USER service (linger is on). No sudo: Caddy is
# configured by the backend repo's deploy (deploy/caddy/consultancy.caddy).
# The loopback port is FRONTEND_PORT from the installation's root-owned conf.
#
# NEVER use 'set -x' here: the trace would leak env values into the Actions log.
set -euo pipefail

APP_ROOT="$HOME/apps/consultancy-frontend"
CURRENT_LINK="$APP_ROOT/current"
RELEASE_SHA="${1:?"release sha is required"}"
WEB_HOST="${2:?"web host is required"}"
API_HOST="${3:?"api host is required"}"

# The root-owned conf of this installation (backend repo,
# deploy/host/provision.sh), read as data.
INST="${CMP_INSTALLATION:?"CMP_INSTALLATION is not set: deploys go through cmp-deploy-gate"}"
CONF="${CMP_CONF:-/etc/cmp/installations/$INST.conf}"
if [[ ! "$INST" =~ ^[a-z][a-z0-9]{0,15}$ ]] || [ ! -r "$CONF" ]; then
  echo "Installation '$INST' has no readable conf at $CONF." >&2
  exit 1
fi
conf_get() { sed -n "s/^$1=//p" "$CONF" | tail -n 1; }
if [ "$(conf_get CMP_USER)" != "$(id -un)" ]; then
  echo "This deploy must run as $(conf_get CMP_USER), not $(id -un)." >&2
  exit 1
fi
# The gate checked the host names already; repeated so this script is safe on
# its own.
if [ "$WEB_HOST" != "$(conf_get WEB_HOST)" ] || [ "$API_HOST" != "$(conf_get API_HOST)" ]; then
  echo "The host names are not the ones allowed for installation $INST ($CONF)." >&2
  exit 1
fi
# Loopback port of the Next.js server. The backend's Caddy template proxies
# the web host to the same FRONTEND_PORT of the conf.
APP_PORT="$(conf_get FRONTEND_PORT)"
RELEASES_DIR="$APP_ROOT/releases"
RELEASE_DIR="$RELEASES_DIR/$RELEASE_SHA"
SHARED_DIR="$APP_ROOT/shared"
SERVICE_NAME="consultancy-frontend.service"
UNIT_DIR="$HOME/.config/systemd/user"
# The bundle carries the unit next to the standalone server.
UNIT_SRC="$RELEASE_DIR/.deploy/$SERVICE_NAME"
KEEP_RELEASES=5

PREVIOUS_RELEASE=""

# A non-login ssh session may lack this; systemctl --user needs it.
export XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"

# The SHA becomes a directory name.
if [[ ! "$RELEASE_SHA" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Not a full commit SHA: '$RELEASE_SHA'." >&2
  exit 1
fi

if [[ ! "$APP_PORT" =~ ^[0-9]{4,5}$ ]] || [ "$APP_PORT" -lt 1024 ] || [ "$APP_PORT" -gt 65535 ]; then
  echo "Not a usable port: '$APP_PORT' (rootless: 1024-65535)." >&2
  exit 1
fi

# Hit the app directly: Caddy may carry a catch-all site that would answer instead.
# The homepage is the probe on purpose - it proves the app can actually render,
# not merely that a port is open. Revisit if it ever gains a server-side fetch
# to another service, or a deploy will fail whenever that service is down.
HEALTH_URL="http://127.0.0.1:$APP_PORT/"

check_health() {
  for attempt in {1..12}; do
    if curl \
      --fail \
      --silent \
      --show-error \
      "$HEALTH_URL" >/dev/null; then
      echo "Application is healthy."
      return 0
    fi
    echo "Health check failed (attempt $attempt/12)"
    sleep 5
  done
  return 1
}

# Unit paths only reference 'current', so a rollback keeps working with the
# newer unit file.
install_unit() {
  [ -f "$UNIT_SRC" ] || { echo "Unit missing from the release: $UNIT_SRC" >&2; return 1; }
  mkdir -p "$UNIT_DIR"
  if ! cmp -s "$UNIT_SRC" "$UNIT_DIR/$SERVICE_NAME"; then
    install -m 644 "$UNIT_SRC" "$UNIT_DIR/$SERVICE_NAME"
    systemctl --user daemon-reload
    echo "Installed $SERVICE_NAME"
  fi
  systemctl --user enable "$SERVICE_NAME" >/dev/null
}

prune_releases() {
  # Both sides go through readlink -f so the trailing slash from 'ls -dt */'
  # does not break the comparison.
  local current_target dir
  current_target="$(readlink -f "$CURRENT_LINK")"

  # Release dirs are 40-hex SHAs (checked above), so parsing ls is safe here
  # and gives the newest-first order find cannot.
  # shellcheck disable=SC2012
  ls -dt "$RELEASES_DIR"/*/ | tail -n +$((KEEP_RELEASES + 1)) | while read -r dir; do
    dir="$(readlink -f "$dir")"

    # A rollback can leave an older release live; never prune it.
    if [ "$dir" = "$current_target" ]; then
      echo "Skipping live release $dir"
      continue
    fi

    rm -rf "$dir"
    echo "Pruned old release $dir"
  done
}

# --- checks -----------------------------------------------------------------

# One deploy at a time, even outside the workflow's concurrency group.
mkdir -p "$APP_ROOT"
exec 9>"$APP_ROOT/.lock"
if ! flock -n 9; then
  echo "Another deploy holds $APP_ROOT/.lock." >&2
  exit 1
fi

# Read the live target before the flip; rollback has no other way back.
if [ -L "$CURRENT_LINK" ]; then
  PREVIOUS_RELEASE="$(readlink -f "$CURRENT_LINK")"
  echo "Previous release found. PREVIOUS_RELEASE=$PREVIOUS_RELEASE"
else
  echo "No previous release available."
fi

if [ ! -d "$RELEASE_DIR" ]; then
  echo "Release directory $RELEASE_DIR not found." >&2
  exit 1
fi

# 'next build --output standalone' bundles its own node_modules, so there is
# nothing to install here.
if [ ! -f "$RELEASE_DIR/server.js" ]; then
  echo "server.js missing in $RELEASE_DIR - the standalone output did not arrive." >&2
  exit 1
fi

if [ ! -f "$SHARED_DIR/.env" ]; then
  echo ".env file not found in $SHARED_DIR" >&2
  exit 1
fi

# The .env (built by the workflow, signed with the release) carries PORT for
# Next.js; it must be this installation's port, or Caddy would proxy to
# nothing (or to another installation's port, which nftables refuses).
env_port="$(sed -n 's/^PORT=//p' "$SHARED_DIR/.env" | tail -n 1 | tr -d "\"'\r ")"
if [ "$env_port" != "$APP_PORT" ]; then
  echo "PORT in the uploaded .env ('$env_port') is not FRONTEND_PORT=$APP_PORT of $CONF: set the FRONTEND_PORT variable of this GitHub environment." >&2
  exit 1
fi
echo "Installation: $INST, frontend port: $APP_PORT"

# --- release ----------------------------------------------------------------

install_unit

ln -sfn "$RELEASE_DIR" "$CURRENT_LINK"
echo "Current version link updated."

systemctl --user restart "$SERVICE_NAME"
echo "Service restarted."

if check_health; then
  prune_releases
  echo "Deployment successful."
  exit 0
fi

if [ -z "$PREVIOUS_RELEASE" ]; then
  # First deploy: nothing to go back to. Stop the new release instead of
  # leaving a broken service restart-looping, and disable it so the next
  # boot does not start it again.
  echo "No previous release to roll back to; stopping and disabling $SERVICE_NAME." >&2
  systemctl --user disable --now "$SERVICE_NAME" >/dev/null 2>&1 || true
  exit 1
fi

ln -sfn "$PREVIOUS_RELEASE" "$CURRENT_LINK"
echo "Current version link updated to previous version."

systemctl --user restart "$SERVICE_NAME"
echo "Service restarted."

if check_health; then
  echo "Rollback successful. Live version $PREVIOUS_RELEASE"
else
  echo "Rollback failed for release $PREVIOUS_RELEASE - manual action needed." >&2
fi

exit 1
