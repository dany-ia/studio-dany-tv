#!/bin/sh
# Update the broker on the Mac Studio with the Hue proxy and give it the bridge key. Run on the Air:
#   sh tools/hue-install.sh dany_va@Daniels-Mac-Studio.local
# Copies ONLY the broker script and .local/hue.json (never .local/spotify: the Studio holds the live Spotify token).
set -eu
HOST="${1:?usage: tools/hue-install.sh user@host}"
cd "$(dirname "$0")/.."
[ -f .local/hue.json ] || { echo "falta .local/hue.json (se crea al emparejar el puente Hue)"; exit 1; }
scp -q tools/spotify-broker.js "$HOST:studiodany/tools/"
scp -q .local/hue.json "$HOST:studiodany/.local/"
ssh "$HOST" 'chmod 600 ~/studiodany/.local/hue.json; launchctl kickstart -k gui/$(id -u)/com.studiodany.spotify-broker; sleep 3; echo "== status"; curl -s -m 5 localhost:8899/status; echo; echo "== hue (grupo Cinema)"; KEY=$(sed -n "s/.*\"app_key\": *\"\([^\"]*\)\".*/\1/p" ~/studiodany/.local/spotify/config.json); curl -s -m 8 -X POST -H "X-App-Key: $KEY" -H "Content-Type: application/json" -d "[{\"m\":\"GET\",\"p\":\"/groups/85\"}]" localhost:8899/hue | cut -c1-160; echo; tail -2 ~/Library/Logs/studiodany-spotify-broker.log'
