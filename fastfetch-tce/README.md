# Counting loaded Tiny Core extensions with Fastfetch

[Tiny Core's `tce-status -i`](https://github.com/tinycorelinux/Core-scripts/blob/master/usr/bin/tce-status) lists entries in `/usr/local/tce.installed`. [The loader](https://github.com/tinycorelinux/Core-scripts/blob/master/usr/bin/tce-load) runs a startup script or creates a marker file for each loaded extension. A downloaded archive can still be waiting in the optional directory.

[This patch](tce.patch) addresses the TCE entry in [Fastfetch #1203](https://github.com/fastfetch-cli/fastfetch/issues/1203). It uses Fastfetch’s existing file counter and appends `{tce}` as argument 56 to preserve custom formats that use existing positions.

[The Linux check](https://github.com/Drfrostys/Drfrostys/actions/workflows/fastfetch-tce.yml) builds Fastfetch twice using a temporary package root. It exercises both the detector and a build that removes it. The fixture contains a marker, a linked startup script, a downloaded archive and unrelated entries. A real Tiny Core installation is outside this test.

## Reproduce on Linux

With a C23 compiler, CMake, Git, Ninja and Python 3 installed, run from this directory.

```bash
git clone https://github.com/fastfetch-cli/fastfetch.git upstream
git -C upstream checkout --detach e81b6d421ef12ac20755ac45c59abff698555458
git -C upstream apply ../tce.patch
tmp=$(mktemp -d)
cmake -S upstream -B "$tmp/build" -G Ninja -DBUILD_TESTS=ON -DENABLE_RPM=OFF \
  -DCMAKE_BUILD_TYPE=Debug -DTARGET_DIR_ROOT="$tmp/fixture-root"
cmake --build "$tmp/build" --parallel 4
ctest --test-dir "$tmp/build" --output-on-failure
python3 verify.py "$tmp/build/fastfetch" "$tmp/fixture-root" enabled
```

The patch and verification script were prepared with Codex. The [Fastfetch license](LICENSE) accompanies the patch.
