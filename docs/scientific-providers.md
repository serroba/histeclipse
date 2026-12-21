# Independent scientific data for one frontend

Local datasets continue to use the site's relative base and their existing contracts. The first independent provider is [Histeclipse Universe](https://github.com/serroba/histeclipse-universe). Open **Explore → Space → Distant galaxies** to request its catalogue. The browser combines these measurements with the local publication registry. Selecting another object uses the loaded records. An unavailable provider leaves the rest of the app usable.

## Choosing where data lives

Keep one frontend. A lazy request still consumes Pages space if the file ships in `dist/`. Moving the generator to another repository saves space only when the browser also loads the published files from there.

- Keep the default globe, common navigation, small indexes and essential fallback imagery local. Check what a fresh Earth visit requests. Preserve the credits and discovery links in `/data/` when files move.
- For a growing collection or a proposed addition over 10 MB, measure all files together, estimate the cost of retaining old versions and check request frequency. This is a review threshold. Prefer an existing provider with the same subject and release cycle. Start another when capacity or independent maintenance warrants it.
- Keep raw downloads in the archive. Publish only derived files the viewer needs. Record the source, revision, checksum, licence, attribution and transformation. Review redistribution terms for both records and images.

## Measuring the published site

Run these commands from the repository root on the base and proposed revisions in separate clean checkouts. Use a fresh temporary directory each time.

```sh
pnpm build
pnpm check:bodies
python3 .github/scripts/pages_size.py dist --move-maps-to "$(mktemp -d)/source-maps"
```

Vite writes hidden maps alongside the JavaScript. The startup check needs those maps. The last command moves them out of `dist/assets/`, then counts every remaining file in `dist/`. Rebuild before repeating the startup check. To measure a prepared directory again, run `python3 .github/scripts/pages_size.py dist` without the move option.

Report the file count, byte change and remaining space in the PR. CI and Deploy enforce **990,000,000 uncompressed bytes**. The Pages upload and both live file checks use the same prepared directory. For production debugging, download the **source-maps** artifact from the matching Deploy run within seven days and match the hashed script name. Maps from a different build may point to the wrong source.

Track Git history, published size and monthly bandwidth separately. [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) apply to the published site even when Cloudflare caches responses. Edge bytes include cache hits. Removing files from a deployment leaves earlier Git commits intact.

## Earth handoff

[Earth](https://github.com/serroba/histeclipse-earth) publishes derived maps. This viewer owns pipeline code, small grid headers, the catalogue, tests and [pins](../src/data/scientificProviders.json). Check [#1996](https://github.com/serroba/histeclipse/issues/1996) and [#1900](https://github.com/serroba/histeclipse/issues/1900) for deployment measurements and progress.

| Product              | Pin or location            | What to update                                                                                                                      |
| -------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| NOAA ERSST and OISST | `earth`                    | Monthly maps in numeric releases. Keep the NOAA indices and composites local.                                                       |
| IAP currents         | `currents`                 | Monthly maps in `currents-X.Y.Z`, with separate decade indexes for `surface` and `1500m`.                                           |
| IAP temperature      | Local, publication on hold | Includes the three monthly depths, four annual deep levels and equatorial ENSO sections.                                            |
| Optional relief      | Local, proposed next       | Trial level 4 first, with coarse levels local. Check WebP integrity, missing tiles, borders and fallback before removing any files. |

Both Earth pins share one `connect-src` path and one pool of PNGs. A release under the same path needs **no Cloudflare change**. For a new host, coordinate with concurrent deployments. Compare the live version tag and header with `pnpm csp` at that commit. An earlier deployment checks its own exact header.

### IAP redistribution review

Checked 21 December 2026. Record evidence for each product separately.

- **Currents cleared.** The [CAS Oceanographic Data Center entry](https://msdc.qdio.ac.cn/data/metadata-special-detail?id=1530625175370862593) for [CSTR 33685.11.IOCAS.20220530.003](https://cstr.cn/33685.11.IOCAS.20220530.003) covers the monthly 1° product, January 1940 to December 2021, 41 depths. Its BY link points to [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep the creator, source, licence, CODC acknowledgement and description of the selected depths, masking, interpolation and encoding with the data. The centre asks users to submit public results through its portal.
- **Temperature on hold.** The [Qingdao record](https://www.nsfcodc.cn/database/metadataservices-detail-82111.htm) and [NCDC record](https://www.ncdc.ac.cn/portal/metadata/312667f1-01be-43c7-9e9b-b9f901586a24) list CC BY 4.0 for IAPv4 through 2023. The [CAS v4.2 record](https://msdc.qdio.ac.cn/data/metadata-special-detail?id=1746836580808540162&otherId=1746836581001478146) lists full access through 2025 with an empty licence field. It points to gridded temperature. Our [pipeline](../data-pipeline/src/histeclipse_pipeline/ocean_temperature.py) pins the November 2026 **anomaly** archives through September 2026. Matching dates alone cannot establish that even earlier frames came from the licensed release.
- Obtain evidence from IAP or CODC covering the exact `Temperature_Anomaly_IAPv4.2_gridded_data_*.zip` release. Ask whether both the existing public viewer and a public GitHub repository with retained versions may serve the derived PNGs, what attribution is required and how to report the results. Alternatively rebuild from verified licensed inputs and compare coverage and values. Keep `reuse: source` pending review. Recheck [the ENSO section reader](../src/features/enso/sectionMaps.ts) and annual deep maps before switching. No permission is implied for other IAP products.

### Updating currents

1. Stage `ocean-currents` outside `public/` with [the pipeline](../data-pipeline/src/histeclipse_pipeline/ocean_currents.py). Use the [Earth publisher](https://github.com/serroba/histeclipse-earth#reproduce-currents-100) to write a new currents version. Keep its header byte-identical to the viewer header. Check both grids, coverage, masks, seams and the previous pin.
2. Wait for Earth CI and Pages. Compare the manifest, header, all indexes and sampled images byte for byte over HTTPS with the viewer Origin and CORS response. Update only the currents pin and `e2e/fixtures/currents/`. Keep the licence and `imageManifest` in the public catalogue.
3. Run `pnpm exec vitest run src/data/earthMaps.test.ts src/features/oceanCurrents src/globe/monthlyMaps.test.ts` and `CURRENTS_LIVE=1 pnpm exec playwright test e2e/oceanCurrents.spec.ts --project desktop --project mobile`. Check no startup fetch, retry, both depth scales and the last-year fallback. After deploy, repeat against the production `BASE_URL`.
4. Roll back corrections by restoring the previous pin, matching header and fixtures. For the first switch, revert the viewer migration if it still fits the budget. Retain the published files for cached tabs.

## Earth and ENSO

[Histeclipse Earth](https://github.com/serroba/histeclipse-earth) publishes two NOAA sea surface temperature series. ERSST v6 runs from January 1854 to August 1981. OISST v2.1 takes over in September 1981. The ENSO layer requests a pinned manifest, a verified decade index and only the selected and prefetched months. It verifies the image bytes and checks the grid before painting. The layer offers a retry if a map fails. The ENSO indices, small grid headers, composites and equatorial section remain local.

- Build monthly images in a staging directory outside `public/` using the [pipeline commands](rebuild.md). Preserve the source headers, grid, credit and units. For `enso-early` keep the reconstructed index in the frontend. Send the two monthly folders to the [Earth publisher](https://github.com/serroba/histeclipse-earth#format-and-updates).
- After Earth CI and Pages pass, verify the HTTPS manifest, indexes and a sample of images against the reviewed commit from the viewer origin. Keep both grid headers identical to the pinned copies. Update the Earth pin and the small test samples in `e2e/fixtures/earth/` together. Never copy the full series into the viewer.
- Run `pnpm exec vitest run src/data/earthMaps.test.ts src/features/enso` and `pnpm exec playwright test e2e/enso.spec.ts`. Set `ENSO_LIVE=1` to use the published data for all cases. Verify both sides of September 1981, pixel readback, mobile, a failed provider and retry. Check the live security policy permits only the Earth release path in `connect-src`.
- Roll back a correction by restoring the previous pin, headers and fixtures. For the first cutover, revert the frontend migration to restore the local images and restore the previous Cloudflare policy after the viewer rolls back. Keep the Earth release available for cached tabs.

## Planned migrations

[#1996](https://github.com/serroba/histeclipse/issues/1996) tracks the following proposals. The current reader and rules are described below.

1. For new releases, let independently versioned indexes refer to shared immutable files by digest. Keep old manifests and URLs valid. Test that a correction stores only changed files. Never copy a whole tile pyramid just to update one record.
2. Under [#1900](https://github.com/serroba/histeclipse/issues/1900), keep temperature on hold and move optional ice-age relief in stages with a local fallback. Keep frequently used ancient Earth maps local initially.
3. Before moving a layer, publish and verify the remote files, test a pinned preview and rehearse rollback. Compare dates, pixel values, seams, rendering and mobile load cost. Test CORS, the production content policy, outage, retry and corrupt files. Check every consumer, including readers that sample a canvas. Keep the previous build available for a first migration. Remove local copies only after verification.
4. Revisit museum collections under [#1901](https://github.com/serroba/histeclipse/issues/1901) before the next large import. After the Earth migration, the proposed frontend warning and limit are 700 MB and 800 MB. Earth enforces a warning and a limit of 550 MB and 750 MB.

## What a release contains

Each entry in [the registry](../src/data/scientificProviders.json) names a reviewed HTTPS root ending in a slash, a fixed release, a SHA-256 digest of its manifest and the source IDs credited by that release. Only reviewed roots belong in this file. The browser never accepts a data host from a shared link.

The [manifest](https://serroba.github.io/histeclipse-universe/releases/1.2.0/manifest.json) at `releases/<version>/manifest.json` names the source and release. Each dataset has a distinct ID, one relative JSON filename, decoded byte count and SHA-256 digest. Version 1 limits the manifest to 64 KiB and each file to 1 MiB. Use small indexed files for larger datasets. The digest covers UTF-8 bytes including the final newline, before HTTP compression.

[The reader](../src/data/releaseFile.ts) checks the pinned manifest, release identity, safe filenames, size, checksum, schema and registered credit IDs. [The landmark contract](../src/data/scientificSources.ts) separates measured redshift from model-derived distances and ages. The underlying papers, calculation method and limits are on the [provider page](https://serroba.github.io/histeclipse-universe/).

## Beyond the Milky Way

Zoom out in the globe’s years view through **Milky Way → Local Group → Virgo → Cosmic web → Observable universe**. The same camera turns the whole field. Select a name or pick from **Nearby galaxies** to see the measurements, uncertainties, papers and any available photographs. **Zoom to galaxy** looks back past the object towards home. The gold Milky Way label takes you back in.

The [nearby landmarks](../src/features/milkyWay/neighbours.ts) are a selection of 14 galaxies, including the Magellanic Clouds, Andromeda and Triangulum. We place them in J2000 directions at independently estimated distances. At close range the ovals use approximate projected diameters, axis ratios and position angles from [RC3](https://heasarc.gsfc.nasa.gov/w3browse/all/rc3.html). Unresolved markers have a minimum screen size. The shapes are guides. The photographs show the actual observations from our own vantage point. Individual positions are suppressed in geological time.

## Coverage and the observable horizon

The last stop fits the particle horizon round Earth. Its radius in our [expansion model](cosmic-expansion.md) is 46.19 billion light-years today. The view labels the **diameter** of 92.4 billion light-years at that stop. The camera is a virtual viewpoint outside the sphere. Its distance from Earth at other stops measures the zoom level. The guide rings use the apparent limb of a sphere in perspective. They are distance references, not measured structures.

The [provider's data notes](https://serroba.github.io/histeclipse-universe/desi.html) document the cuts, sampling, source files, licences and acknowledgements for release 1.2.0.

| Sample                                                                       | Positions | Range                                                         | Display    |
| ---------------------------------------------------------------------------- | --------: | ------------------------------------------------------------- | ---------- |
| [HECATEv2](https://doi.org/10.26093/cds/vizier/bg-h4/rfcc)                   |     4,096 | 1 to 44 Mpc, using catalogue distances                        | Faint blue |
| [DESI DR1](https://data.desi.lbl.gov/doc/releases/dr1/) Bright Galaxy Survey |    12,288 | z 0.01 to 0.4, excluding the detailed strip where it overlaps | Faint blue |
| DESI luminous red galaxies                                                   |     4,096 | z 0.4 to 0.8                                                  | Salmon     |
| DESI quasars                                                                 |     8,192 | z 0.8 to 3.5                                                  | Violet     |

Each interval includes its lower limit and excludes its upper limit before rounding. The first two samples share `context.json` (442,886 bytes), the other two share `deep.json` (321,750 bytes). Each loads only when the zoom reaches its region. No individual survey files are served from the frontend. If several positions project into one small screen cell, the mark stays at an observed position and brightens with the number of sampled points. The sample favours nearby galaxies. Neither brightness nor gaps measure true galaxy density.

The five distant objects use the same redshifts and distances as **Distant galaxies**, paired with [published sky positions](../src/features/milkyWay/distantPositions.ts). Select a diamond or use **Partial sky coverage → Distant objects** for the light travel time, distance estimates and references. The main DESI samples reach about 22.7 billion light-years. Only individual named objects extend farther. The horizon remains available offline.

## A slice of the cosmic web

**Explore → Space → [The cosmic web](https://histeclipse.limits.world/?cosmos=desi)** moves the same camera out to a thin strip of the DESI DR1 Bright Galaxy Survey. The [provider notes](https://serroba.github.io/histeclipse-universe/desi.html) give the exact cuts, masks, sampling, paper, CC BY 4.0 licence and DESI acknowledgements. The directions and redshifts come from the catalogue. Distance today uses the [expansion model](cosmic-expansion.md). A galaxy’s own motion introduces uncertainty. A gap in the sample is insufficient evidence for a cosmic void.

The strip retained from release 1.1.0 contains 46,207 distinct targets in a strip with right ascension 130° to 230°, declination −5° to +5° and redshift 0.1 to 0.4. The 15 windows partition the strip into five 20° sectors and three redshift intervals of width 0.1. Each includes its lower boundary and excludes its upper boundary. The plot projects right ascension, declination and estimated comoving distance through the globe camera. A window filters those points in place. Pick a dot or use the arrow keys with the selected galaxy focused. The address bar includes the target ID as a decimal string so all 17 digits survive. For example, [this galaxy in the outer band](https://histeclipse.limits.world/?cosmos=desi-4-2-39627854840859337) opens in sector 4, depth 2, both counted from zero.

The browser shares the verified manifest across layers. The interactive strip requests a 325,539-byte overview with 4,096 sampled targets and a tile index. Selecting a window replaces the plotted data with that tile, up to 422,874 bytes in this release. These sizes are before HTTP compression. The [reader](../src/data/survey.ts) checks boundaries, counts, IDs and credits. It retains the overview and current window, with no growing history of downloaded tiles. If a tile fails, the previous selection stays usable. On opening, widths up to 740 CSS pixels use batches of 2,048 points. Larger views allow 6,000. The largest tile has 5,340. Canvas resolution is capped at twice its CSS dimensions.

The [format benchmark](https://github.com/serroba/histeclipse-universe/tree/main/benchmarks) measures storage, transfer including decoder, sampled JS memory and time to first points under mobile emulation. Offline preparation can use Parquet with Zstandard. The small gain in cold transfer did not justify a client decoder and higher measured memory here. All published files use the same pinned JSON contract.

## Publish, verify and pin

1. Publish a new immutable directory in the provider repo after its checks pass. Keep earlier versions available for existing tabs and rollback. Universe uses a public GitHub repository, standard Linux runners and GitHub Pages. Its [release workflow](https://github.com/serroba/histeclipse-universe/blob/main/.github/workflows/release.yml) checks the full published tree against 250 MB.
2. Fetch the files over HTTPS. Compare the manifest digest and file checksums to the reviewed provider commit. Confirm CORS allows the Histeclipse origin, HTTPS returns 200 directly and the content is JSON.
3. Update the frontend pin and source IDs together. Register each publication in `src/sources/sources.json` and `citations.json`. For the Universe landmark tests, copy the exact manifest and landmark file to `e2e/fixtures/universe/` for offline compatibility tests. Those fixtures are never deployed.
4. Run `pnpm exec vitest run src/data/scientificSources.test.ts e2e/csp.unit.ts src/sources/registry.test.ts` and `pnpm exec playwright test e2e/universe.spec.ts`. Preview the build with `pnpm preview`. Open the viewer against the real host, verify a paper link and switch objects while watching the network. No provider requests should precede opening the view.
5. For the first deployment of a new host, coordinate the Cloudflare response header with the frontend rollout. Use `pnpm csp` to generate the exact production policy. The only addition for Universe is `https://serroba.github.io/histeclipse-universe/releases/` in `connect-src`. Keep script and image permissions unchanged. Verify the live policy and viewer after deployment. A version change under the same path needs no header change.
6. For rollback, restore the last known good frontend pin and matching fixture. If removing the provider entirely, restore the production policy alongside the app.
