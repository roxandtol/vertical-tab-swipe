#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
EXT_DIR="${ROOT_DIR}/extension"
SIGNED_DIR="${ROOT_DIR}/dist/signed"

if [[ -z "${AMO_JWT_ISSUER:-}" || -z "${AMO_JWT_SECRET:-}" ]]; then
    echo "Error: AMO_JWT_ISSUER and AMO_JWT_SECRET environment variables are required." >&2
    echo "" >&2
    echo "Generate API keys at:" >&2
    echo "  https://addons.mozilla.org/developers/addon/api/key/" >&2
    echo "" >&2
    echo "Then run:" >&2
    echo "  AMO_JWT_ISSUER=\"user:...\" AMO_JWT_SECRET=\"...\" ./scripts/sign.sh" >&2
    exit 1
fi

mkdir -p "${SIGNED_DIR}"

npx --yes web-ext sign \
    --channel=unlisted \
    --source-dir "${EXT_DIR}" \
    --artifacts-dir "${SIGNED_DIR}" \
    --api-key "${AMO_JWT_ISSUER}" \
    --api-secret "${AMO_JWT_SECRET}"

echo ""
echo "Signed XPI saved in: ${SIGNED_DIR}"
echo "Install it in Firefox by running: firefox ${SIGNED_DIR}/*.xpi"
echo "(or drag and drop the .xpi file onto a Firefox window)."
