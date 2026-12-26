#!/usr/bin/env bash
set -eu
log=$(mktemp)
trap 'rm -f "$log"' EXIT
if bash -eo pipefail "$1" >"$log" 2>&1; then
  grep 'VIEW-STEP\|Tests .*passed\|Test Files .*passed' "$log" || true
  echo "Passed"
  exit 0
fi
python3 - "$log" <<'PY'
import sys,re
content=open(sys.argv[1],errors="replace").read()
content=re.sub(r'\x1b\[[0-9;]*m','',content)
content=re.sub(r'(?:[0-9a-fA-F-]{24,}|[A-Za-z0-9_-]{38,}|(?:https?|ws)://\S+)', '[redacted]',content)
lines=[x for x in content.splitlines() if not re.search(r'(token|password|secret|credential|authorization|api.?key|pairing.code)',x,re.I)]
facts=' '.join(dict.fromkeys(x[:410] for x in lines if 'VIEW-STEP' in x))
errors=[i for i,x in enumerate(lines) if "dbus" not in x and "chromium:" not in x and re.search(r'Error:|FAIL |✖ |ERR_|AssertionError|TimeoutError|Failed to|error TS',x)]
start=errors[-1] if errors else max(0,len(lines)-25)
msg=facts[-1780:]+' '+' '.join(lines[start:start+40])[:1350]+' '+' '.join(lines[-6:])[:500]
print('::error::'+msg.replace('%','%25'))
PY
exit 1
