#!/bin/bash
# Installs (or updates) the daily 9:15 PM CFA notes sync. Safe to run again.
# Usage: bash install_cfa_sync.sh --vault <vault folder> --url <function url> [--include <top folder>]...
# It does not handle the sync token; that is added to the Keychain separately.
set -euo pipefail
usage() { echo "Usage: bash install_cfa_sync.sh --vault <vault folder> --url <function url> [--include <top folder>]..." >&2; exit 2; }
VAULT="" URL="" INCLUDE=()
while [ $# -gt 0 ]; do
  [ $# -ge 2 ] || usage
  case "$1" in
    --vault) VAULT="$2" ;;
    --url) URL="$2" ;;
    --include) INCLUDE+=("$2") ;;
    *) usage ;;
  esac
  shift 2
done
[ -n "$VAULT" ] && [ -n "$URL" ] || usage
[ -d "$VAULT" ] || { echo "Vault folder not found: $VAULT" >&2; exit 1; }
case "$URL" in https://*) ;; *) echo "The url must start with https://" >&2; exit 1 ;; esac
VAULT="$(cd "$VAULT" && pwd)"
/usr/bin/python3 -c 'pass' || { echo "python3 is missing. Run: xcode-select --install" >&2; exit 1; }

HERE="$(cd "$(dirname "$0")" && pwd)"
SUPPORT="$HOME/Library/Application Support/LifeDashboard"
LOGS="$HOME/Library/Logs/LifeDashboard"
AGENTS="$HOME/Library/LaunchAgents"
LABEL="com.lifedashboard.cfasync"
mkdir -p "$SUPPORT" "$LOGS" "$AGENTS"
cp "$HERE/cfa_sync.py" "$SUPPORT/cfa_sync.py"

# config: --include wins, else keep the earlier choice, else NOTES if the vault has it, else the whole vault
/usr/bin/python3 - "$SUPPORT/cfa_sync.json" "$VAULT" "$URL" ${INCLUDE[@]+"${INCLUDE[@]}"} <<'PY'
import json, os, sys
path, vault, url, include = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
if not include:
    try:
        with open(path) as f:
            include = json.load(f).get('include') or []
    except FileNotFoundError:
        include = ['NOTES'] if os.path.isdir(os.path.join(vault, 'NOTES')) else []
with open(path, 'w') as f:
    json.dump({'vault': vault, 'url': url, 'include': include}, f, indent=2)
print('Folders to sync: ' + (', '.join(include) if include else 'the whole vault'))
PY

/usr/bin/python3 - "$HERE/$LABEL.plist.template" "$AGENTS/$LABEL.plist" "$SUPPORT/cfa_sync.py" "$HOME" <<'PY'
import sys
from xml.sax.saxutils import escape
src, dst, script, home = sys.argv[1:]
with open(src) as f:
    text = f.read()
text = text.replace('__SCRIPT__', escape(script)).replace('>~/', '>' + escape(home) + '/')
with open(dst, 'w') as f:
    f.write(text)
PY

launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$AGENTS/$LABEL.plist"

cat <<NEXT

Installed. It runs every day at 9:15 PM (or when the Mac next wakes).
Next steps:
  1. Save the sync token in the Keychain (it will ask you to paste it twice):
     security add-generic-password -U -a "\$USER" -s life-dashboard-cfa-sync -w
  2. Check what would be sent:
     /usr/bin/python3 "$SUPPORT/cfa_sync.py" --dry-run
  3. Send it now:
     launchctl kickstart gui/$(id -u)/$LABEL
  4. See the result:
     tail -n 3 "$LOGS/cfa_sync.log"
If the log says "Operation not permitted", allow python3 in
System Settings > Privacy & Security > Full Disk Access.
NEXT
