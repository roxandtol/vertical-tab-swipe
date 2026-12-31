#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
EXT_DIR="${ROOT_DIR}/extension"
DIST_DIR="${ROOT_DIR}/dist"
OUT_XPI="${DIST_DIR}/vertical-tab-swipe.xpi"

mkdir -p "${DIST_DIR}"

python3 - "${EXT_DIR}" "${OUT_XPI}" <<'PY'
import os
import sys
import zipfile

ext_dir, out_xpi = sys.argv[1], sys.argv[2]

with zipfile.ZipFile(out_xpi, "w", compression=zipfile.ZIP_DEFLATED) as zf:
    for dirpath, dirnames, filenames in os.walk(ext_dir):
        dirnames.sort()
        for filename in sorted(filenames):
            full_path = os.path.join(dirpath, filename)
            rel_path = os.path.relpath(full_path, ext_dir)
            zf.write(full_path, arcname=rel_path)

print(f"Packaged: {out_xpi}")
PY
