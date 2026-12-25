# An npm engine badge for Shields.io

[Shields issue #12375](https://github.com/badges/shields/issues/12375) requests badges for more keys in the `engines` field. This [proposed service](engine.patch) reads the range from a package's latest registry metadata. The existing Node current and LTS badges keep their release comparisons. The proposed badge displays the declared range in blue, or a gray “not specified” when the key is missing.

For example, the proposed path `/npm/engine/@angular/cli/npm` requests the npm version range from the scoped package `@angular/cli`. This route is for a patched Shields checkout. It has not been deployed to shields.io.

## Test locally with Node 24 and npm 11

From this directory, run the following commands. The live test reads metadata for the npm package. The other examples use mocked registry responses.

```sh
git clone https://github.com/badges/shields.git upstream
cd upstream
git checkout --detach 07ee5e5523abe74aaa4560ada729d199cb4dbac6
git apply ../engine.patch
npm ci --ignore-scripts
npm rebuild re2
npm run pretest
npm run test:services -- --only=NpmEngine
```

[Verification workflow](https://github.com/Drfrostys/Drfrostys/actions/workflows/shields-engine.yml) · [Shields license](LICENSE-MIT)

The service and tests were prepared with Codex.
