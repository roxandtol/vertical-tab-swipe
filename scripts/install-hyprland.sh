#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
SRC="${ROOT_DIR}/hyprland/firefox-vertical-tab-swipe.lua"
DEST_DIR="/home/rodrigo/.lyne-dots/hyprland/.config/hypr/local"
DEST="${DEST_DIR}/firefox-vertical-tab-swipe.lua"

if [[ ! -f "${SRC}" ]]; then
    echo "Error: source file not found: ${SRC}" >&2
    exit 1
fi

mkdir -p "${DEST_DIR}"
cp "${SRC}" "${DEST}"
echo "Installed Hyprland gesture config to: ${DEST}"
echo "Run 'hyprctl reload' in your session to activate it."
