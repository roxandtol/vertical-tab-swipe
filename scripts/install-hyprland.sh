#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
SRC="${ROOT_DIR}/hyprland/firefox-vertical-tab-swipe.lua"
DEFAULT_DEST_DIR="${XDG_CONFIG_HOME:-${HOME}/.config}/hypr"
DEST_DIR="${1:-${HYPR_CONFIG_DIR:-${DEFAULT_DEST_DIR}}}"
DEST="${DEST_DIR}/firefox-vertical-tab-swipe.lua"

if [[ ! -f "${SRC}" ]]; then
    echo "Error: source file not found: ${SRC}" >&2
    exit 1
fi

mkdir -p "${DEST_DIR}"
cp "${SRC}" "${DEST}"
echo "Installed Hyprland gesture config to: ${DEST}"
echo "Add 'require(\"firefox-vertical-tab-swipe\")' to your hyprland.lua (unless your config auto-loads files from ${DEST_DIR})."
echo "Then run 'hyprctl reload' in your session to activate it."
