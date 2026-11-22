#!/usr/bin/env bash
# Build, sign and install Studio Dany TV on the TV, then launch it (REINSTALL.md steps 3 and 5 in one go).
# Run on the Mac that has the Tizen SDK:  bash tools/deploy.sh
set -euo pipefail
cd "$(dirname "$0")/.."
source .local/tv.env                                  # TV_IP (git-ignored)
R=$(ls -d ~/.claude/plugins/cache/tizen-platform/tizen-sdk-skills/*/lib/cli | sort -V | tail -1)
bash tools/validate.sh
SDB="$HOME/tizen-sdk/tools/sdb"
# The modem hands out new addresses now and then (no DHCP reservations): if the TV is not at TV_IP any more, look for it
# on the same /24 by its REST name on port 8001 and remember the new address in .local/tv.env.
is_tv() { curl -s -m 2 "http://$1:8001/api/v2/" 2>/dev/null | grep -q '"modelName":"UN98DU9000'; }
if ! is_tv "$TV_IP"; then
  echo "== la TV ya no está en $TV_IP; buscándola en la red..."
  PRE="${TV_IP%.*}"; FOUND=""
  for n in $(seq 2 254); do ( is_tv "$PRE.$n" && echo "$PRE.$n" > "/tmp/studiodany-tv.$$" ) & done; wait
  [ -f "/tmp/studiodany-tv.$$" ] && FOUND=$(cat "/tmp/studiodany-tv.$$") && rm -f "/tmp/studiodany-tv.$$"
  if [ -z "$FOUND" ]; then echo "!! no encuentro la TV en $PRE.x (¿apagada o en otra red?)"; exit 1; fi
  echo "== TV encontrada en $FOUND (antes $TV_IP); actualizo .local/tv.env"
  sed -i '' "s/$TV_IP/$FOUND/g" .local/tv.env; TV_IP="$FOUND"
fi
echo "== this Mac: $(ipconfig getifaddr en0 2>/dev/null || echo '?')  (the TV's Developer Mode expects its Host PC IP)"
# a stale sdb server reports "connected" and then fails with "target not found": always start from a fresh one
"$SDB" kill-server >/dev/null 2>&1 || true
"$SDB" start-server >/dev/null 2>&1 || true
echo "== connect $TV_IP"
node "$R/remote-device-cli.js" connect "$TV_IP"
sleep 2
"$SDB" devices
if ! "$SDB" devices | grep -q "$TV_IP:26101[[:space:]]*device"; then echo "!! la TV no quedó conectada como 'device' (¿IP de la Mac distinta al Host PC IP de la TV, o TV en standby?). Sigo de todos modos."; fi
echo "== build"
node "$R/project-manager-cli.js" build --project "$PWD/app/StudioDanyTV" --build-type Debug --sign-profile studiodany
echo "== install + run"
node "$R/project-manager-cli.js" install --package "$PWD/app/StudioDanyTV/Debug/StudioDanyTV.wgt" --run
echo "== listo: la playa debe estar al frente en la TV"
