#!/usr/bin/env python3
"""Exercise a Fastfetch binary built for a disposable TARGET_DIR_ROOT on Linux."""
import json
import os
from pathlib import Path
import subprocess
import sys

exe, root, mode = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve(), sys.argv[3]
assert mode in ("enabled", "removed")
assert root.name == "fixture-root" and not root.exists(), "Pass a fresh fixture-root"
root.mkdir()
home = root / "home"
home.mkdir()
env = dict(os.environ, HOME=str(home), XDG_CONFIG_HOME=str(home), XDG_CACHE_HOME=str(home))
config = root / "test.jsonc"


def run(*args):
    p = subprocess.run([exe, *args], capture_output=True, env=env, text=True, timeout=25)
    if p.returncode:
        raise AssertionError(f"{args}: {p.stderr[:300]}")
    return p.stdout


def packages(**options):
    config.write_text(json.dumps({"modules": [{"type": "packages", **options}]}))
    data = json.loads(run("-c", config, "--format", "json"))
    assert len(data) == 1 and "result" in data[0], data
    return data[0]["result"]


# One ordinary package gives us a stable nonzero baseline for text formatting.
kiss = root / "var/db/kiss/installed/example"
kiss.mkdir(parents=True)
base = packages()
assert base["kiss"] == 1 and "tce" not in base, base
markers = root / "usr/local/tce.installed"
markers.mkdir(parents=True)
assert packages() == base
(markers / "nano").touch()
init = root / "init.sh"
init.write_text("#!/bin/sh\nexit 0\n")
init.chmod(0o755)
(markers / "editor").symlink_to(init)
(markers / ".hidden").touch()
(markers / "unused").mkdir()
(markers / "missing").symlink_to(root / "missing")
optional = root / "etc/sysconfig/tcedir/optional"
optional.mkdir(parents=True)
(optional / "download-only.tcz").touch()
actual = packages()
if mode == "removed":
    assert actual == base, actual
    print("Build-time removal ignores both TCE entries")
    sys.exit()

assert actual == {**base, "all": base["all"] + 2, "tce": 2}, actual
assert packages(disabled=["tCe"]) == base
assert packages(disabled=["kiss", "tce"])["all"] == base["all"] - 1
assert packages(combined=True) == actual
text = run("-c", config, "-l", "none")
assert "2 (tce)" in text, text
packages(format="TCE={tce}/{56} TOTAL={all}/{55}")
text = run("-c", config, "-l", "none")
count = actual["all"]
assert f"TCE=2/2 TOTAL={count}/{count}" in text, text
assert "tce" in run("-h", "packages-format").lower()
print("TCE count, totals, text, JSON, named and numeric formats, help and runtime disabling passed")
