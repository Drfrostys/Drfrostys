#!/usr/bin/env bash
# Surface a short diagnostic from the public build in the check result.
set -eu
set -o pipefail
log=$(mktemp)
if bash -eo pipefail "$1" 2>&1 | tee "$log"; then
  if [[ ${PIPESTATUS[0]} == 0 ]]; then exit 0; fi
fi
grep "VIEW CHECK" "$log" | cut -c1-850 | sed "s/^/::error::/" || true
printf '::error::%s\n' "$(tail -50 "$log" | tr '\n' ' ' | cut -c1-2800)"
exit 1
