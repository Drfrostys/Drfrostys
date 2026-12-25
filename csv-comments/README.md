# CSV comments after quoted fields

With [full-line comments](https://csv.js.org/parse/options/comment_no_infix/) enabled, a marker after a quoted field belongs to the CSV record. If the delimiter is also `#`, parsing `""#second` should keep both fields. The original parser drops the second one. With a comma delimiter, `"value"#tail` should trigger the same invalid closing quote error as `"value"!tail`.

The candidate patch updates the closing quote check and the decision to start a comment. It keeps the default behavior of inline comments.

## Reproduce

Run in this directory with Node.js 24 and Git. The example inputs are synthetic.

```sh
git clone https://github.com/adaltas/node-csv.git upstream
git -C upstream checkout --detach 2a23e5d84896d9e726937aee005d641ee5e01239
node verify.mjs upstream original
git -C upstream apply ../quoted-fields.patch
node verify.mjs upstream patched
```

The original check records the observed failures as well as the controls. The patched check asserts the intended output. Both run the synchronous parser, feed streams a byte at a time and try all two-chunk splits, including splits within multibyte text.

[Workflow and upstream tests](../.github/workflows/csv-comments.yml) · [Upstream MIT license](LICENSE)
