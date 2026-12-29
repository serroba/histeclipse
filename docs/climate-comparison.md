# Two futures on a phone

[Issue #2405](https://github.com/serroba/histeclipse/issues/2405) needs a physical phone
check for memory pressure and a pause when the map changes. Keep this check local. The
[rendering audit](../e2e/perf/README.md#profiles) slows the host CPU but still uses the
host graphics card.

Use a local production preview on the phone with telemetry blocked. Start with Sydney pinned
on the Low path. Append this query to the preview address.

`?layers=futures&cam=-33.87,151.21,4.5&loc=-33.87,151.21&t=2084-06-01T12:00Z&yw=1750,2100&climate=2:temperature:agreement:timeline:SSP1-2.6:`

1. In portrait, choose **Show map**. Step from 2084 to 2085 and back. Low stays at the
   1.5°C map. Record a baseline trace and memory reading after the map settles.
2. Reopen the panel, choose **Compare two paths** and compare with **Very high**. Show
   the map again. Repeat the same step. Only the right side changes, from the 3°C map to
   4°C and back. These are global warming levels. The pin gives the local change.
3. Drag the grip to each edge and back. Can you grab it again without turning the globe
   or leaving the page? Check both names at the centre, the level on each side and the pin.
   Try reduced motion and check that a screen reader announces each change in grip position.
4. Tap **Done** in the panel. Check the same pin, zoom, year and Low path. Repeat the
   comparison at least three times on the same tab, including one turn of the globe.
   Watch for increasing memory after **Done**, missing maps, a lost graphics context or
   a page reload.

Record the build, phone model, OS, browser, viewport and refresh rate. Keep the first
visit separate. For warm runs record the median and worst frame interval across the
2085 step, the memory before, during and after comparison, and the tool and memory
counter used. Mark missing counters unknown. JavaScript heap alone cannot establish
graphics memory use. Omit device identifiers.
