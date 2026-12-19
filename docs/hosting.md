# Hosting McKeldin Mall

The release target is [McKeldin Mall on GitHub Pages](https://eshan327.github.io/umd-simulator/). Share that URL with players. The game runs on the visitor’s device and fetches its assets from the same static site. There is no application server, live map lookup or campus account dependency.

## GitHub Pages releases

[Publish McKeldin Mall](../.github/workflows/pages.yml) runs on pushes to `main` and supports manual runs from GitHub Actions. It installs the locked dependencies with Node.js 24, runs the Node tests, type-checks and builds the game, and checks the contents of `dist/`. A separate job publishes the resulting artifact to the `github-pages` environment. Only that job receives deployment permissions.

The workflow publishes **only `dist/`**. It excludes the source study directory, development docs, browser reports and standalone edition. The game bundles the processed geographic data it needs. Keep the [source and license notices](../public/credits.txt) and [character credits](../public/assets/people/CREDITS.txt) in each build.

### Check a release locally

Use Node.js 24 to match the GitHub Pages workflow.

```sh
npm ci
npm test
npm run build
node scripts/check-static.mjs
```

[The static check](../scripts/check-static.mjs) verifies the index, error page, headers file and three audio files. It rejects unintended directories and files over the optional Wrangler target’s size limit. It reports the file count, total uncompressed size and largest file.

Before publishing, verify the assets and notices separately. These local commands for macOS or Linux compare the release with the source assets and check both modified character models against the local SHA-256 digests in their credits. Each model should report `OK`. The original publisher digests identify the files before mesh processing.

```sh
diff -qr public/assets dist/assets
cmp public/credits.txt dist/credits.txt
(
  cd dist/assets/people || exit 1
  awk '/^[[:alnum:]-]+\.glb$/ {name=$0} /^Local SHA-256 / {print $3 "  " name}' CREDITS.txt | shasum -a 256 -c -
)
```

The asset comparison and browser tests run separately from the Pages workflow. Start the local preview after checking the files.

```sh
npm run preview -- --host 127.0.0.1 --port 4181 --strictPort
```

Open [the preview](http://127.0.0.1:4181/) in desktop Chrome. From another terminal, run the [browser and district suites](../README.md#verification) against that preview.

### Verify the public URL

After a successful publish, check the workflow’s deployment URL in a fresh Chrome window.

1. Confirm that the fountain, trees, skyline and students load. Check the browser network panel for missing scripts, textures or character models.
2. Choose **B → McKeldin Library → Travel to entrance**, press **E**, change floors with **B** and try **T → Date & weather → Rain → ✓**. Check the indoor sound and the transition back outside.
3. Use **C → Copy view link** on an indoor floor. Open the link in a second tab and verify the building, floor, lighting and camera. The part after `#view=` encodes the view. Local comparison images and conversations stay out of the link.
4. Open **Settings & controls → Data & credits** and confirm the release notices load under the project URL.
5. Open a missing path under `/umd-simulator/` and confirm the **Return to McKeldin Mall** link brings you back to the game.

If a release fails, check which workflow step failed before retrying. For a regression in a published build, revert the responsible change on `main` and verify the next deployment.

## Paths and updates

The Pages URL includes the project prefix `/umd-simulator/`. [Vite](../vite.config.ts) uses a relative base. Load new runtime files through [the asset helper](../src/assets.ts) and preserve relative links in HTML. A leading slash would resolve to the domain root. The [error page](../public/404.html) handles the project prefix explicitly so its return link also works on nested paths.

Vite gives compiled files content hashes. Files copied from `public/assets/` keep their names, so use a new name when replacing a model or texture incompatibly. The [Wrangler headers file](../public/_headers) applies to Cloudflare hosting. Check actual response headers on Pages when investigating stale assets.

## Optional standalone copy

Run `npm run portable` after `npm ci` to create `portable/McKeldin-Mall.html`. Open it directly in Chrome with networking disabled to verify offline playback. The [portable builder](../scripts/portable.mjs) embeds the code, styles, fonts, WebP textures, GLB models, MP3 and WAV recordings and credits. Update that list if adding other file types. The generated copy stays out of Git and the Pages artifact. Rebuild it after changing the scene or notices.

## Optional Wrangler preview

[Wrangler](../wrangler.jsonc) is available for checking the same static output with Cloudflare’s local runtime. Neither command publishes a site.

```sh
npm run host:check
npm run host:preview
```

The first command builds, checks the output and runs a deployment dry run. The second serves the result at [localhost on port 8787](http://127.0.0.1:8787/). Use `URL=http://127.0.0.1:8787/ node tests/district.mjs` to check that preview. The separate `npm run deploy` script publishes to Cloudflare and is outside the GitHub Pages workflow.
