"""Check the edited ranges with the upstream style, preserving unrelated code."""
import re
import subprocess
import sys

diff = subprocess.check_output(
    ["git", "diff", "--unified=0", "--", "*.c", "*.h"], text=True
)
ranges = {}
for line in diff.splitlines():
    if line.startswith("+++ b/"):
        path = line[6:]
        ranges[path] = []
    elif line.startswith("@@ "):
        match = re.search(r"\+(\d+)(?:,(\d+))? @@", line)
        start, count = int(match[1]), int(match[2] or 1)
        if count:
            ranges[path].append(f"--lines={start}:{start + count - 1}")
assert ranges and all(ranges.values())
failed = False
for path, args in ranges.items():
    print(path, args)
    p = subprocess.run([sys.argv[1], "--dry-run", "--Werror", *args, path],
                       capture_output=True, text=True)
    if p.returncode:
        print(f"::error file={path}::{p.stderr.splitlines()[0]}")
        failed = True
sys.exit(int(failed))
