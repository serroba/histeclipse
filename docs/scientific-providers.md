# Independent scientific data for one frontend

Local datasets continue to use the site's relative base and their existing contracts. The first independent provider is [Histeclipse Universe](https://github.com/serroba/histeclipse-universe). **Explore → Space → Distant galaxies** flies out to the farthest galaxy in its catalogue, which is requested once the view is that far out. The browser combines these measurements with the local publication registry. Selecting another object uses the loaded records. An unavailable provider leaves the rest of the app usable.

## Choosing where data lives

**Decide before importing.** Recommend a destination for each part, including the project name. When the user has not specified or approved it, ask once and wait for confirmation before bringing in files or publishing. Continue research and estimation while the choice is open. Follow an existing decision for routine updates unless the scope, cost, rights or host changes.

| What the reader needs                                                                                    | Project and delivery                                                                                                            |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| First view, ordinary navigation, common numbers, search, small indexes, credits, low-resolution fallback | `serroba/histeclipse`, the viewer on GitHub Pages behind Cloudflare. Local means shipped with the viewer.                       |
| Optional Earth maps by place, date, depth or zoom                                                        | [histeclipse-earth](https://github.com/serroba/histeclipse-earth) directly from GitHub Pages, only on use                       |
| Optional space catalogues and sky tiles                                                                  | [histeclipse-universe](https://github.com/serroba/histeclipse-universe) directly from GitHub Pages                              |
| Large museum or specimen collections                                                                     | Review [#1901](https://github.com/serroba/histeclipse/issues/1901) and propose a destination. No dedicated provider is assumed. |
| Raw sources, intermediate outputs or unclear redistribution rights                                       | Keep outside public sites in the archive or private staging. Resolve rights before any public push.                             |

For example, “I recommend keeping the small place index in histeclipse and loading optional terrain from histeclipse-earth. That would add 2 MB here and 80 MB there. Four 250 kB tiles per close-up at 1,000 visits a month would add about 1 GB monthly before caching. The coarse map still works offline from the provider. The source permits redistribution with credit. Does that split work for you?” Replace the example with measured sizes, licence details and explicit assumptions.

Keep one frontend. A lazy request still consumes Pages space if the file ships in `dist/`. Moving the generator to another repository saves space only when the browser also loads the published files from there.

- Keep the default globe, common navigation, small indexes and essential fallback imagery local. Check what a fresh Earth visit requests. Preserve the credits and discovery links in `/data/` when files move.
- For a growing collection or a proposed addition over 10 MB, measure all files together, estimate the cost of retaining old versions and check request frequency. This is a review threshold. Prefer an existing provider with the same subject and release cycle. Start another when capacity or independent maintenance warrants it.
- Keep raw downloads in the archive. Publish only derived files the viewer needs. Record the source, revision, checksum, licence, attribution and transformation. Review redistribution terms for both records and images.

### Keep hosting costs predictable

- Aim for zero extra spend. Use the existing sites and standard public CI. Do not enable paid tiers, metered storage or compute, larger runners, LFS billing or overages without explicit approval of the service, limit and controls. A warning alone cannot cap spending.
- Estimate cold and repeat requests for a typical phone, including nearby tiles and prefetch. Multiply transferred bytes per interaction by likely monthly interactions and include a heavy-use case. Check deployment size with retained releases, traffic and cache hits separately. Many small tiles can cost more bandwidth than one rarely opened large file.
- [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) include a 1 GB published site and a soft 100 GB monthly bandwidth limit. Check each site and current terms before large imports. Budget for the whole project and avoid creating repositories just to bypass quotas. Use viewport requests, bounded caches, small indexes and shared immutable objects. Reduce resolution or prefetch if estimates approach a limit.
- Cloudflare fronts the viewer. Its edge totals include cache hits and exclude direct requests to Earth and Universe. Use origin measurements where available and label estimates. Check a full week after a migration. Follow [Cloudflare's CDN terms](https://www.cloudflare.com/service-specific-terms-application-services/) and keep bulk archives off the web CDN. Verify billing settings before assuming any dollar cap.

## Bandwidth monitoring

For automated browser traffic use the [test transfer budget](../e2e/CI-BUDGET.md#browser-transfer-budget). Keep routine regression on localhost. Compare the marked viewer traffic after 30 full UTC days with the [December baseline](https://github.com/serroba/histeclipse/issues/1996) of 142.27 GB. Aim for under 20 GB. This is a review target, not an estimate of provider usage.

One [Bandwidth workflow](https://github.com/serroba/histeclipse/actions/workflows/bandwidth.yml) covers all three projects daily at 05:43 UTC and on **Run workflow**. Open a run's summary or the last step's log. Compare like steps across runs. Reproduce with Node 24, `pnpm install --frozen-lockfile`, `pnpm exec playwright install chromium` and `node e2e/perf/bandwidth.ts`. It visits production. Use one central job on a standard public runner, with no provider scripts, analytics credentials, extra artifacts or paid resources.

The check uses a Pixel 7 profile. It measures completed response bodies after compression by project, counts canceled requests separately and shows decimal GB for 1,000 identical interactions. Partial bytes from canceled viewer preloads are unknown. Browser telemetry export is blocked for the probe. Traffic to the sites themselves still counts. These are repeatable samples. They cannot measure total visitors.

| Step                          | Viewer |      Earth |   Universe |
| ----------------------------- | -----: | ---------: | ---------: |
| Cold startup                  | 3.5 MB | 0 requests | 0 requests |
| Open Cosmic web after startup | 3.5 MB | 0 requests |       2 MB |
| Cold level 4 terrain close-up | 7.5 MB |     0.5 MB | 0 requests |

These are internal regression thresholds with room above the initial samples. The Cosmic web step waits for DESI and 6dF and gives later tile batches five seconds to start before checking for network idle. The initial survey title alone can show only about 0.57 MB. The [first hosted sample](https://github.com/serroba/histeclipse/actions/runs/50740861466) and a longer mobile check both transferred about 1.29 MB from Universe. Keep the 2 MB review threshold separate from the monthly Pages limit.

The job fails on excess transfer, unexpected provider use, a missing expected transfer or an incomplete sample. Inspect failed runs and rerun once to distinguish transient network errors. Verify the rendered layer, active pins, cache behavior and request fan-out before adjusting a threshold. This independent job does not gate deployments.

### Review before increasing traffic

1. Check [real browser demand and viewer edge bytes](telemetry.md#bandwidth-by-project) for the last 30 complete UTC days. Report dates, measured and total requests, bytes and missing coverage for each project. Before a full month of data exists, label the shorter window. Direct GitHub Pages downloads outside the viewer remain unobserved. Keep unknown values visible.
2. Model typical and heavy use separately. For each site multiply extra encoded bytes per interaction by interactions per month, including prefetch, panning and animation. Add expected growth to comparable observed usage. Avoid double counting startup, browser cache hits or edge traffic. The daily sample measures one path per provider. Measure additional paths before adding detail.
3. Use 75 GB per site as an early review point against the [100 GB monthly soft limit](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). This is a manual planning check. Neither the daily probe nor GitHub's repository traffic API can enforce a monthly cap. If the forecast approaches it, investigate large groups, narrow prefetch and reduce optional detail before expanding. Preserve the coarse fallback. Do not enable paid capacity or split sites just to evade limits.
4. Record the review on [#1996](https://github.com/serroba/histeclipse/issues/1996) and repeat after a rollout. For a new provider update the site allowlist, tests, sample and all affected agent guides.

## Reading the PR storage report

On any PR open **Checks**, follow the workflow to its run summary and look for **Pages storage**. The same numbers are in the reporting step log. Reports use read-only access and need no bot comments, new hosting or retained build artifacts.

| Site                                                        | Workflow           | Files measured                        |      Warning |                                              Limit |
| ----------------------------------------------------------- | ------------------ | ------------------------------------- | -----------: | -------------------------------------------------: |
| Viewer                                                      | Visual comparison  | Prepared `dist/`                      | Above 700 MB |                                             800 MB |
| [Earth](https://github.com/serroba/histeclipse-earth)       | Verify and publish | All of `docs/` including old versions | Above 550 MB |                                             750 MB |
| [Universe](https://github.com/serroba/histeclipse-universe) | Verify and publish | All of `docs/` including old versions |            — | Strictly below 250 MB including directory overhead |

Read the signed change against the PR base, file count, proposed total and remaining capacity. Sizes use decimal MB and uncompressed bytes. The table includes the five largest groups and the five largest absolute changes, including removals. Review growth over 10 MB or a warning against the [placement guide](#choosing-where-data-lives). Check retained objects and unrelated deletions even when net growth looks small. Recheck the actual deployment after merge. PR builds have no deployment secrets and intervening merges can affect totals.

The viewer reuses both visual comparison builds. Only documentation outside the runtime and pipeline-only changes can reuse one build for both columns. Each provider compares its checkout with Git blob sizes from the exact base SHA. Neither approach requires a previous workflow artifact. A missing base cannot establish zero growth. If a build fails before sizing, fix it and rerun. Keep the three copies of `pages_report.py` and their tests aligned when changing the format.

## Measuring the published site

Run these commands from the repository root on the base and proposed revisions in separate clean checkouts. Use a fresh temporary directory each time.

```sh
pnpm build
pnpm check:bodies
python3 .github/scripts/pages_size.py dist --move-maps-to "$(mktemp -d)/source-maps"
```

Vite writes hidden maps alongside the JavaScript. The startup check needs those maps. The last command moves them out of `dist/assets/`, then counts every remaining file in `dist/`. Rebuild before repeating the startup check. To measure a prepared directory again, run `python3 .github/scripts/pages_size.py dist` without the move option.

For a local comparison add `--base /path/to/base/dist` to the last command before moving maps from either build. CI and Deploy warn above **700,000,000 bytes** and enforce **800,000,000 uncompressed bytes** after the relief migration. The Pages upload and both live file checks use the same prepared directory. For production debugging, download the **source-maps** artifact from the matching Deploy run within seven days and match the hashed script name. Maps from a different build may point to the wrong source.

Track Git history, published size and monthly bandwidth separately. [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) apply to the published site even when Cloudflare caches responses. Edge bytes include cache hits. Removing files from a deployment leaves earlier Git commits intact.

## Earth handoff

[Earth](https://github.com/serroba/histeclipse-earth) publishes derived maps. This viewer owns pipeline code, small grid headers, the catalogue, tests and [pins](../src/data/scientificProviders.json). Check [#1996](https://github.com/serroba/histeclipse/issues/1996) and [#1900](https://github.com/serroba/histeclipse/issues/1900) for deployment measurements and progress.

The [energy metabolism import](energy-metabolism.md) keeps annual figures and population in the viewer. Earth serves the [optional national balances](#updating-energy-balances). Keep the snapshot date, XML test flag and edition differences visible with the figures. The overview works independently.

| Product              | Pin or location            | What to update                                                                                     |
| -------------------- | -------------------------- | -------------------------------------------------------------------------------------------------- |
| NOAA ERSST and OISST | `earth`                    | Monthly maps in numeric releases. Keep the NOAA indices and composites local.                      |
| IAP currents         | `currents`                 | Monthly maps in `currents-X.Y.Z`, with separate decade indexes for `surface` and `1500m`.          |
| IAP temperature      | Local, publication on hold | Includes the three monthly depths, four annual deep levels and equatorial ENSO sections.           |
| Mekong Delta         | `mekong`                   | Six ocean connections on a 30 m grid. See [Mekong Delta](#mekong-delta).                           |
| Optional relief      | `relief`                   | Sparse level 4 in `relief-X.Y.Z`. Keep levels 2 and 3 and the grid local.                          |
| Gas flares           | `flares`                   | One JSON file in `flares-X.Y.Z`. CC BY-NC 4.0, so keep it out of commercial use.                   |
| Oil and gas wells    | `wells`                    | One JSON file in `wells-X.Y.Z`. CC BY 4.0.                                                         |
| Mined land           | `mines`                    | One JSON file in `mines-X.Y.Z`. CC BY-SA 4.0: what is made from it is shared alike.                |
| Mines' outlines      | `mineOutlines`             | 71 JSON files, one a square of 20°, in `mine-outlines-X.Y.Z`. CC BY-SA 4.0 too.                    |
| Dams                 | `dams`                     | One JSON file in `dams-X.Y.Z`. CC BY 4.0.                                                          |
| Night lights         | `nightLights`              | One JSON file in `night-lights-X.Y.Z` and 33 shared WebPs, one a year. CC BY 4.0.                  |
| Fertiliser           | `fertiliser`               | One JSON file in `fertiliser-X.Y.Z` and 106 shared WebPs, one a year for each nutrient. CC BY 3.0. |
| Built-up land        | `builtUp`                  | One JSON file in `built-up-X.Y.Z` and 8 shared WebPs, one for every fifth year. CC BY 4.0.         |
| Groundwater          | `groundwater`              | One JSON file in `groundwater-X.Y.Z`. CC BY 4.0.                                                   |
| Land water           | `landWater`                | One JSON file in `land-water-X.Y.Z` and 21 shared WebPs, one a year but 2017 and 2018. CC BY 4.0.  |
| Farmland             | `farmland`                 | One JSON file in `farmland-X.Y.Z` and 60 shared WebPs, 10,000 BCE to 2020. CC BY 3.0.              |
| Forest loss          | `forestLoss`               | One JSON file in `forest-loss-X.Y.Z` and 25 shared WebPs, one a year. CC BY 4.0.                   |
| Haze and dust        | `haze`                     | One JSON file in `haze-X.Y.Z` and 23 shared WebPs, one a year. CC BY 4.0.                          |
| Heat and work        | `heatWork`                 | One JSON file in `heat-work-X.Y.Z` and four shared WebPs, one a level of warming. CC BY 4.0.       |
| Ocean acidity        | `oceanAcidity`             | One JSON file in `ocean-acidity-X.Y.Z` and 42 shared WebPs, one a year. CC0.                       |
| Close-up ground      | `ground`                   | Level 5 of the Blue Marble in `ground-X.Y.Z`, 2,048 WebPs. Keep level 4 and the grid local.        |
| Ozone layer          | `ozone`                    | One JSON file in `ozone-X.Y.Z` and 46 shared WebPs, two a season from 2003. CC BY 4.0.             |
| Moon-forming impact  | `moonImpact`               | One JSON file and one packed run in `moon-impact-X.Y.Z`. Our own simulation.                       |

All Earth pins share one `connect-src` path and one pool of digest-named PNGs and WebPs. A release under the same path needs **no Cloudflare change**. For a new host, coordinate with concurrent deployments. Compare the live version tag and header with `pnpm csp` at that commit. An earlier deployment checks its own exact header.

### Terrain

[Earth's terrain publisher](https://github.com/serroba/histeclipse-earth#terrain) serves 426 lossless level 4 tiles at 1′, originally 128,816,618 bytes. [NOAA ETOPO 2022](https://www.ncei.noaa.gov/access/metadata/landing-page/bin/iso?id=gov.noaa.ngdc.mgg.dem%3Aetopo_2022) is CC0 and [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) is public domain. Preserve credits and source digests.

1. Run `uv run histeclipse-pipeline relief-tiles --out "$stage/relief-tiles"` in `data-pipeline/` with a fresh staging directory outside `public/`. Copy only `manifest.json`, `2/` (4′) and `3/` (2′) to `public/textures/relief-tiles/`. Keep the grid byte-identical to the released grid. Pass the staging folder to the Earth publisher. Check every seam, including the date line, polar padding, water classes and the 86 omitted positions.
2. Verify the published manifest, grid, index, CORS and sampled objects before pinning. Update the exact JSON fixtures and one close-up WebP in `e2e/fixtures/relief/`. The [reader](../src/data/earthRelief.ts) verifies the index and bytes before decoding a 679 × 679 tile. Only visible detail is requested. Omitted tiles use the local parent. On timeout or bad data that parent stays visible even on a direct close-up. Leave the view and return to retry.
3. Run `RELIEF_LIVE=1 pnpm exec playwright test e2e/reliefTiles.spec.ts --project desktop --project mobile` to exercise live detail and simulated failure. Check the [Sunda close-up](https://histeclipse.limits.world/?ma=0.021&scale=ice&cam=5,107,1.015). Roll back a correction by restoring the previous pin, matching grid and fixtures. For the first cutover revert the full viewer migration, including the local level 4 files, and recheck the size before deployment. Keep all Earth versions intact.

### Mekong Delta

The [Earth release](https://github.com/serroba/histeclipse-earth#mekong-delta) serves six hypothetical levels in one 1,800 by 1,800 PNG. Opening **Mekong Delta · 30 m** in Coasts reads 244,490 bytes cold, including the manifest and header. At 1,000 opens a month that adds about 0.245 GB to Earth. Selecting a rise or zoom needs no further transfer. The ordinary globe and dated projections work without this dataset.

1. Keep the [Seeger and Minderhoud](https://doi.org/10.5281/zenodo.18347786) DeltaDTM v1.1 GeoTIFF, README, [Copernicus GLO-30](https://registry.opendata.aws/copernicus-dem/) water masks (N08 and N09, E105 and E106), checksums and working files in the private archive under `mekong/18347786/`. Preserve CC BY-NC-SA 4.0 for the adapted heights and both [WorldDEM-30 notices](https://dataspace.copernicus.eu/sites/default/files/media/files/2025-06/copernicus_contributing_mission_data_access_v2_cop_dem_licenses.pdf#page=22) for the water mask. Keep credits with any redistributed fixtures too.
2. In a fresh copy of that directory, follow the archived README for Python 3.13 and its pinned requirements. Check `shasum -a 256 -c sources.sha256`. Run `test_pilot.py`, `pilot.py` and `verify.py` in order. Review the [buffers, classes and reference](coasts-epic.md#mekong-delta-pilot). Match every class against the 36 staging tiles and check the six masks independently by component labelling. Keep the entire calculation off the phone.
3. Publish only the reviewed `classes.png` through the Earth publisher. For the first release its SHA-256 is `cea233561846614f598ebaa41cf6f475569a25702f2be916e22b1ca3a43b2db2`. The [verified upload](https://github.com/serroba/histeclipse-earth/actions/runs/52501731509) contained 360,331,444 bytes including old releases. Check CORS and byte equality of the deployed manifest, header and image before updating the viewer pin, credits and `e2e/fixtures/mekong/`. Run [the close-up tests](../e2e/mekong.spec.ts) on desktop and mobile. For corrections keep old objects and roll back by restoring the prior pin and matching fixtures. For the first release disable the close-up if necessary. The globe stays available.

### Close-up ground

[Earth's ground publisher](https://github.com/serroba/histeclipse-earth#close-up-ground) serves level 5 of NASA's [Blue Marble Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/), April 2004: 2,048 tiles of 675 × 675 pixels, 49,568,122 bytes, some 24 KB each. It is in the public domain, credited to NASA all the same. A view that comes close enough reads the manifest, a list of 21 KB for each of NASA's eight parts it touches, then the tiles in view: about 50 KB for one tile from 50 km up, and under 1 MB for a screen full of them. A thousand full screens are 1 GB at most. Level 4 and the grid stay in `public/textures/earth-tiles/`. A level 4 tile is drawn beneath until its finer ones arrive, and stays when they cannot be had. Leave the view and return to try again.

1. Run `uv run histeclipse-pipeline earth-tiles --out "$stage/earth-tiles"` in `data-pipeline/` with a fresh staging directory outside `public/`. Copy only `manifest.json` and `4/` to `public/textures/earth-tiles/`. Keep the grid byte-identical to the released grid. Pass the staging folder to the Earth publisher.
2. Compare the published manifest, grid, lists and tiles with the reviewed ones, with the viewer Origin and CORS response. Then update the `ground` pin and `e2e/fixtures/ground/` together. The [reader](../src/data/earthGround.ts) verifies each list and tile before drawing it.
3. Run `pnpm exec vitest run src/data/earthGround.test.ts src/globe` and `e2e/earthTiles.spec.ts`. Check the [Nile's delta](https://histeclipse.limits.world/?t=2024-04-08T12:00Z&cam=30,31,1.008). Roll back a correction by restoring the previous pin, matching grid and fixtures. To undo the move itself, revert the viewer's pull request, level 5 included, and recheck the size before deployment.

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

### Updating gas flares

[Zhizhin et al. (2026)](https://doi.org/10.5281/zenodo.23091822) is [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). The file carries the credit, the licence and what was changed. The Extraction layer reads it only when a reader picks **Gas fires**: one request, 214,759 bytes as Pages sent it on 25 December 2026.

1. Run `uv run histeclipse-pipeline gas-flares --out "$stage"` in `data-pipeline/` with a fresh staging directory outside `public/`. The [pipeline](../data-pipeline/src/histeclipse_pipeline/gas_flares.py) pins the source files by digest. Publish with the [Earth publisher](https://github.com/serroba/histeclipse-earth#gas-flares).
2. Compare the published manifest and file with the reviewed ones, with the viewer Origin and CORS response. Then update the `flares` pin and `e2e/fixtures/flares/` together.
3. Run `pnpm exec vitest run src/data/gasFlares.test.ts src/features/extraction` and the gas fires case in `e2e/time.spec.ts`. Roll back by restoring the previous pin and fixtures. Without the file, the layer offers a retry and its other lights still work.

### Updating oil and gas wells

The [OGIM database](https://doi.org/10.5281/zenodo.24505991) is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The file carries the credit, the licence and what was changed. The Extraction layer reads it only when a reader picks **Wells**: one request of about 165 KB compressed.

1. Run `uv run histeclipse-pipeline oil-gas-wells --out "$stage"` in `data-pipeline/` with a fresh staging directory outside `public/`. The [pipeline](../data-pipeline/src/histeclipse_pipeline/oil_gas_wells.py) pins the source, a GeoPackage of 3.8 GB, by digest: keep it in the archive. Check the dated share by country, and any single day with thousands of wells: it may stand for an unknown one. Publish with the [Earth publisher](https://github.com/serroba/histeclipse-earth#oil-and-gas-wells).
2. Compare the published manifest and file with the reviewed ones, with the viewer Origin and CORS response. Then update the `wells` pin and `e2e/fixtures/wells/` together.
3. Run `pnpm exec vitest run src/data/oilGasWells.test.ts src/features/extraction` and the wells step in `e2e/time.spec.ts`. Roll back by restoring the previous pin and fixtures. Without the file, the layer offers a retry and its other lights still work.

### Updating mined land

[Xu, Zhou and Xiao's data set](https://doi.org/10.5281/zenodo.22922125) is marked [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), but part of its outlines come from [Maus et al.](https://doi.org/10.1594/PANGAEA.942325), which are [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Our file is therefore CC BY-SA 4.0. It carries the credit, the licence and what was changed. The Metals layer reads it only when a reader picks **Mined land**: one request of about 233 KB compressed.

1. Run `uv run histeclipse-pipeline mined-land --out "$stage"` in `data-pipeline/` with a fresh staging directory outside `public/`. The [pipeline](../data-pipeline/src/histeclipse_pipeline/mined_land.py) pins the source, an archive of 89 MB, by digest: keep it in the archive. Only version 3 of the data set and later have the areas by year. Publish with the [Earth publisher](https://github.com/serroba/histeclipse-earth#mined-land).
2. Compare the published manifest and file with the reviewed ones, with the viewer Origin and CORS response. Then update the `mines` pin and `e2e/fixtures/mines/` together.
3. Run `pnpm exec vitest run src/data/minedLand.test.ts src/features/extraction` and the mined land case in `e2e/time.spec.ts`. Roll back by restoring the previous pin and fixtures. Without the file, the layer offers a retry and its other lights still work.

**The outlines** of the 2,610 mines of 5 km² or more come from the same archive, under the same licence: 1,713,490 bytes in 71 files, about 602 KB compressed. The layer reads them only close up with **Mined land** on, and only the squares in view: a small index, then at most about 40 KB compressed for each. `uv run histeclipse-pipeline mine-outlines --out "$stage"` writes them, from [this step](../data-pipeline/src/histeclipse_pipeline/mine_outlines.py). Then follow the steps above with the `mineOutlines` pin and `e2e/fixtures/mine-outlines/`, and run `pnpm exec vitest run src/data/mineOutlines.test.ts src/features/extraction`. Without them, the lights still work.

**Land that turned green again** is in both files, by the same steps. The authors count each time land turns from mine to plants or crops, so it can exceed what was cleared, and the difference between the two is not land still bare. Their own check for China found a quarter as much of it in another set of maps. A patch or a mine is drawn green once it is half or more of what was cleared there.

### Updating dams

[Global Dam Watch v1.0](https://doi.org/10.6084/m9.figshare.25988293) is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The file carries the credit, the licence and what was changed. The Dams layer reads it only when a reader turns the layer on: one request, 267,633 bytes as Pages sent it on 26 December 2026, about 0.27 GB for 1,000 openings. The world's total for each year stays in the viewer, in `public/data/dams-world.json`, so the strip under the years never waits for Earth.

1. Run `uv run histeclipse-pipeline dams --out "$stage"` in `data-pipeline/` with a fresh staging directory outside `public/`. The [pipeline](../data-pipeline/src/histeclipse_pipeline/dams.py) pins the source, an archive of 70 MB, by digest: keep it in the archive. It corrects a few rows by their number in the database, so check each of those again in a new version. Publish with the [Earth publisher](https://github.com/serroba/histeclipse-earth#dams).
2. Compare the published manifest and file with the reviewed ones, with the viewer Origin and CORS response. Then update the `dams` pin, `e2e/fixtures/dams/` and `dams-world.json` together: a test adds the dams up and compares.
3. Run `pnpm exec vitest run src/data/dams.test.ts src/features/dams src/features/years` and the dams case in `e2e/air.spec.ts`. Roll back by restoring the previous pin, fixtures and world file. Without Earth's file, the layer offers a retry and its strip still works.

### Updating night lights

[Li et al.'s harmonised night lights](https://doi.org/10.6084/m9.figshare.9828827.v10) are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The list of years carries the credit, the licence and what was changed. The 33 pictures, 1992 to 2024, are 6,947,288 bytes, 168,186 to 290,496 each, at 0.1° (about 11 km). The Night lights layer reads them only when a reader turns it on: the manifest, the list, the year shown and the next three. That is about 1 MB at 2020 and 0.3 GB for 1,000 openings on the last year; 1,000 plays through every year are about 7 GB. The world's brightly lit land for each year stays in the viewer, in `public/data/night-lights-world.json`.

1. Run `uv run histeclipse-pipeline night-lights --out "$stage"` in `data-pipeline/` with a fresh staging directory outside `public/`. The [pipeline](../data-pipeline/src/histeclipse_pipeline/night_lights.py) pins each of the 33 source files, 1.05 GB in all, by digest: keep them in the archive. A new year is a new row in `PINS`. Check that it joins the years before it: the makers' faint light changes with the satellite, so the maps add up only light above 10 of 63, and the total only land above 30. Publish with the [Earth publisher](https://github.com/serroba/histeclipse-earth#night-lights).
2. Compare the published manifest, list and pictures with the reviewed ones, with the viewer Origin and CORS response. Then update the `nightLights` pin, `e2e/fixtures/night-lights/` (the list and the last year's picture) and `night-lights-world.json` together: a test compares their years.
3. Run `pnpm exec vitest run src/data/nightLights.test.ts src/features/nightLights` and the night lights case in `e2e/air.spec.ts`. Roll back by restoring the previous pin, fixtures and world file. Without Earth's files, the layer offers a retry.

### Updating fertiliser

[Lu & Tian's fertiliser maps](https://doi.org/10.1594/PANGAEA.863323) are [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The list of years carries the credit, the licence and what was changed. The 106 pictures, nitrogen and phosphorus for each year from 1961 to 2013, are 1,605,442 bytes in all, about 15 KB each, at half a degree. The Fertiliser layer reads them only when a reader turns it on: the manifest, the list, and the year shown and the next three of the nutrient picked. That is under 0.1 GB for 1,000 openings; 1,000 plays through every year of one nutrient are about 0.8 GB. The world's totals, FAO's own, stay in the viewer in `public/data/fertiliser-world.json`, so what is said of a year and the strip under the years never wait for Earth.

1. Run `uv run histeclipse-pipeline fertiliser --out "$stage"` in `data-pipeline/` with a fresh staging directory outside `public/`. The [pipeline](../data-pipeline/src/histeclipse_pipeline/fertiliser.py) pins the maps' archive, 8.7 MB, and FAO's totals by digest: keep both in the archive. The source's files for 1900 to 1960 repeat the 1961 map made fainter, and ten squares of 2013 are broken: both are left out. Publish with the [Earth publisher](https://github.com/serroba/histeclipse-earth#fertiliser).
2. Compare the published manifest, list and pictures with the reviewed ones, with the viewer Origin and CORS response. Then update the `fertiliser` pin, `e2e/fixtures/fertiliser/` (the list and each nutrient's last picture) and `fertiliser-world.json` together.
3. Run `pnpm exec vitest run src/data/fertiliser.test.ts src/features/fertiliser src/features/years` and the fertiliser case in `e2e/air.spec.ts`. Roll back by restoring the previous pin, fixtures and world file. Without Earth's files, the layer offers a retry and its strip still works.

### Updating built-up land

[GISD30](https://doi.org/10.5281/zenodo.5220816), by Liu and colleagues, is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The list of years carries the credit, the licence and what was changed. The 8 pictures, for 1985 and every fifth year to 2020, are 2,684,666 bytes, 293,176 to 384,298 each, at 0.1° (about 11 km). The Built-up land layer reads them only when a reader turns it on: the manifest, the list, the year shown and the next one when it is near. That is about 0.39 GB for 1,000 openings, and 2.69 GB for 1,000 plays through every year. The world's total for each of the years stays in the viewer, in `public/data/built-up-world.json`, so what is said of a year and the strip under the years never wait for Earth.

1. Run `uv run histeclipse-pipeline built-up --out "$stage"` in `data-pipeline/` with a fresh staging directory outside `public/`, on a Mac or another system with `bsdtar`: the archives are RARs. The [pipeline](../data-pipeline/src/histeclipse_pipeline/built_up.py) pins the 12 source archives, 1.3 GB in all, by digest: keep them in the archive. Publish with the [Earth publisher](https://github.com/serroba/histeclipse-earth#built-up-land).
2. Compare the published manifest, list and pictures with the reviewed ones, with the viewer Origin and CORS response. Then update the `builtUp` pin, `e2e/fixtures/built-up/` (the list and the last year's picture) and `built-up-world.json` together: a test compares their years.
3. Run `pnpm exec vitest run src/data/builtUp.test.ts src/features/builtUp src/features/years` and the built-up land case in `e2e/air.spec.ts`. Roll back by restoring the previous pin, fixtures and world file. Without Earth's files, the layer offers a retry and its strip still works.

### Updating groundwater

[Jasechko and colleagues' groundwater levels](https://doi.org/10.5281/zenodo.10003697) are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The file carries the credit, the licence and what was changed. It holds the outlines of 1,693 aquifers with the middle trend of each one's wells from 2000 to 2022, and 618 squares of one degree with the change in their shared wells each year since 1950, against 2000. It is 422,240 bytes, sent as 133,789. The Groundwater layer reads it, and its 224-byte manifest, only when a reader turns it on: about 0.13 GB for 1,000 openings.

1. Run `uv run histeclipse-pipeline groundwater --out "$stage"` in `data-pipeline/` with a fresh staging directory outside `public/`. The [pipeline](../data-pipeline/src/histeclipse_pipeline/groundwater.py) pins the three archives it reads by digest: keep them in the archive. Publish with the [Earth publisher](https://github.com/serroba/histeclipse-earth#groundwater).
2. Compare the published manifest and file with the reviewed ones, with the viewer Origin and CORS response. Then update the `groundwater` pin and `e2e/fixtures/groundwater/` together.
3. Run `pnpm exec vitest run src/data/groundwater.test.ts src/features/groundwater` and the groundwater case in `e2e/air.spec.ts`. Roll back by restoring the previous pin and fixtures. Without Earth's file, the layer offers a retry.

### Updating farmland

[HYDE 3.3](https://doi.org/10.24416/UU01-94FNH0), Utrecht University, is [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), as its files state. Its own site refuses scripts, so the pipeline reads [the unmodified copy](https://doi.org/10.5281/zenodo.23208896) of its baseline on Zenodo, whose record says CC BY 4.0: keep to the makers' own statement. They ask for [Klein Goldewijk et al. (2017)](https://doi.org/10.5194/essd-9-927-2017): the list of years carries all three DOIs, and the Earth publisher refuses it without them. The 60 pictures to 2020 go to Earth: 8,206,300 bytes in all, 9 to 216 KB each, at a quarter degree. The Farmland layer asks Earth for nothing from 2023 on: that map is the viewer's own, and stands in when Earth is out of reach. Earlier than that, it reads the manifest, the list, and the map shown and the next three. That is about 0.5 GB for 1,000 openings in the past; 1,000 plays through all of it are about 8.2 GB. The world's totals and the map of 2023 stay in the viewer in `public/data/farmland/`, 219 KB.

1. Run `uv run histeclipse-pipeline farmland --out "$stage"` in `data-pipeline/` with a fresh staging directory outside `public/`. The [pipeline](../data-pipeline/src/histeclipse_pipeline/farmland.py) reads two files, 974 MB, pinned by their SHA-256. Keep them in the archive.
2. Compare the published manifest, list and pictures with the reviewed ones, with the viewer Origin and CORS response. Then update the `farmland` pin, `e2e/fixtures/farmland/` (the list and the picture of 1700) and `public/data/farmland/` together. The contract, the texts and the layer's reach name the last year.
3. Run `pnpm exec vitest run src/data/farmland.test.ts src/features/farmland src/features/years` and `e2e/farmland.spec.ts`. Roll back by restoring the previous pin, fixtures and the viewer's two files.

HYDE 3.5, which the viewer's Great Acceleration curves use, has newer totals: do not expect the two to agree to the last decimal.

### Updating forest loss

[Global Forest Change 2000–2025, v1.13](https://glad.earthengine.app/view/global-forest-change) is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Its makers ask for the credit "Hansen/UMD/Google/USGS/NASA" and for [Hansen et al. (2013)](https://doi.org/10.1126/science.1244693): the list of years carries both, and the Earth publisher refuses it without them. [The forest of 2000](https://doi.org/10.5281/zenodo.21921989) and [the causes](https://doi.org/10.5281/zenodo.19485190) are CC BY 4.0 too. The 25 yearly pictures go to Earth: 1,485,998 bytes in all, about 60 KB each, at a quarter degree. The layer asks Earth for nothing until a reader picks "Year by year": then it reads the manifest, the list, and the year shown and the next three. That is about 0.25 GB for 1,000 openings; 1,000 plays through every year are about 1.5 GB. The map of all the years and that of the causes stay with the viewer in `public/data/forest-loss/`, 159 KB: the first is what the layer opens on, and it stands in for a year's when Earth is out of reach.

1. Run `uv run histeclipse-pipeline forest-loss --out "$stage"` in `data-pipeline/` with a fresh staging directory outside `public/`. The [pipeline](../data-pipeline/src/histeclipse_pipeline/forest_loss.py) reads 280 tiles, 9.2 GB in all, one at a time, and keeps only each tile's counts in `.cache/forest/`. The tiles have no published SHA-256, so the counts are pinned by a digest. Keep the tiles in the archive.
2. Compare the published manifest, list and pictures with the reviewed ones, with the viewer Origin and CORS response. Then update the `forestLoss` pin, `e2e/fixtures/forest-loss/` (the list and the last picture) and `public/data/forest-loss/` together. The contract, the texts and the layer's reach name the last year.
3. Run `pnpm exec vitest run src/data/forestLoss.test.ts src/features/forestLoss` and `e2e/forestLoss.spec.ts`. Roll back by restoring the previous pin, fixtures and the viewer's three files.

Give no areas: the makers ask that none be worked out by counting the map's points.

### Updating ozone

The daily shape of the ozone layer comes from the [CAMS global reanalysis, EAC4](https://doi.org/10.24381/d58bbf47), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Its list on Earth carries the credit, both Copernicus notices and how to read a picture, and the Earth publisher refuses it without them. The 46 pictures are 33,728,308 bytes, some 730 KB each: July to September and October to December of each year from 2003 to 2025. The layer asks Earth for nothing on a day outside those seasons. On a day in one it reads the manifest, the list and that day's picture, then the one before and the one after when idle: at most 2.3 MB an opening, 2.3 GB for 1,000. A play through every season reads all 46. The October maps, the record and each day's area stay in `public/data/ozone/`: the October map stands in when Earth cannot be reached, and the chip offers to try again.

1. Run `uv run histeclipse-pipeline ozone-shell --out "$stage"` in `data-pipeline/` with a fresh staging directory outside `public/`. It needs an account of the Atmosphere Data Store, its key in `~/.cdsapirc`. The [pipeline](../data-pipeline/src/histeclipse_pipeline/ozone_shell.py) asks for each season and pins it by a digest of its numbers, as the store makes each file afresh. Archive what it brings in: the files first used were not kept. Version 1.0.0 was repacked from the PNGs the viewer had, every point compared. Publish with the [Earth publisher](https://github.com/serroba/histeclipse-earth#ozone).
2. Compare the published manifest, list and pictures with the reviewed ones, with the viewer Origin and CORS response. Then update the `ozone` pin, `e2e/fixtures/ozone/` (the list and the pictures from July 2003 and July 2006) and `public/data/ozone/shell.json` together.
3. Run `pnpm exec vitest run src/data/ozoneShell.test.ts src/features/ozone` and `e2e/ozone.spec.ts`. Roll back by restoring the previous pin, fixtures and index. To undo the move itself, revert the viewer's pull request, PNGs included, and recheck the size before deployment.

### Updating haze

The [CAMS global reanalysis, EAC4](https://doi.org/10.24381/fd75fff2), monthly averaged fields, is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), stated on its page in the Atmosphere Data Store. Copernicus also asks for two notices, that the data was modified and that it is not responsible for its use: the list of years carries both with the credit, and the Earth publisher refuses it without them. The 23 pictures, one for each year from 2003 to 2025, are 239,690 bytes in all, about 10 KB each, at one degree. The Haze and dust layer asks Earth for nothing until a reader picks "Year by year": then it reads the manifest, the list, and the year shown and the next three. That is about 0.05 GB for 1,000 openings; 1,000 plays through every year are about 0.25 GB. The two curves, the average and the change stay in the viewer in `public/data/haze/`, 24 KB: the average is what the layer opens on, and it stands in when Earth cannot be reached.

1. Run `uv run histeclipse-pipeline haze --out "$stage"` in `data-pipeline/` with a fresh staging directory outside `public/`. It needs an account of the Atmosphere Data Store, its key in `~/.cdsapirc`. The [pipeline](../data-pipeline/src/histeclipse_pipeline/haze.py) asks for the months, 85 MB, and keeps them in `.cache/aerosols/`. The store makes each file afresh, so they are pinned by a digest of their numbers, not of the file. To add a year, change `LAST`, ask again, compare the years already published, then change the digest and archive the file. Publish with the [Earth publisher](https://github.com/serroba/histeclipse-earth#haze).
2. Compare the published manifest, list and pictures with the reviewed ones, with the viewer Origin and CORS response. Then update the `haze` pin, `e2e/fixtures/haze/` (the list and the last picture) and `public/data/haze/` together. The contract, the texts and the key name the last year.
3. Run `pnpm exec vitest run src/data/haze.test.ts src/features/haze src/features/years` and `e2e/haze.spec.ts`. Roll back by restoring the previous pin, fixtures and the viewer's three files.

### Updating land water

[COST-G GravIS RL02](https://doi.org/10.5880/COST-G.GRAVIS_02_L3_TWS) is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), stated in the file itself. The list of years carries the credit, the licence and what was changed. The 21 pictures, one for each year from 2003 to 2025 but 2017 and 2018, are 115,342 bytes in all, about 5 KB each, at one degree. The Land water layer asks Earth for nothing until a reader picks "Year by year": then it reads the manifest, the list, and the year shown and the next three. That is about 0.03 GB for 1,000 openings; 1,000 plays through every year are about 0.12 GB. The land's total and the map of the change since 2003 stay in the viewer in `public/data/land-water/`, 9 KB: the change is what the layer opens on, and it stands in when Earth cannot be reached.

1. Run `uv run histeclipse-pipeline land-water --out "$stage"` in `data-pipeline/` with a fresh staging directory outside `public/`. The [pipeline](../data-pipeline/src/histeclipse_pipeline/land_water.py) pins the source, 541 MB, by digest. GFZ writes each new month into the same file, so its address soon gives other bytes: build from the archived copy, in `.cache/land-water/`. To add a year, archive the new file, then change the digest and `LAST`. Publish with the [Earth publisher](https://github.com/serroba/histeclipse-earth#land-water).
2. Compare the published manifest, list and pictures with the reviewed ones, with the viewer Origin and CORS response. Then update the `landWater` pin, `e2e/fixtures/land-water/` (the list and the last picture) and `public/data/land-water/` together. The contract, the texts and the key name the last year.
3. Run `pnpm exec vitest run src/data/landWater.test.ts src/features/landWater src/features/years` and `e2e/landWater.spec.ts`. Roll back by restoring the previous pin, fixtures and the viewer's two files.

### Updating heat and work

[Parsons and colleagues' hours of work lost to heat](https://doi.org/10.5281/zenodo.5594470) are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The list carries the credit, the licence, what was changed and the world's totals. The four pictures, for 2001–2020 and for 1, 2 and 3°C more, are 224,052 bytes in all, at half a degree. Climate futures reads the 214-byte manifest, the 1,753-byte list and all four pictures when a reader opens its **Heat and work** row, as a place is compared across them: about 0.23 GB for 1,000 openings.

1. Run `uv run histeclipse-pipeline heat-work --out "$stage"` in `data-pipeline/` with a fresh staging directory outside `public/`. The [pipeline](../data-pipeline/src/histeclipse_pipeline/heat_work.py) pins the six files it reads, 3.4 GB, by digest: they are in the archive, under `heat-work/`. It keeps each level's mean beside its file, so a file can go before the next one comes. Publish with the [Earth publisher](https://github.com/serroba/histeclipse-earth#heat-and-work).
2. Compare the published manifest, list and pictures with the reviewed ones, with the viewer Origin and CORS response. Then update the `heatWork` pin and `e2e/fixtures/heat-work/` together.
3. Run `pnpm exec vitest run src/data/heatWork.test.ts src/features/climateFutures` and the heat and work case in `e2e/climateFutures.spec.ts`. Roll back by restoring the previous pin and fixtures. Without Earth's files, the row says so, offers a retry, and the climate's own map stays.

### Updating ocean acidity

[OceanSODA-ETHZ](https://doi.org/10.25921/m5wx-ja34) is CC0 in [data.gov's record of it](https://catalog.data.gov/dataset/oceansoda-ethz-a-global-gridded-dataset-of-the-surface-ocean-carbonate-system-for-seasonal). NOAA's own page states no licence and asks for it to be cited. The list of years carries the credit, the licence and what was changed. The 42 pictures, one for each year from 1983 to 2024, are 1,123,438 bytes in all, about 27 KB each, at one degree. Red is the aragonite saturation, green the pH and blue the change since 1983 to 1987, so another map of the same year asks for nothing. The Ocean acidity layer reads them only when a reader turns it on: the manifest, the list, and the year shown and the next three. That is about 0.11 GB for 1,000 openings; 1,000 plays through every year are about 1.1 GB. The world's curve and the map of 2024 stay in the viewer in `public/data/ocean-acidity/`, 34 KB: the curve never waits for Earth, and the map stands in when Earth cannot be reached.

1. Run `uv run histeclipse-pipeline ocean-acidity --out "$stage"` in `data-pipeline/` with a fresh staging directory outside `public/`. The [pipeline](../data-pipeline/src/histeclipse_pipeline/ocean_acidity.py) pins the source, 1.2 GB, by digest: keep it in the archive. Its first January is missing, so 1983 is its first whole year. Publish with the [Earth publisher](https://github.com/serroba/histeclipse-earth#ocean-acidity).
2. Compare the published manifest, list and pictures with the reviewed ones, with the viewer Origin and CORS response. Then update the `oceanAcidity` pin, `e2e/fixtures/ocean-acidity/` (the list and the last picture) and `public/data/ocean-acidity/` together. The contract, the texts and the key name the last year.
3. Run `pnpm exec vitest run src/data/oceanAcidity.test.ts src/features/oceanAcidity src/features/years` and `e2e/oceanAcidity.spec.ts`. Roll back by restoring the previous pin, fixtures and the viewer's two files.

### Updating close-ups

Universe serves the layers a close-up's 3D model is built from. [Andromeda](andromeda.md) is three files of 69,230 bytes, read when a reader chooses **Zoom to galaxy**. Its colours come from the Digitized Sky Survey, for non-profit use only. [Stephan’s Quintet](stephans-quintet.md) is three files of 96,525 bytes, read in three requests when a reader chooses **Zoom to it**, and never at startup. NGC 7320’s own close-up reads the same three. The picture it is made from is NASA, ESA, CSA, and STScI's, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): the file carries the credit, the licence and what was changed.

1. Run `uv run scripts/stephans_quintet.py "$stage"`, then `uv run scripts/andromeda.py <inputs> "$stage"`, with a fresh staging directory outside `public/`. One pin serves every close-up, so a new release carries the earlier ones. Give a changed file a new `closeup-<version>`. Look at the model before publishing: a published release is never changed.
2. Publish it in [Universe](https://github.com/serroba/histeclipse-universe#close-ups), and compare the published files with the reviewed ones, with the viewer Origin and CORS response. Then update the `closeUps` pin and `e2e/fixtures/closeup/` together.
3. Run `pnpm exec vitest run src/data/closeUpSheets.test.ts src/features/milkyWay e2e/csp.unit.ts` and the Quintet and Andromeda cases in `e2e/cosmicWeb.spec.ts`. Roll back by restoring the previous pin and fixtures. Without the files, the flat picture stays.

### Updating Gaia's stars

Universe serves a sample of the bright stars [Gaia](gaia.md#the-stars-seen-from-outside) measured within 10,000 light-years: 249,775 stars in six files of 2,005,006 bytes, about 2 GB for 1,000 readers who go out to the Galaxy. The viewer asks for them once the camera has stayed a second between 3,000 and 404,000 light-years from Earth, never at startup. The constellation viewer requests the same sample on **Gaia** or **Both**. Both views share the download and the decoded stars for the session. The data are ESA's, [CC BY-NC 3.0 IGO](https://creativecommons.org/licenses/by-nc/3.0/igo/): non-commercial use, credit ESA/Gaia/DPAC.

1. Follow the [Universe publisher](https://github.com/serroba/histeclipse-universe#the-milky-ways-bright-stars), `scripts/gaia.py`. The raw tables and their checksums are in the archive, under `gaia-dr4/bright-stars`. Give a changed file a new `milkyway-<version>`.
2. Compare the published files with the reviewed ones, with the viewer Origin and CORS response. Then update the `milkyWay` pin.
3. Run `pnpm exec vitest run src/data/gaiaStars.test.ts src/features/milkyWay e2e/csp.unit.ts`. Local browser tests are answered with nothing for these files (`e2e/support.ts`), so look at the Galaxy once with the real ones. Roll back by restoring the previous pin. Without the files, the Hipparcos stars and their smaller outline stay.

### Updating Omega Centauri's stars

Universe serves the stars of [Omega Centauri](omega-centauri.md) that Hubble measured: 54,951 stars in three files of 551,207 bytes, about 0.6 GB for 1,000 visits. The viewer asks for them only when a reader goes to the cluster, never at startup. The catalogue is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). 760 of the motions are Gaia's, [CC BY-NC 3.0 IGO](https://creativecommons.org/licenses/by-nc/3.0/igo/): non-commercial use, credit ESA/Gaia/DPAC.

1. Follow the [Universe publisher](https://github.com/serroba/histeclipse-universe#the-stars-of-omega-centauri), `scripts/omega_centauri.py`. Give a changed file a new `clusters-<version>`.
2. Compare the published files with the reviewed ones, with the viewer Origin and CORS response. Then update the `clusters` pin.
3. Run `pnpm exec vitest run src/data/clusterStars.test.ts src/features/milkyWay/cluster e2e/csp.unit.ts` and `e2e/omegaCentauri.spec.ts`. Local browser tests are answered with nothing for these files (`e2e/support.ts`), so look at the cluster once with the real ones. Roll back by restoring the previous pin. Without the files, the seven fast stars and the story stay.

### Updating the Moon-forming impact

The run is our own, so there is nothing to download. Its setup follows [Kegerreis et al. (2022)](https://doi.org/10.3847/2041-8213/ac8d96) and its materials [Reinhardt & Stadel (2017)](https://doi.org/10.1093/mnras/stx322). `moon-impact.json` carries the credit, the limits and the digest of `canonical.bin`. The Moon's formation clock reads both as it opens for the canonical case: 4,789,853 bytes as Pages sent the run on 26 December 2026, about 4.8 GB for 1,000 openings. Ordinary startup asks for neither.

1. Run and export the simulation as [its guide](../research/moon-impact/README.md) says, in a fresh staging directory. Read the disc, its iron and Earth's spin from `look.py` before going on, and update the numbers in the guide and in `src/sources/whys/formation.json`. Publish with the [Earth publisher](https://github.com/serroba/histeclipse-earth#the-moon-forming-impact).
2. Compare the published files with the reviewed ones, with the viewer Origin and CORS response. Then update the `moonImpact` pin and `e2e/fixtures/moon-impact/` together.
3. Run `pnpm exec vitest run src/data/moonImpact.test.ts src/features/formation`, the impact scene in [e2e/gpu](../e2e/gpu/README.md), and `e2e/formation.spec.ts`, which asks Earth for nothing. Watch the clock itself once, with the real file. Roll back by restoring the previous pin and fixtures. Without the file, the clock plays a simpler drawing.

## Earth and ENSO

[Histeclipse Earth](https://github.com/serroba/histeclipse-earth) publishes two NOAA sea surface temperature series. ERSST v6 runs from January 1854 to August 1981. OISST v2.1 takes over in September 1981. The ENSO layer requests a pinned manifest, a verified decade index and only the selected and prefetched months. It verifies the image bytes and checks the grid before painting. The layer offers a retry if a map fails. The ENSO indices, small grid headers, composites and equatorial section remain local.

- Build monthly images in a staging directory outside `public/` using the [pipeline commands](rebuild.md). Preserve the source headers, grid, credit and units. For `enso-early` keep the reconstructed index in the frontend. Send the two monthly folders to the [Earth publisher](https://github.com/serroba/histeclipse-earth#format-and-updates).
- After Earth CI and Pages pass, verify the HTTPS manifest, indexes and a sample of images against the reviewed commit from the viewer origin. Keep both grid headers identical to the pinned copies. Update the Earth pin and the small test samples in `e2e/fixtures/earth/` together. Never copy the full series into the viewer.
- Run `pnpm exec vitest run src/data/earthMaps.test.ts src/features/enso` and `pnpm exec playwright test e2e/enso.spec.ts`. Set `ENSO_LIVE=1` to use the published data for all cases. Verify both sides of September 1981, pixel readback, mobile, a failed provider and retry. Check the live security policy permits only the Earth release path in `connect-src`.
- Roll back a correction by restoring the previous pin, headers and fixtures. For the first cutover, revert the frontend migration to restore the local images and restore the previous Cloudflare policy after the viewer rolls back. Keep the Earth release available for cached tabs.

## Planned migrations

[#1996](https://github.com/serroba/histeclipse/issues/1996) tracks the following proposals. The current reader and rules are described below.

1. For new releases, let independently versioned indexes refer to shared immutable files by digest. Keep old manifests and URLs valid. Test that a correction stores only changed files. Never copy a whole tile pyramid just to update one record.
2. Under [#1900](https://github.com/serroba/histeclipse/issues/1900), keep temperature on hold and measure Earth detail traffic. Keep both coarse relief levels and frequently used ancient Earth maps local.
3. Before moving a layer, publish and verify the remote files, test a pinned preview and rehearse rollback. Compare dates, pixel values, seams, rendering and mobile load cost. Test CORS, the production content policy, outage, retry and corrupt files. Check every consumer, including readers that sample a canvas. Keep the previous build available for a first migration. Remove local copies only after verification.
4. Revisit museum collections under [#1901](https://github.com/serroba/histeclipse/issues/1901) before the next large import. The frontend warning and limit are now 700 MB and 800 MB. Earth enforces a warning and a limit of 550 MB and 750 MB.

## What a release contains

Each entry in [the registry](../src/data/scientificProviders.json) names a reviewed HTTPS root ending in a slash, a fixed release, a SHA-256 digest of its manifest and the source IDs credited by that release. Only reviewed roots belong in this file. The browser never accepts a data host from a shared link.

The [manifest](https://serroba.github.io/histeclipse-universe/releases/1.2.0/manifest.json) at `releases/<version>/manifest.json` names the source and release. Each dataset has a distinct ID, one relative JSON filename, decoded byte count and SHA-256 digest. Version 1 limits the manifest to 64 KiB and each file to 1 MiB. Use small indexed files for larger datasets. The digest covers UTF-8 bytes including the final newline, before HTTP compression.

[The reader](../src/data/releaseFile.ts) checks the pinned manifest, release identity, safe filenames, size, checksum, schema and registered credit IDs. [The landmark contract](../src/data/scientificSources.ts) separates measured redshift from model-derived distances and ages. The underlying papers, calculation method and limits are on the [provider page](https://serroba.github.io/histeclipse-universe/).

## Beyond the Milky Way

Zoom out in the globe’s years view through **Milky Way → Local Group → Virgo → Cosmic web → Observable universe**. The same camera turns the whole field. Select a name or pick from **Nearby galaxies** to see the measurements, uncertainties, papers and any available photographs. **Zoom to galaxy** turns the camera round it, seen as the telescope saw it. Zooming in with a galaxy or a famous object picked does the same ([rules](navigation.md#exploring-beyond-the-milky-way)). The gold Milky Way label takes you back in.

The [nearby landmarks](../src/features/milkyWay/neighbours.ts) are a selection of nearby galaxies, including the Magellanic Clouds, Andromeda and Triangulum. We place them in J2000 directions at independently estimated distances. At close range the ovals use approximate projected diameters, axis ratios and position angles from [RC3](https://heasarc.gsfc.nasa.gov/w3browse/all/rc3.html). Unresolved markers have a minimum screen size. The shapes are guides. The photographs show the actual observations from our own vantage point. Individual positions are suppressed in geological time.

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

The 16 distant objects are the catalogue's, paired with [published sky positions](../src/features/milkyWay/distantPositions.ts). Select a diamond or use **Partial sky coverage → Distant objects** for the light travel time, distance estimates and references. The main DESI samples reach about 22.7 billion light-years. Only individual named objects extend farther. The horizon remains available offline.

The constellation route also uses the existing Universe overviews. Beyond a camera distance of 1.6 million light-years it requests the nearby HECATE sample. At 70 million light-years it adds the DESI and 6dF overview tiles. A cold journey through all three uses six files including the shared manifest, 677,785 bytes before compression. No finer tiles are requested. When the provider is unavailable, local landmarks and the observable horizon still work.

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

## Updating energy balances

Keep [world energy](energy-history.md) and matched population in the viewer. A world
link reads the supply file and requests population only for years with annual supply.
The [US history](https://github.com/serroba/histeclipse-earth#us-energy-history)
uses separate download links. Preserve source notes, credits and missing-value codes.
Publish Earth first, check both files and the manifest against the deployed commit,
then update the usHistory pin. [Release 1.0.0](https://github.com/serroba/histeclipse-earth/actions/runs/52669326584)
brought the Earth upload to 367,569,088 bytes. A failed download leaves both views usable.

Keep the generation chart and separate production download in the viewer.
Preserve CC BY-SA 3.0 on the production extract. The [Sweden release](https://github.com/serroba/histeclipse-earth/actions/runs/52671992710)
brought Earth to 367,583,384 bytes. The [rates release](https://github.com/serroba/histeclipse-earth/actions/runs/52678159487)
brought it to 367,598,228 bytes across 7,791 files, leaving 382,401,772 bytes.
Verify the CSV, notes and manifest before updating `seBalances` or `energyRates`.
Keep the Swedish credit with adapted statistics. See the [rates rebuild](https://github.com/serroba/histeclipse-earth#annual-energy-per-person).

Keep both [world wood fuel series](energy-history.md#wood-fuels) and FAO credit in the viewer.
The [national biomass release](https://github.com/serroba/histeclipse-earth/actions/runs/52688160204)
brought Earth to 368,640,070 bytes across 7,794 files with 381,359,930 bytes free.
Compare the live manifest, `biomass.csv` and `sources.json` with the deployed commit
from the viewer origin before updating `nationalBiomass`. Preserve provisional status,
flags, UNdata and UNSD attribution. Link to the files without preloading them.

1. Follow the [energy archive checks](energy-metabolism.md#rebuild-from-the-private-archive).
   Keep UNdata and United Nations Statistics Division attribution. The World Bank
   population series belongs with the overview in the viewer. Never publish raw exports.
2. Follow the [Earth release instructions](https://github.com/serroba/histeclipse-earth#energy-balances).
   Use a new version for a correction. Keep old releases. Compare the deployed manifest,
   `energy.json` audit and country files with the deployed commit from the viewer origin,
   including CORS, byte counts and hashes. [Release 1.0.0](https://github.com/serroba/histeclipse-earth/actions/runs/52642769465)
   added 1,886,320 bytes of release data. Earth reached 362,218,551 bytes in total.
   [Release 1.1.0](https://github.com/serroba/histeclipse-earth/actions/runs/52651608137)
   added the Danish accounts. Earth reached 364,118,335 bytes across 7,562 files,
   leaving 385,881,665 bytes. The new release uses 1,899,528 bytes including its audit.
   [Release 1.2.0](https://github.com/serroba/histeclipse-earth/actions/runs/52659264179)
   extends supply and conversion to 218 areas. Its 3,426,742 bytes bring Earth to
   367,545,186 bytes across 7,782 files, leaving 382,454,814 bytes. A cold request
   takes up to 52,931 bytes before compression.
3. Update `energy` in `src/data/scientificProviders.json`, the matching overview, the catalogue
   and the manifest and example country files in `e2e/fixtures/energy/`. Opening a country
   history uses the overview. Asking for detail fetches the manifest once and one country
   by three-digit UN code. Keep failures and retries independent of the clock and chart.
4. Run the [local checks](../e2e/energy.spec.ts) with `BASE_URL` unset. Verify Denmark,
   a country with no heat series, a gap and retry. For a rollback restore the previous
   overview, pin and fixtures together. Rolling back to 1.1.0 restores the Danish subset
   of supply and conversion. Restore the matching viewer code with the pin.

## Apollo landing sites

Keep the records, experiments and source links in the viewer. The optional photographs and hardware or walking route annotations come from [Universe](https://github.com/serroba/histeclipse-universe#apollo-landing-sites). Only the photograph button requests the manifest, one record and one image. Each overlay loads separately on first use. A missing overlay leaves the photograph in place. Source links still work without the provider.

The six LROC photographs and registered overlays are for [credited educational use](https://lroc.im-ldi.com/about/terms), NASA/GSFC/Intuitive Machines. Credit AS12-48-7134 to NASA / Alan Bean. Keep the Jodrell Bank chart, JPL camera record and JAXA comparison linked at source. Keep raw images in the private archive. For each new release, follow Universe’s source ledger and build instructions, then verify the public manifest, files and CORS before updating the viewer pin and the eight JSON files in `e2e/fixtures/apollo/`. Keep old releases available. Recheck the transfer sample and the photo reader tests.
