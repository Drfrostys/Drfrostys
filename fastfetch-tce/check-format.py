"""Compare clang-format replacements with upstream, including multiline macros."""
from difflib import SequenceMatcher
from pathlib import Path
import subprocess
import sys
import xml.etree.ElementTree as ET


def replacements(src):
    xml = subprocess.check_output(
        [sys.argv[1], "--output-replacements-xml", "--assume-filename=" + path],
        input=src,
    )
    root = ET.fromstring(xml)
    assert root.get("incomplete_format") == "false"
    for element in root.findall("replacement"):
        yield (int(element.get("offset")), int(element.get("length")), element.text)


files = subprocess.check_output(
    ["git", "diff", "--name-only", "--", "*.c", "*.h"], text=True
).splitlines()
assert files
failed = False
for path in files:
    before = subprocess.check_output(["git", "show", "HEAD:" + path])
    after = Path(path).read_bytes()
    # Match complete unchanged lines. The same replacement at the same position
    # on such a line is pre-existing. All replacements on new lines are errors.
    blocks = SequenceMatcher(None, before.splitlines(True), after.splitlines(True),
                             autojunk=False).get_matching_blocks()
    old_lines = before.splitlines(True)
    new_lines = after.splitlines(True)
    existing = list(replacements(before))
    allowed = set()
    for a, b, size in blocks:
        start = sum(map(len, old_lines[:a]))
        end = start + sum(map(len, old_lines[a:a + size]))
        delta = sum(map(len, new_lines[:b])) - start
        for pos, length, text in existing:
            if start <= pos < end and pos + length <= end:
                allowed.add((pos + delta, length, text))
    unexpected = set(replacements(after)) - allowed
    print(path, len(existing), "upstream replacements,", len(unexpected), "new")
    for pos, _, _ in sorted(unexpected)[:5]:
        line = after[:pos].count(b"\n") + 1
        print(f"::error file={path},line={line}::New formatting difference on line {line}")
        failed = True
sys.exit(int(failed))
