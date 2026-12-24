#!/bin/sh
# Detects this computer's Wi-Fi address, exports it as LAN_IP and starts Docker Compose.
# Containers cannot see the host's network on macOS/Windows, so detection happens here.
# An exported LAN_IP always wins. Extra arguments are passed to `docker compose up`.
set -eu

detect_lan_ip() {
  case "$(uname -s)" in
    Darwin)
      iface=$(route -n get default 2>/dev/null | awk '/interface:/ { print $2 }')
      [ -n "$iface" ] && ipconfig getifaddr "$iface" 2>/dev/null && return
      ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null
      ;;
    *)
      ip route get 1.1.1.1 2>/dev/null | awk '{ for (i = 1; i < NF; i++) if ($i == "src") { print $(i + 1); exit } }' | grep . && return
      hostname -I 2>/dev/null | awk '{ print $1 }'
      ;;
  esac
}

LAN_IP=${LAN_IP:-$(detect_lan_ip || true)}

if [ -n "$LAN_IP" ]; then
  echo "LAN_IP=$LAN_IP -> phones join at http://$LAN_IP:3000"
else
  echo "Could not detect the LAN address; set LAN_IP for the QR code to work." >&2
fi

export LAN_IP
cd "$(dirname "$0")/.."
exec docker compose up -d --build "$@"
