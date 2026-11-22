#!/bin/sh
# Run on the Air:  sh tools/broker-daemon.sh dany_va@Daniels-Mac-Studio.local
# Turns the broker on the Mac Studio into a system service (see tools/broker-daemon-remote.sh for the why).
# Asks for the Mac Studio's password once (sudo over ssh).
set -eu
HOST="${1:?usage: tools/broker-daemon.sh user@host}"
cd "$(dirname "$0")/.."
scp -q tools/broker-daemon-remote.sh "$HOST:studiodany/tools/"
ssh -t "$HOST" 'sh ~/studiodany/tools/broker-daemon-remote.sh'
