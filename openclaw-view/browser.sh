#!/usr/bin/env bash
set -euo pipefail
export VIEW_PROOF="$1"
export OPENCLAW_UI_E2E_SKIP_PRODUCTION_ARTIFACT=1
mkdir -p "$RUNNER_TEMP/view-proof"
path=ui/src/e2e/dashboard-presentation-defaults.e2e.test.ts
trap 'git restore -- "$path"' EXIT
python3 - "$path" <<'PY'
from pathlib import Path
import sys
path=Path(sys.argv[1])
orig=path.read_text()
marker='suite.define(() => {'
assert orig.count(marker)==1
path.write_text(orig.replace(marker,marker+'\n'+Path('../openclaw-view/browser-case.ts').read_text()))
PY
options=()
if [[ $VIEW_PROOF == before ]]; then options+=(-t "checks the opening view menu"); fi
node scripts/run-vitest.mjs run --config test/vitest/vitest.ui-e2e.config.ts --configLoader runner "$path" "${options[@]}" --maxWorkers=1
