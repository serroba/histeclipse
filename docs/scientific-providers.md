# Independent scientific data for one frontend

Local datasets continue to use the site's relative base and their existing contracts. The first independent provider is [Histeclipse Universe](https://github.com/serroba/histeclipse-universe). Open **Explore → Space → Distant galaxies** to request its catalogue. The browser combines these measurements with the local publication registry. Selecting another object uses the loaded records. An unavailable provider leaves the rest of the app usable.

## What a release contains

Each entry in [the registry](../src/data/scientificProviders.json) names a reviewed HTTPS root ending in a slash, a fixed release, a SHA-256 digest of its manifest and the source IDs credited by that release. Only reviewed roots belong in this file. The browser never accepts a data host from a shared link.

The [manifest](https://serroba.github.io/histeclipse-universe/releases/1.0.1/manifest.json) at `releases/<version>/manifest.json` names the source and release. Each dataset has a distinct ID, one relative JSON filename, decoded byte count and SHA-256 digest. Version 1 limits the manifest to 64 KiB and each file to 1 MiB. Use small indexed files for larger datasets. The digest covers UTF-8 bytes including the final newline, before HTTP compression.

[The reader](../src/data/releaseFile.ts) checks the pinned manifest, release identity, safe filenames, size, checksum, schema and registered credit IDs. [The landmark contract](../src/data/scientificSources.ts) separates measured redshift from model-derived distances and ages. The underlying papers, calculation method and limits are on the [provider page](https://serroba.github.io/histeclipse-universe/).

## Publish, verify and pin

1. Publish a new immutable directory in the provider repo after its checks pass. Keep earlier versions available for existing tabs and rollback. The first provider uses a public GitHub repository, standard Linux runners and GitHub Pages, with a 10 MB project budget. No database, additional domain or paid compute is required.
2. Fetch the files over HTTPS. Compare the manifest digest and file checksums to the reviewed provider commit. Confirm CORS allows the Histeclipse origin, HTTPS returns 200 directly and the content is JSON.
3. Update the frontend pin and source IDs together. Register each publication in `src/sources/sources.json` and `citations.json`. For this small release, copy the exact two files to `e2e/fixtures/universe/` for offline compatibility tests. Those fixtures are never deployed.
4. Run `pnpm exec vitest run src/data/scientificSources.test.ts e2e/csp.unit.ts src/sources/registry.test.ts` and `pnpm exec playwright test e2e/universe.spec.ts`. Preview the build with `pnpm preview`. Open the viewer against the real host, verify a paper link and switch objects while watching the network. No provider requests should precede opening the view.
5. For the first deployment of a new host, coordinate the Cloudflare response header with the frontend rollout. Use `pnpm csp` to generate the exact production policy. The only addition for Universe is `https://serroba.github.io/histeclipse-universe/releases/` in `connect-src`. Keep script and image permissions unchanged. Verify the live policy and viewer after deployment. A version change under the same path needs no header change.
6. For rollback, restore the last known good frontend pin and matching fixture. If removing the provider entirely, restore the production policy alongside the app.

The frontend CI and deployment jobs run `python3 .github/scripts/pages_size.py dist` after building. The 990 MB ceiling includes source maps and leaves headroom below the [GitHub Pages published site limit](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). Track traffic separately. The size check cannot guarantee bandwidth.
