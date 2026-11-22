#!/bin/sh
# Run on the Air:  sh tools/hue-relay-install.sh dany_va@Daniels-Mac-Studio.local
# Installs the root Hue relay on the Mac Studio and updates the broker to use it. Asks for the Studio's password once.
set -eu
HOST="${1:?usage: tools/hue-relay-install.sh user@host}"
cd "$(dirname "$0")/.."
scp -q tools/hue-relay.js tools/hue-relay-remote.sh tools/spotify-broker.js "$HOST:studiodany/tools/"
scp -q .local/hue.json "$HOST:studiodany/.local/"
ssh -t "$HOST" 'sh ~/studiodany/tools/hue-relay-remote.sh'
