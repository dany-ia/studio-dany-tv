#!/bin/sh
# Runs ON the broker Mac (sent by tools/hue-relay-install.sh). Installs tools/hue-relay.js as a root LaunchDaemon
# (root-owned copy of the script and of hue.json, loopback only) and restarts the broker with the code that uses it.
set -eu
L=com.studiodany.hue-relay; H=$HOME; BR=/Library/LaunchDaemons/com.studiodany.spotify-broker.plist; DM=/Library/LaunchDaemons/$L.plist; TMP="$H/studiodany/.local/$L.plist"
NODE=$(/usr/libexec/PlistBuddy -c "Print :ProgramArguments:0" "$BR")
cat > "$TMP" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$L</string>
  <key>ProgramArguments</key>
  <array><string>$NODE</string><string>/usr/local/libexec/studiodany/hue-relay.js</string><string>/usr/local/etc/studiodany/hue.json</string></array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>10</integer>
  <key>StandardOutPath</key><string>/Library/Logs/studiodany-hue-relay.log</string>
  <key>StandardErrorPath</key><string>/Library/Logs/studiodany-hue-relay.log</string>
</dict>
</plist>
PL
plutil -lint "$TMP" >/dev/null
echo "== contraseña del Mac Studio (sudo), una sola vez"
sudo -v || { echo "sin sudo no cambié nada"; exit 1; }
sudo sh -c "mkdir -p /usr/local/libexec/studiodany /usr/local/etc/studiodany && install -o root -g wheel -m 755 '$H/studiodany/tools/hue-relay.js' /usr/local/libexec/studiodany/hue-relay.js && install -o root -g wheel -m 600 '$H/studiodany/.local/hue.json' /usr/local/etc/studiodany/hue.json && install -o root -g wheel -m 644 '$TMP' '$DM' && (launchctl bootout system/$L 2>/dev/null || true) && launchctl bootstrap system '$DM' && launchctl kickstart -k system/com.studiodany.spotify-broker"
sleep 5
echo "== relay (root, solo localhost)"; tail -1 /Library/Logs/studiodany-hue-relay.log 2>/dev/null || true
curl -s -m 10 -X POST -H "Content-Type: application/json" -d '{"m":"GET","p":"/groups/85"}' 127.0.0.1:8898 | cut -c1-120; echo
KEY=$(sed -n 's/.*"app_key": *"\([^"]*\)".*/\1/p' "$H/studiodany/.local/spotify/config.json")
echo "== hue por el broker (grupo Cinema)"
curl -s -m 12 -X POST -H "X-App-Key: $KEY" -H "Content-Type: application/json" -d '[{"m":"GET","p":"/groups/85"}]' localhost:8899/hue | cut -c1-140; echo
echo "== spotify"; curl -s -m 15 -o /dev/null -w "token http %{http_code}\n" -H "X-App-Key: $KEY" localhost:8899/token
