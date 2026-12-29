# What happens to this coast as the sea rises?

At a pin on the Mekong delta, follow the sea to 2100. Pause, try a rise of 50 cm, then
2 m. Keep the reference shore in view. Return to the same year, path and place. At a
steeper coast like Sydney, explain why the map may barely move.

Build on [projected coasts #524](https://github.com/serroba/histeclipse/issues/524)
and the [Climate futures journey #2387](https://github.com/serroba/histeclipse/issues/2387).
Keep the [two-path comparison #2405](https://github.com/serroba/histeclipse/issues/2405)
independent. One reference and one changing shore on the same globe are enough here.

## What the map can show

In **Climate futures → Sea and ice → Coasts**, the [viewer](../src/features/climateFutures/coasts.ts)
keeps the reference shore in white and traces the changing shore in turquoise. Teal
marks new water and amber marks newly exposed ground. Use **Show reference coast instead**
to see the reference by itself. Gaps in regional coverage keep only the reference.

- **Projection** follows the time bar and one of five emissions paths through 2100.
  Three paths have regional maps for 2050 and 2100. The ice-loss stress test and
  the 2150 reading remain separate.
- **Try a rise** pauses playback. Pick a preset or drag between 0 and 500 cm.
  The number follows the drag. The globe updates on release or a keyboard step.
- **By warming** shows a global estimate for 2050 or 2100. Select the average
  warming at the end of the century. Each choice has its own likely range.

Both comparisons keep the path, year, pin and camera. Return with **Projection**,
move the year bar or press Play. A shared link keeps the choice. For example,
`climate=2:temperature:agreement:coasts:SSP2-4.5:::200cm` shows a uniform rise
of 2 m. Replace `200cm` with `3C-2050` to show the 2050 assessment for 3°C.
The regional, reference and stress checkboxes remain local to the open viewer.

The [world map](../data-pipeline/src/histeclipse_pipeline/shelf.py) samples ETOPO1 every
0.1° with whole-metre heights. The [tracer](../src/features/climateFutures/coastTrace.ts)
interpolates the shore between samples. Present terrain stands in for the 1995–2014
reference. Narrow channels and barriers can disappear, and the source grid masks inland
depressions below sea level. Tides, storms, erosion, engineering works and local ground
movement can all change what happens on a real coast. Avoid property, depth and area claims.

### Zoom in on a coast

At the Mekong delta, compare the river mouths at 0 and 200 cm without moving the pin.
The [close-up](../src/features/climateFutures/coastRelief.ts) redraws both shores on
the same [ETOPO 2022 terrain](scientific-providers.md#terrain) as the Ice Age globe.
At 4′, 2′ and 1′ the north–south spacing is about 7.4, 3.7 and 1.9 km respectively.
Both lines can move as the terrain changes. Heights still come in whole metres.

Only ocean cells seed the rise. The sea can reach low ground through neighbouring
cells sharing a side. Visible tiles at the same resolution exchange water connections
through their overlapping borders, including across the date line. A path outside the
loaded tiles can be missed. Gaps in regional projections still show only the reference.
When another map covers the coast or a curtain divides the view, keep the world map
so both layers retain their order.

**Local check at `ef4b67d04`.** Decode `public/data/shelf/today.webp` with the shipped
offset of −200 m. Compare the ocean-connected masks and ordered line segments for
uniform rises of 20 and 50 cm. Both masks were identical, with 86,030 segments each.
Across segment endpoints the median movement was 0.006 pixels on the 4,096-pixel-wide
texture, against a stroke about 1.8 pixels wide. The mask stays the same for every
positive rise through exactly 1 m because the test is strictly below water. A jump at
101 cm is a grid effect. Never widen a shaded strip to make this look more dramatic.

## Scope of the epic

1. **Show what changes at the selected year.** Keep the reference shore visible with
   a distinct line style. Shade only the difference between the interpolated,
   ocean-connected water surfaces. Distinguish retreat of the sea where regional
   relative levels fall. Leave missing regions blank. Keep the rise, likely range
   and key visible with the drawer closed. When the lines overlap, say that the map
   cannot resolve the difference here. Start with the existing data and time bar.
2. **Try a height at the same pin.** Offer a few heights first, including 0, 20, 50,
   100, 200 and 500 cm. Pause playback. Label the uniform rise as a hypothetical
   choice, with no implied date, path or probability. Restore the prior projection
   on exit. Make the selection shareable without breaking old links. Keep one control
   for time. Add continuous dragging only after checking responsiveness.
3. **Keep dragging responsive.** Cache the reference and the edges that the shore
   crosses within each metre interval. Rebuild at interval boundaries. Skip stale
   results when the reader reverses direction. Check geometry against a full trace
   at zero, either side of whole metres, saddles, basins and the date line. Keep the
   regional calculation separate. Check painting, texture upload and memory on a phone.
4. **Compare warming outcomes at fixed dates.** Offer 1.5, 2, 3 and 4°C by century's
   end. For each, show the assessed global median and likely range in 2050 and 2100.
   For example, the 2°C group gives 20 cm (17–26) and 51 cm (40–69), respectively.
   Warming compares 2081–2100 with 1850–1900. Sea level uses 1995–2014.
   Use [IPCC AR6 WGI Table 9.10 and §9.6.3.4](https://www.ipcc.ch/report/ar6/wg1/downloads/report/IPCC_AR6_WGI_Chapter09.pdf#page=95).
   The date a path first crosses 2°C cannot determine a coastline. Keep the existing
   millennial ranges separate.
5. **Decide whether a local close-up is justified.** If the first comparison cannot
   show a meaningful sub-metre change, test one low-lying coast with independently
   mapped extents. Check vertical accuracy, water reference, barriers, connectivity
   across tile edges, uncertainty and rights before selecting a dataset.

## Evidence for the warming comparison

The [warming estimates](../src/features/climateFutures/warmingSeaLevel.ts) summarise
eight global results in centimetres from Table 9.10 of
[Fox-Kemper et al. (2021)](https://doi.org/10.1017/9781009157896.011), using
only processes assessed with medium confidence. Cite the existing `foxKemper2021`
entry. Cambridge University Press lists the chapter under CC BY-NC-ND 4.0.
Keep the factual summaries and draw our own
coasts. Do not reproduce or alter the report's table, graphics or captions.

## Engineering check

The viewer caches the reference on the terrain and keeps one band of coastal cells.
On the real shelf, all segment coordinates matched the previous tracer at 0, 20, 50,
100, 101, 200 and 500 cm and on returning to 20 cm. A local Chromium probe took
roughly 70 ms for a warm redraw on a software canvas including readback. Entering
a new metre band added roughly 90 ms. This excludes GPU upload. Measure end-to-end
latency and memory on physical phones before considering continuous updates.

## Data decision

Issues 1–4 reuse the 477,264-byte shelf and existing projections, with the warming
summaries in the viewer. Zooming in requests the visible terrain tiles on demand.
Levels 2 and 3 are local. The finest level comes from the existing Earth release.
The example tile covering the Mekong delta is 250,700 bytes plus 34,938 bytes of
release metadata on a cold visit. The number of tiles depends on zoom and screen size.
Missing or invalid detail leaves the coarser map in place. These zoom levels reuse existing releases.

On 29 December 2026, the [successful viewer build](https://github.com/serroba/histeclipse/actions/runs/52456832137)
contained 673,893,941 bytes, leaving 126,106,059 bytes below the project cap.
The [mobile bandwidth sample](https://github.com/serroba/histeclipse/actions/runs/52459304779)
used 2,146,131 viewer bytes at startup with zero provider requests. A separate terrain
visit used 3,933,233 viewer bytes and 271,450 Earth bytes. Neither sample measures
Coasts or total monthly demand. Universe needs no changes.

### Mekong Delta pilot

Open **Mekong Delta · 30 m** from Coasts. This [local study](https://github.com/serroba/histeclipse/issues/2550) covers a 54.6 km square around 9.35° N, 106° E. A matching **Try a rise** preset carries over. Otherwise the study starts at +200 cm. Changing the height or zoom leaves the globe alone. **Back to Coasts** restores focus to the button.

[Seeger and Minderhoud](https://doi.org/10.5281/zenodo.18347786) referenced [DeltaDTM v1.1](https://doi.org/10.4121/21997565.V4) to local mean sea level over 1993 to July 2021. Use only 0, 20, 50, 100, 200 and 500 cm. The [regional assessment](https://doi.org/10.1038/s41598-026-38315-y) found a 55 cm root mean square difference after comparing at 500 m. That cannot establish accuracy at one 30 m cell or support a dated projection.

We sampled the Copernicus water mask at the centres of the native UTM 48N cells. From ocean cells we followed four neighbours through rivers and land strictly below each height. Lakes, missing data and conflicts between terrain and water classification block the connection. The calculation treats each height independently of the viewport. Two runs with 320 and 1,152 cells of surrounding terrain disagreed on the first connected level in 26,314 cells. We show those in grey with the 136,115 missing or conflicting cells. Orange distinguishes the 1,149 land cells already connected at zero. The result omits tides, drainage, defences, storms, erosion and future land motion. A connection is no guarantee of flooding.

The [publishing guide](scientific-providers.md#mekong-delta) covers the data and [local checks](../e2e/mekong.spec.ts). This pilot leaves the wider coastline and climate projections intact.

### Proposed pilot · Delaware Bay

Try a single stretch of the Delaware shore near Lewes. NOAA supplies
[ocean-connected extents](https://coast.noaa.gov/slrdata/Extent_Rasters/DE/index.html)
at half-foot intervals and [mapping confidence](https://coast.noaa.gov/slrdata/Mapping_Confidence/DE/index.html)
at whole feet. Start with 0, 1, 2 and 3 ft (about 0, 30, 61 and 91 cm) above **mean
higher high water** so each extent has its own confidence layer. Keep this tidal
reference separate from the global projection. Show uncertain areas, preserve gaps
and avoid interpolating between steps.

[NOAA's open data programme](https://www.noaa.gov/big-data-project-frequently-asked-questions)
offers free access. The [product record](https://www.fisheries.noaa.gov/inport/item/48241)
limits use to planning, excluding navigation, permits and legal decisions. Check each
file's revision, credits and redistribution terms before publication. Credit the
Office for Coastal Management and identify any resampling as ours.

Seek approval under the [storage guide](scientific-providers.md#choosing-where-data-lives)
before importing. Archive raw files. Keep the index, credits and coarse fallback in
`serroba/histeclipse`. Fetch derived tiles from `serroba/histeclipse-earth` only on
opening the pilot. Keep ordinary startup unchanged and preserve the coarse view on failure.
Assuming 40 tiles at 250 kB each across all steps, budget 10 MB per release.
Four uncached tiles per visit would add 1 GB per 1,000 monthly visits or 10 GB per
10,000. Verify real sizes, panning, repeat visits and retained releases before publishing.
Check [#1996](https://github.com/serroba/histeclipse/issues/1996) and
[#1900](https://github.com/serroba/histeclipse/issues/1900) again before expanding traffic.

## Done when

From **Climate futures → Sea and ice → Coasts**, follow a delta and a steep coast.
Play, pause, change height, return to the projection, share, reopen and go back.
Keep the pin, camera, year, paths and topic. Check that the evidence and the visible
key always describe the same layer. Preserve keyboard access, reduced motion and
a text reading for every map state. Extend the [geometry tests](../src/features/climateFutures/coastTrace.test.ts)
and [local browser journey](../e2e/climateFutures.spec.ts). Record visible globe space,
latency and memory on a phone using the [experience baseline](experience.md).
Ship the global comparison independently of local data availability.
