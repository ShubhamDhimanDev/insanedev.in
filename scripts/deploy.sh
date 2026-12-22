#!/usr/bin/env bash
# Deploys one commit of main on the VPS. GitHub Actions sends this file over SSH
# (.github/workflows/deploy.yml). By hand, on the server: bash scripts/deploy.sh <commit>
#
# The new version is installed and built in a separate folder while the live site
# keeps running, then swapped in. If the build fails nothing changes. If the site
# does not answer after the restart, the previous version is put back.
# Only the pm2 app named below is ever restarted.
set -Eeuo pipefail

APP_NAME="${APP_NAME:-insanedev-next}"
APP_DIR="${APP_DIR:-$HOME/web/insanedev.in/public_html}"
SITE_URL="${SITE_URL:-https://insanedev.in/}"
WORK_DIR="${WORK_DIR:-$HOME/.cache/insanedev-deploy}"

say() { echo "==> $*"; }
die() { echo "ERROR: $*" >&2; exit 1; }

# SSH commands do not load the login profile, so "node" can be an old system version.
# Use the newest nvm version instead, preferring one that also has pm2.
load_node() {
  local dir newest="" with_pm2="" tool
  while IFS= read -r dir; do
    [ -x "$dir/node" ] || continue
    newest="$dir"
    if [ -e "$dir/pm2" ]; then with_pm2="$dir"; fi
  done < <(printf '%s\n' "$HOME"/.nvm/versions/node/v*/bin | sort -V)
  dir="${with_pm2:-$newest}"
  export PATH="${dir:+$dir:}$PATH:/usr/local/bin:$HOME/.local/bin:$HOME/.npm-global/bin"

  for tool in git node npm pm2 curl flock; do
    command -v "$tool" >/dev/null || die "'$tool' was not found on the server for user $(whoami)."
  done
  say "Using Node $(node -v)"
  node -e 'const [a, b] = process.versions.node.split(".").map(Number); process.exit(a > 20 || (a === 20 && b >= 9) ? 0 : 1)' ||
    die "Next.js needs Node 20.9 or newer. Install it for user $(whoami) with nvm."
}

# Prints one field of the app from pm2. The full pm2 output holds env values, so never print it.
pm2_field() {
  pm2 jlist 2>/dev/null 9>&- | node -e '
    const out = require("fs").readFileSync(0, "utf8");
    const line = out.split("\n").find((l) => l.startsWith("[")) || "[]";
    const app = JSON.parse(line).find((a) => a.name === process.argv[1]);
    if (app) console.log(app.pm2_env[process.argv[2]]);
  ' "$APP_NAME" "$1"
}

restart_app() { pm2 restart "$APP_NAME" >/dev/null 9>&-; }

site_ok() {
  local try
  for try in $(seq 1 12); do
    sleep 5
    if [ "$(pm2_field status)" = "online" ] &&
      curl -fsS -m 20 -o /dev/null "$SITE_URL?deploy=$try"; then
      return 0
    fi
  done
  return 1
}

SWAPPED=no
OLD_SHA=""

# shellcheck disable=SC2329 # called by the EXIT trap
roll_back() {
  local code=$? name
  trap - EXIT
  [ "$SWAPPED" = yes ] || exit "$code"
  set +e
  say "Deploy failed. Putting the previous version back."
  git -C "$APP_DIR" reset -q --keep "$OLD_SHA"
  for name in node_modules .next; do
    if [ -e "$WORK_DIR/previous/$name" ]; then
      rm -rf "${APP_DIR:?}/$name"
      mv "$WORK_DIR/previous/$name" "$APP_DIR/$name"
    fi
  done
  restart_app
  if site_ok; then
    say "The previous version is running again."
  else
    echo "ERROR: the site is still not answering. Check: pm2 logs $APP_NAME" >&2
  fi
  exit 1
}

main() {
  local sha="${1:-}" build="$WORK_DIR/build" previous="$WORK_DIR/previous" file name has_env=no
  [[ "$sha" =~ ^[0-9a-f]{40}$ ]] || die "Give the full commit id to deploy."

  load_node
  mkdir -p "$WORK_DIR"
  exec 9>"$WORK_DIR/lock"
  flock -n 9 || die "Another deploy is running."

  # --- Checks: stop before touching anything ---
  [ -d "$APP_DIR/.git" ] || die "$APP_DIR is not a git checkout."
  cd "$APP_DIR"
  [ "$(pm2_field pm_cwd)" = "$(pwd -P)" ] || [ "$(pm2_field pm_cwd)" = "$APP_DIR" ] ||
    die "pm2 app '$APP_NAME' was not found, or does not run from $APP_DIR."
  if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
    git status --short --untracked-files=no
    die "These files were edited on the server. Commit or undo the edits, then run the deploy again."
  fi

  say "Fetching $sha"
  GIT_TERMINAL_PROMPT=0 git fetch -q origin main
  OLD_SHA="$(git rev-parse HEAD)"
  if [ "$OLD_SHA" != "$sha" ] && git merge-base --is-ancestor "$sha" "$OLD_SHA"; then
    say "The server already has a newer version ($OLD_SHA). Nothing to do."
    return 0
  fi
  git merge-base --is-ancestor "$OLD_SHA" "$sha" ||
    die "The server has commits that are not in main ($OLD_SHA)."

  # --- Build next to the live site ---
  rm -rf "$build" "$previous"
  mkdir -p "$build" "$previous"
  git archive "$sha" | tar -x -C "$build"
  for file in .env .env.local .env.production .env.production.local; do
    if [ -f "$APP_DIR/$file" ]; then
      ln -s "$APP_DIR/$file" "$build/$file"
      has_env=yes
    fi
  done
  [ "$has_env" = yes ] || die "No .env file found in $APP_DIR, so the build would miss its settings."

  cd "$build"
  say "Installing packages"
  npm ci --include=dev --no-audit --no-fund
  # Before the build, because the build can already update the tables.
  say "Backing up the database"
  BACKUP_DIR="${BACKUP_DIR:-$(dirname "$APP_DIR")/backups}" node scripts/backup.mjs deploy ||
    say "WARNING: no backup was made. The deploy continues. See docs/30-backups.md."
  say "Building"
  npm run build
  [ -f .next/BUILD_ID ] || die "The build did not finish."

  # --- Swap it in ---
  say "Switching to the new version"
  cd "$APP_DIR"
  SWAPPED=yes
  git merge -q --ff-only "$sha"
  for name in node_modules .next; do
    if [ -e "$name" ]; then mv "$name" "$previous/$name"; fi
    mv "$build/$name" "$name"
  done
  restart_app

  say "Checking $SITE_URL"
  site_ok || die "The site did not answer after the restart."
  SWAPPED=no
  rm -rf "$build" "$previous"
  say "Deployed $sha"
}

trap roll_back EXIT
# stdin is this script when it comes over SSH, so keep other commands from reading it.
main "$@" </dev/null
exit
