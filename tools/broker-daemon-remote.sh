#!/bin/sh
# Runs ON the broker Mac (sent there by tools/broker-daemon.sh). Moves the broker from a per-user LaunchAgent to a
# system LaunchDaemon that still runs as this user. Why: macOS "Local Network" privacy blocks LaunchAgents from reaching
# other devices on the LAN (the Hue bridge answered EHOSTUNREACH), and that permission can only be granted on the Mac's
# own screen; daemons started by launchd are exempt. Bonus: it also runs before anyone logs in.
set -eu
L=com.studiodany.spotify-broker
U=$(id -un); H=$HOME; AG="$H/Library/LaunchAgents/$L.plist"; DM="/Library/LaunchDaemons/$L.plist"; TMP="$H/studiodany/.local/$L.daemon.plist"
SRC="$AG"; [ -f "$SRC" ] || SRC="$AG.off"
[ -f "$SRC" ] || { echo "no encuentro el plist del broker en ~/Library/LaunchAgents"; exit 1; }
awk -v u="$U" -v h="$H" '{ sub(/<dict><key>PATH<\/key>/, "<dict><key>HOME</key><string>" h "</string><key>PATH</key>") } /<key>RunAtLoad<\/key>/ { print "  <key>UserName</key><string>" u "</string>" } { print }' "$SRC" > "$TMP"
plutil -lint "$TMP" >/dev/null || { echo "plist inválido"; exit 1; }
echo "== contraseña del Mac Studio (sudo), una sola vez"
sudo -v || { echo "sin sudo no puedo instalar el servicio; no cambié nada"; exit 1; }
# only now stop the agent: two brokers at once would invalidate each other's Spotify token
launchctl bootout "gui/$(id -u)/$L" 2>/dev/null || true
[ -f "$AG" ] && mv "$AG" "$AG.off"
if ! sudo sh -c "cp '$TMP' '$DM' && chown root:wheel '$DM' && chmod 644 '$DM' && (launchctl bootout system/$L 2>/dev/null || true) && launchctl bootstrap system '$DM'"; then
  echo "!! no pude instalar el servicio del sistema; regreso al de antes"
  mv "$AG.off" "$AG"; launchctl bootstrap "gui/$(id -u)" "$AG"; exit 1
fi
sleep 4
echo "== status"; curl -s -m 5 localhost:8899/status; echo
KEY=$(sed -n 's/.*"app_key": *"\([^"]*\)".*/\1/p' "$H/studiodany/.local/spotify/config.json")
echo "== hue (grupo Cinema)"
curl -s -m 10 -X POST -H "X-App-Key: $KEY" -H "Content-Type: application/json" -d '[{"m":"GET","p":"/groups/85"}]' localhost:8899/hue | cut -c1-140; echo
echo "== spotify"; curl -s -m 15 -o /dev/null -w "token http %{http_code}\n" -H "X-App-Key: $KEY" localhost:8899/token
