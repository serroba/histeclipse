# Experience baseline

A reader who has learned to follow a fossil should already know how to follow a coast or an
eclipse. Start with [the journey from Earth to a family tree](navigation.md#guiding-principle).
Check the transition into a view, what changes there and the way back. Opening a link straight
to the destination can miss a problem that depends on the previous view.

## What every experience should preserve

| Promise            | Check from the reader's point of view                                                                                                                                                                     |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Immersion          | In portrait **Map** view, leave at least half the height for the scene. Can I still see and touch the subject? In **Half view**, can I compare it with the evidence? **Expanded** gives reading priority. |
| Orientation        | Can I tell where and when I am? The header, slider, keyboard step, accessible value and map key must agree about the active time or explain the difference.                                               |
| Continuity         | When I zoom in time, keep my moment. When I toggle a layer, keep my place and date. If the scale cannot show them, explain why and offer a return.                                                        |
| Consistency        | Give each setting one visible control. One clock responds to Play and Pause. Name any jump or change of clock before it happens. I can step through the same changes with reduced motion.                 |
| Discovery          | Can I see a change unfold and follow a question about it? Keep one relevant action near the subject, such as **Family tree**. Let me open the evidence when I want it.                                    |
| Reversibility      | Back restores the previous subject, view, time and choices. A gap offers a named return. A shared link with no prior visit offers a useful starting point.                                                |
| Scientific honesty | Can I distinguish a measurement, reconstruction, calculation and scenario? Label the evidence with its own period and assumptions. Show a path only where it affects the result.                          |

These are design targets. The checks below cover parts of them. A geometry check can pass with
the pin behind a control. Watch the change on a phone, pause it, then follow the invitation back.
If a reader needs to know a layer name or remember a date, record where they got stuck.

On every map, follow one place through a change and back. Pause where the evidence changes
or ends. Can I see which part moved, what stayed fixed and why? Check the date of each visible
layer against the clock, including when two layers have different coverage. Keep the same
gestures for time, evidence and return. Give me a way back to the last observation at this
place if the map runs out.

For example, start over the North Sea at the last glacial maximum. As time advances, can
you watch the sea take over the land between Britain and the continent, pause to inspect a
coastline and rewind to recognise the same place? A date changing in the header is only
part of that experience.

## Compare a change locally

1. Pick the affected journey below. Start one action before the change. Use the same viewport,
   starting link, panel state and motion preference on the base and branch.
2. Try it on a phone and check desktop when the controls are shared. Move time, open evidence,
   put it away and return. Try the keyboard and reduced motion for playback changes. Check that
   the subject stays recognisable while the scene moves and Pause responds immediately.
   For a bottom sheet, swipe up and down from the visible handle and heading, including a
   button inside a draggable row. Check each stop, scroll the content independently, then tap
   a control after the swipe. Exercise touch input even when the buttons work.
3. Record the route and result under **How it was tested** in the PR. For a layout change give
   the height available before and after, including the worst intermediate state. Explain any
   regression. Keep known gaps visible until the same route demonstrates the improvement.
4. When a change closes a gap, record the new reading and revision alongside the original.
   Keep the design target independent of the readings. If a journey changes, update its
   instructions and test link in the same PR.

Use [existing local browser checks](../e2e/README.md#choosing-a-rerun) with `BASE_URL` unset.
For example, from the repository root, run the fossil return on the phone with

```sh
env -u BASE_URL pnpm exec playwright test e2e/unfold.spec.ts --project=mobile -g 'a selected fossil leads'
```

| Journey                               | Existing check                                                                                            | What to look for                                                                                                                                                            |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Date → Layers → map                   | [Full view](../e2e/fullview.spec.ts), [time area](../e2e/timeArea.spec.ts), [sheet](../e2e/sheet.spec.ts) | Clear space on short phones, time in reach, focus and panel position restored                                                                                               |
| Orbit → Sky → Orbit                   | [Sky](../e2e/sky.spec.ts)                                                                                 | Keep the horizon, time and direction visible. Open constellation settings with the date chevron, fold them away and return through the view picker                          |
| Sky → stars → horizon → sky           | [Sky](../e2e/sky.spec.ts)                                                                                 | Keep the selected star and rotation, find the Milky Way at the horizon and return to the original sky even when galaxy surveys are unavailable                              |
| Fossil → family tree → gap → fossil   | [Unfold](../e2e/unfold.spec.ts)                                                                           | The same find stays named and **Return to 122.5 Ma** works                                                                                                                  |
| Sawfly → pollen → shared evidence     | [Life](../e2e/life.spec.ts)                                                                               | Fossil collections → Sydney → AM F.145093. Switch from 4E to 5E–F and copy the link. Open it in a fresh session. Enlarge and close the image. 5E–F stays selected.          |
| T. rex → Chicxulub → fossil           | [Dinosaur journey](../e2e/dinosaurJourney.spec.ts)                                                        | Same globe, find, temperature choice and camera on return                                                                                                                   |
| Eclipse → ice ages → calendar         | [Journeys](../e2e/journeys.spec.ts), [years window](../e2e/yearsWindow.spec.ts)                           | The eclipse survives a preset change. Zooming across scales at the present keeps the date                                                                                   |
| Dinosaur map → Jerusalem → My journey | [Shared journey](../e2e/sharedJourney.spec.ts)                                                            | The chosen eclipse minute returns paused                                                                                                                                    |
| Temperature → warming level → Back    | [Climate futures](../e2e/climateFutures.spec.ts)                                                          | The measured map returns. Check the separate route through **Go to 2050** below                                                                                             |
| Earth → energy → country → year       | [Energy](../e2e/energy.spec.ts) (#2568, #2569)                                                            | Tap Brazil, pause and change the measure. Try Russia in 1990 and return to 1992. Check the chart with Earth detail offline, then fold the panel and read the selected year. |
| Extraction → 2050 → 2000              | [Time](../e2e/time.spec.ts) (#2189, #2184, #2077, #2186)                                                  | A scenario changes the global figure. Can I tell which year the lights show?                                                                                                |
| Metals → mined land → cube → globe    | [Time](../e2e/time.spec.ts) (#2075, #2078)                                                                | Keep the mine in sight, distinguish dates and return to the chosen metal and place                                                                                          |
| Nearby stars → system → back          | [Nearby stars](../e2e/nearbyStars.spec.ts), [planetary systems](../e2e/exoplanets.spec.ts)                | Read the key and disputed counts. Return at the same distance, swipe down and reopen                                                                                        |
| Milky Way → Pillars → Milky Way       | [Nebulae](../e2e/nebulae.spec.ts)                                                                         | Swipe down on the title or a button row. Tap the name or swipe up to reopen. Check the zoom and cutaway, then zoom out to the same spot in the Galaxy.                      |
| Sagittarius A* → Earth                | [Journeys](../e2e/journeys.spec.ts)                                                                       | The return control stays clear of the header and the distance matches the landing                                                                                           |
| A missing year or a change of pace    | [Coverage](../e2e/coverage.spec.ts), [playback](../e2e/playback.spec.ts)                                  | A gap leads to available data. Reduced motion turns off automatic slowing near milestones                                                                                   |

The review uses existing [acceptance and extended checks](../e2e/ACCEPTANCE.md). It adds no
jobs, test cases, tags or screenshot runs. For a regression, first use the narrowest existing
test that reaches the state. Keep the [CI budget](../e2e/CI-BUDGET.md) and all existing coverage.

## Portrait measurements

Measured on [7ce1642e6](https://github.com/serroba/histeclipse/commit/7ce1642e605616011dc27359f6a21bfc150a1a26)
on 28 December 2026. Local production build, Playwright Chromium, Pixel 7 touch profile at one
CSS pixel per device pixel, UTC. All 14 existing mobile checks selected for this review passed.
Each column starts in a fresh browser context. These readings describe the current layout in
CSS pixels. The half-height target applies to Map.

| Route and state                                             | 360 × 740 | 390 × 844 | 412 × 915 |
| ----------------------------------------------------------- | --------: | --------: | --------: |
| Ice ages, 21,000 years ago, Map                             |       538 |       619 |       690 |
| Vescornis selected, Map                                     |       440 |       521 |       592 |
| Sydney, Temperature in 2020, Half view                      |       182 |       297 |       383 |
| Open Climate futures in 2050, Half view, year controls open |        18 |        18 |        18 |
| Same view, year controls folded                             |        18 |        42 |        79 |
| Same view after **Show map**                                |       202 |       332 |       403 |

To repeat the measurements, append each query to the local preview address. Allow the map and
controls to settle. The sheet remembers its position, so start Sydney in a fresh context.

- Ice ages — `?ma=0.021&scale=ice&cam=54,3,1.72&layers=sealevel`
- Vescornis — `?ma=122.5&scale=all&layers=fossils,flowers&cam=43.8,117,4.6&finds=dinosaurs:119300`
- Sydney — `?t=2020-06-01T12:00Z&yw=1750,2100&layers=temperature&cam=-33.87,151.21,4.5&loc=-33.87,151.21`.
  Tap **Year and speed**, **Go to 2050**, then **What could 2050 bring here?** Measure again
  after **Hide year and speed** and after **Show map**.

Measure from the bottom of the header to the first visible sheet or bottom bar. This measures
vertical clearance, not how much of the planet is drawn. In the local browser console, run

```js
{
  const top = document.querySelector('.hud').getBoundingClientRect().bottom;
  const edges = [...document.querySelectorAll('.globe-panels, .bottom')]
    .filter((node) => node.checkVisibility())
    .map((node) => node.getBoundingClientRect().top);
  const gap = Math.min(innerHeight, ...edges) - top;
  console.log(Math.round(gap), 'CSS px', Math.round((100 * gap) / innerHeight), '%');
}
```

## Sky on a phone

Start at `?t=2026-12-30T20:24Z&cam=20,0,3` and choose **Sky** from **View**.
On a short phone open **More controls** first. Check that **Sun**, **Moon** and
**Stars** share a row with the way back to **Orbit**. Tap the date, choose
**Daylight**, then tap the date again and choose **Night sky**. Check that the stars
appear without typing and that the place, date and direction stay put. Go Back
twice to the original time. Turn on **Stars** and check the Planets key.
Turn it off, then open **Constellations and whose sky** under the
date chevron. Fold the header again and check the same direction, place and time.

In the [portrait setup](#portrait-measurements), the height between the panels
on `768059782` and with the compact header was 122 → 297 px at 320 × 568,
294 → 468 px at 360 × 740, 325 → 461 px at 390 × 844 and 396 → 532 px at
412 × 915. At 320 × 568 the open constellation settings leave 90 px.

## Flying to a black hole or the magnetar

Use the [Galaxy checks](../e2e/galaxy.spec.ts) and the [return to Earth](../e2e/journeys.spec.ts).
Start at `?t=2024-05-08T12:00&cam=45,143.5,100800000000000` and open **Black holes**.
Tap **Sagittarius A***, watch the distance fall as the stars draw apart and follow the
orbits into view. Its story stands beside the view, with nothing over the orbits. Tap **S2**, then
**Black hole**: the story changes as the view closes in. **Back** should restore the same angle,
distance and open list.

Choose **Gaia BH1**. That one tap should pass its ring, with no controls showing on the way, and
carry on until the orbit has grown against the sky.
Return through **← Milky Way** and **Back**. Try **Watch a black hole feed** and press
**Back** during the flight. The close-up should stay closed. With reduced motion, check
that the same stops are available immediately.

Under **Black holes**, choose **Compare black hole winds**. The whole Galaxy should settle with the
ring, the Sun and the dashed line between them clear of the story. Try each galaxy, then **Find
Padma in 3D** and **Compare winds**. **Back** should retrace both.

Open **Stars** and choose **The magnetar flare**. Follow the ring to **SGR 1806−20**.
The magnetic field should grow into view as you approach. Play through the approach to Earth.
Watch the blue front reach the atmosphere and the Moon, then the gold echo return.
Pause, orbit the Moon, reload the shared moment and check the same angle. From a visit
started in Stars, use **Back** to return to the same view, date and Stars list.

## Sydney on mobile after [#2460](https://github.com/serroba/histeclipse/issues/2460)

The same route on [2bf71a05c](https://github.com/serroba/histeclipse/commit/2bf71a05cd45fc2fedbae5f517a490a89580e0c5)
reproduced the original readings. Each cell shows the clearance in CSS pixels on that revision
and with the mobile changes for #2460. Wait for the local projection to appear before measuring
the stop at **Go to 2050**.

| Sydney, in order                            | 360 × 740 | 390 × 844 | 412 × 915 |
| ------------------------------------------- | --------: | --------: | --------: |
| Temperature in 2020                         | 182 → 182 | 297 → 297 | 383 → 383 |
| **Go to 2050**, before opening the evidence |  18 → 143 |  69 → 196 | 119 → 267 |
| Climate futures, year controls open         |  18 → 185 |  18 → 211 |  18 → 229 |
| Year controls folded                        |  18 → 185 |  42 → 211 |  79 → 229 |
| **Show map**                                | 202 → 375 | 332 → 476 | 403 → 547 |

The sheet holds the primary path while the evidence is open. After **Show map**, find the
same choice beside **Year and speed**. Choose **Very high**, play and pause. The map kept
375, 442 and 513 pixels respectively during playback. At each size the centre of the pin
hit the globe canvas. Open **Global temperature** for the curve and milestones. Return to
the evidence and check that the year, path and camera stayed put. Try **Compare** and swap
the two paths. With the keyboard, close the evidence and check that focus returns to the
question about the selected year.

## Extraction and Metals

Each cell compares the original clearance on [f607dc03f](https://github.com/serroba/histeclipse/commit/f607dc03f73a693899d8f0116dfdc863a53c21fe)
with the changes for #2495 and #2496, in CSS pixels. Repeat the [portrait setup](#portrait-measurements)
with the local Earth fixtures from [the time tests](../e2e/time.spec.ts). Start each route in
a fresh context. The year controls now start folded on all three phones. Check the pin,
the curve, the figure and the path names as well as the gap.

| Globe and control state                                    | 360 × 740 | 390 × 844 | 412 × 915 |
| ---------------------------------------------------------- | --------: | --------: | --------: |
| Map target, at least half the height                       |       370 |       422 |       458 |
| Extraction in 2000                                         | 458 → 468 | 353 → 569 | 424 → 640 |
| Extraction in 2050, initial controls                       | 458 → 468 | 353 → 533 | 424 → 604 |
| Extraction in 2050, path picker in view                    | 326 → 372 | 353 → 425 | 424 → 496 |
| Metals in 2025, mined land                                 | 458 → 452 | 353 → 553 | 424 → 624 |
| Metals in 2050, initial controls                           | 502 → 435 | 397 → 500 | 468 → 576 |
| Extraction paused just past today in Travel view           | 466 → 432 | 319 → 499 | 390 → 570 |
| Metals paused past today, then back to 2025 in Travel view | 502 → 452 | 319 → 519 | 390 → 590 |

The original Metals view in 2050 gained space by losing the figure and the map. Keep the
dated evidence and the return button visible. On the shortest phone these take space that
was once empty. With Travel view paused in the gap, the globe kept 399, 466 and 542 pixels.

### [Extraction](https://github.com/serroba/histeclipse/issues/2495)

Start over Europe with
`?t=2000-06-01T12:00Z&yw=1750,2100&layers=extraction&cam=48,5,4.5&loc=48,5`.
Follow **Fossil CO₂** to 2050 with the slider. Read the scenario year beside the fuel
lights’ 2025 date. Open **Year and speed**. Switch from **Intermediate** to **Very high**.
The global figure changed from 43.0 to 81.3 Gt of CO₂ a year. The lights stayed at 2025.
Fold the controls and find all five paths, including **Very low** where it dips inside the curve.

Try **All we take**. The figure stops in 2015 and the emissions picker disappears. Return to
**Fossil CO₂** and check that the chosen path returns. Reverse to 2000 and check that the
recorded figure replaces the scenario. Cycle **Lights** through fuel burned, fuel dug up,
wells, fields and mines, and gas fires. Can I tell a missing year from zero activity?

### [Metals](https://github.com/serroba/histeclipse/issues/2496)

Start in the Andes with
`?t=2008-06-01T12:00Z&yw=1750,2100&layers=metals&cam=-20,-70,4.5&loc=-20,-70`.
Find Collahuasi. Compare the dates for copper, countries and mine reports. Tap **Lights**
to switch to land cleared for mines of every kind. Watch the five-year samples change.
The 2025 figure sits over the 2022 land map.

Move to 2050. Check that the record still names its last year. **Go to 2025** takes you
directly back to the same map. Open a shared link straight into the gap too. The optional
land file waits until you return to coverage. With Metals alone there is no emissions
picker. Add **Air** and check that the shared path is available again.

Switch back to countries. Open **As one cube**, pick **Gold**, then use **Back to the globe**.
The cube shows the cumulative amount at true scale. Check that the globe shows annual
production again and the chosen metal, year, pin and keyboard focus survive the return.

For both routes, repeat with reduced motion. From 2024, step right to 2025, play past today
and pause. Keep Travel view on and return to 2025. Check that the pin and a zoom you chose
survive the trip, including a visit to **Sources**. Keep the size sweep local.

## Following a pin across the timeline

Repeat the [portrait setup](#portrait-measurements) with reduced motion. The baseline is
[61b3a6567](https://github.com/serroba/histeclipse/commit/61b3a65670f83e2eadf99e40286aa20d74f18f61).
Each pair gives the vertical clearance in CSS pixels before and after #2461–#2464. The measured
map now opens directly from the same pin. Its two rows show the new route alone.

| State                                         | 360 × 740 | 390 × 844 | 412 × 915 |
| --------------------------------------------- | --------: | --------: | --------: |
| Sydney in 2020, rewound from 2050, sheet open | 175 → 342 | 226 → 443 | 263 → 514 |
| Measured temperatures, key open               |       314 |       411 |       482 |
| Measured temperatures, Show map               |       444 |       545 |       616 |
| Sydney in 2150, beyond the paths, sheet open  | 175 → 342 | 226 → 443 | 263 → 514 |
| Ice ages with 2050 held for the return        | 538 → 538 | 619 → 619 | 690 → 690 |
| Back in 2050, evidence open                   | 185 → 185 | 226 → 226 | 263 → 263 |
| Solar eclipse, event clock open               | 346 → 386 | 275 → 487 | 346 → 558 |

- **Projection → measured past** (#2461). Open Sydney on the High path with
  `?t=2050-06-01T12:00Z&yw=1750,2100&layers=futures&loc=-33.87,151.21&cam=-33.87,151.21,4.5&climate=2:temperature:agreement:timeline:SSP3-7.0:`.
  Drag the year to 2020. Previously the panel sent the reader to Layers. Choose **Show
  measured temperatures** and read the 2016–2020 average against 1850–1900. Fold and open
  the key, then return to the original year and path. On a fresh link at 1800, look for the
  nearest map and check that nothing moves until you ask.
- **Future → deep time → future** (#2462). From 2050 use **Show more time** until Ice ages
  appears. Open **Time and layers**, then use **Show less time** to return. Previously the slider
  ended at 2026 and Arrow Left went to 2025. Now the slider includes 2050 and one step back
  reaches 2049. Step forward to 2050. Check the date, pin, camera and High path. Repeat, this
  time choosing a thousand years ago. The calendar should open at 950 CE.
- **Beyond the projection** (#2463). Change 2050 in that link to 2150. Previously the
  Intermediate path still marked 2°C current. No warming level should be current on any path.
  Check the selected date and the slider's 2100 limit. Tap **Go to 2100** to restore the
  projection. Verify the separate sea level and longer climate stories still have their own dates.
- **Eclipse alone and with Temperature** (#2464). Open
  `?t=2027-08-02T10:07Z&sel=solar:2027-08-02&layers=eclipses&cam=25,33,3`.
  The old header named a climate scenario. Check the date, UT and ΔT uncertainty. Pin
  25°N, 33°E, then switch Temperature on and off. The path belongs with the temperature
  evidence. The event, place and zoom should stay put. Once that date is past, use a future
  eclipse within the paths' years.

## A mission, a gap and a planet

Repeat the [portrait setup](#portrait-measurements) with reduced motion and include a 320 × 568
phone (#1872). The first two rows compare [44eb7c33c](https://github.com/serroba/histeclipse/commit/44eb7c33cc5073bc61c31a72258613fda5cfaf82)
with the new controls. The ozone Map clearance held through the jump. The last row measures the
planet viewer’s canvas with evidence open, first on the planet and then on its system.

| CSS pixels                                          | 320 × 568 | 360 × 740 | 390 × 844 | 412 × 915 |
| --------------------------------------------------- | --------: | --------: | --------: | --------: |
| Apollo 11 at departure and landing, controls folded | 294 → 350 | 466 → 522 | 397 → 587 | 468 → 658 |
| Ozone in 1977, Half view                            |  85 → 110 | 175 → 313 | 190 → 393 | 227 → 464 |
| Ozone in 1977 and 1979, Map                         |       308 |       480 |       545 |       616 |
| HD 10180 c / System                                 | 155 / 155 | 264 / 243 | 385 / 364 | 440 / 419 |

- [Apollo 11](../e2e/journeys.spec.ts) · Open
  `?focus=earth&cam=89,0,200&layers=spacecraft&mission=d00273&t=1969-07-17T16:41Z`.
  Play and pause, then pick Eagle’s landing. The 320 px phone used to clip the date.
  Check that the full event and **20 Jul 1969, 20:17 UT** fit, and the header agrees.
  Open **Year and speed** for the other scales. Check **Sources** under **More controls**.
  Choose **All launches**, then use browser Back. The mission should return paused at the landing.
- [Ozone](../e2e/ozone.spec.ts) · Open `?t=1977-03-01T12:00Z&layers=ozone&cam=-70,40,3`.
  Previously the way out was inside Layers. Choose **Show map**, then **Go to 1979 CE** on the
  bar. Check that March stays on the clock while the map names October. **Back to 1977 CE**
  returns to the gap. Try browser Back after the jump too. Reopen the chart to find its sources.
- [HD 10180 c](../e2e/exoplanets.spec.ts) · Open `?t=2026-12-18T00:00Z&exo=7599~HD%2010180%20c`.
  Play the orbit and open **Discovery paper** by keyboard. Use the test’s local stand-in for the
  publication. Return to the planet, then **System**. The clock should stay paused at the same
  offset with six companions. With the clock at +0.00 days, tap the letter **c**, its planet
  and the star, returning to **System** between taps. At 320 px a neighbouring transparent
  button used to take all three taps to **d**. Use browser Back and Forward between a
  planet and its system. The offset should hold until the visitor changes host, leaves
  the viewer or reloads.

### Revisit an impact in My journey (#1866)

Follow the [Chicxulub route](../e2e/dinosaurJourney.spec.ts) at 66 Ma. Open
**Explore → My journey** during playback. Save the pause, move the clock, then
return to the saved moment. Share just that stop in a fresh tab. Check the same
phase and camera before pressing Play. Compare with a direct **Chicxulub** link
that offers a start. Use the [shared journey checks](../e2e/sharedJourney.spec.ts)
for the corresponding Jerusalem and Babylon returns.

Try a full 24-stop list with two readings from the same night. **Latest stop**
should focus the last visit. At 320 × 568 on `b7d507274`, selecting the first stop
left its count over 2,000 px below the screen. At the last stop, Back was over
2,000 px above it. Both controls now stay in view at either end. Select two stops,
save a new moment and check that only stops still in the list remain selected.

### Making room for a planetary system (#1866)

Repeat the HD 10180 route above. Pause, open **Sources & modelling** and choose
**Hide details**. The name and clock should stay visible. Use **Show details** to
resume reading, then fold the evidence and choose **System**. Try landscape too.
At 740 × 360 the row of planets used to collapse. Check that it remains usable beside
the orbits. Ask a new visitor to find a companion on a physical phone.

Canvas height in CSS pixels for **HD 10180 c / System**, with the clock paused.
The first row repeats the baseline above on `9d2701552`.

| View           | 320 × 568 | 360 × 740 | 390 × 844 | 412 × 915 |
| -------------- | --------: | --------: | --------: | --------: |
| Before         | 155 / 155 | 264 / 243 | 385 / 364 | 440 / 419 |
| Details open   | 180 / 159 | 291 / 270 | 389 / 368 | 444 / 423 |
| Details folded | 307 / 286 | 461 / 440 | 583 / 562 | 654 / 633 |

### Returning from evidence (#1866)

- [Jerusalem](../e2e/herod.spec.ts) · Set **Compare** to 15 minutes before maximum.
  Pan both skies, choose day 27 in **Days to Passover** and open **Evidence**.
  Check the two return labels against the clock and the day. Return to the same
  paused skies with the keyboard. Repeat with [Babylon](../e2e/jerusalem.spec.ts)
  following Mars. A fresh tab should open with the default framing.
- [Connections](../e2e/connections.spec.ts) · Follow **Impact craters** to
  **dinosaurs**. Expand **Read more** at **Mass extinctions**, scroll, choose
  **See in simulator**, then use **Return to connections** in Search.
  Check the open text, reading position, focus and the next step.

Compared with `b7d507274` in Chromium. The Jerusalem evidence footer stayed 65 px
high. At 320 × 568, 360 × 740, 390 × 844 and 412 × 915, the reading area stayed
412, 584, 687 and 758 px high respectively. On the shortest screen each paired
sky is still only 91 px high.

At 740 × 360 the Connections inspector used to fall below the screen. Expanding
it reduced the graph height to zero. Side by side the inspector has 268 px and the
graph measures 474 × 195 px, or 370 × 175 px with details expanded. At 568 × 320
the expanded graph measures 320 × 128 px. At 320 × 568 in portrait, reading still
takes priority. Collapse details to restore the graph from 24 to 241 px high.

## Comparing five curves on a phone

In the [portrait setup](#portrait-measurements), use reduced motion and start at
`?t=2075-06-01T12:00Z&layers=&cam=20,-40,4&yw=1750,2100`. Open **Year and speed**
if folded, then **Curves**. Tick all five in order. Check that the years stay put at each
tick. Tap **Done**, then **Show Holocene**. The [route from Layers](../e2e/layers.spec.ts)
opens the same checklist.

Check the clearance in CSS pixels above the bar with all five selected in 2075 CE.
The earlier measurements are from `49dcb2cc2`. Negative clearance means overlap.
The last row measures the sea-level plot. Its right edge leaves room for a 44 px disclosure
beside each plot, aligned with the end of the slider.

| Holocene, 2075 CE           |  320 × 568 | 360 × 740 | 390 × 844 | 412 × 884 |
| --------------------------- | ---------: | --------: | --------: | --------: |
| Choosing curves             | −198 → 114 | −62 → 389 | −22 → 490 |   3 → 530 |
| Reading all five            |    20 → 33 |  77 → 213 |  65 → 314 |  90 → 354 |
| Show map, all five selected |        292 |       482 |       583 |       623 |
| Plot width                  |  128 → 224 | 168 → 264 | 198 → 294 | 220 → 316 |

Check that all five fit without scrolling. Tap **Show 1750–2100** and check that the
short records spread out. Open **Warming** and check that the solid records end in 2025
and dashed projections continue through 2099. At 2075 the Intermediate path should read
+2.44 °C above 1850–1900. Close **Warming** and swipe vertically on a plot, keeping 2075 selected.
Open **AMOC** and return with Escape. Check **Show map** and the way back, then **Edit**
and **Done**. Check the camera and date after returning to the Holocene. On the shortest
phone only a sliver of the globe fits above five plots. Use **Show map** to recover it.

At 2075 the globe shows the +2 °C map, the highest level reached on the Intermediate
path. Tap the scale above the globe to see how it differs from the curve. Use its switch
to return to natural Earth and back without changing the camera, year or layers.
Choose the Very high path and check that the map shows +3 °C. Drag back to 1916
for the measured 1916–1920 map. Before 1851 check that natural Earth returns.
The key overlays the globe without changing the clearance above. At 320 × 568,
choose **Show map** to make room for it.

Back over 1750–2100, tap the centre of the sea-level plot for 1925, move one step with
the left arrow, then play and pause. Opening **Year and speed** temporarily puts the
plots away to make room for the presets, speed and paths.

## Following two societies on Earth

In [Energy](../e2e/energy.spec.ts), compare Denmark and Sweden in 2023. Fold the sheet,
play, pause and leave travel. Choose 1850 and step from 1914 to 1915. Look for the
end date for England and Wales beside Sweden’s reading. Return to 1914, then use
**Back to energy** to check the starting date and camera.

With reduced motion in portrait phone emulation, the height left for Earth was the
same on e3c576c54 and in [#2812](https://github.com/serroba/histeclipse/issues/2812).
The folded sheet previously showed only Denmark and clipped its units on the two
narrower screens. It now shows both readings with a shared heading.

| Viewport  | 2023 Half | 2023 Map | Playing | 1850 Half | 1915 Map |
| --------- | --------: | -------: | ------: | --------: | -------: |
| 360 × 740 |       175 |      480 |     480 |       175 |      480 |
| 390 × 844 |       226 |      581 |     547 |       192 |      547 |
| 412 × 915 |       263 |      652 |     618 |       229 |      618 |

Repeat the comparison using the 1914 marker. Open its list with Enter, choose
the last shared year, then check focus and step forward. The markers replace
the age bands. All five clearances above were unchanged from f6996e370 at all
three widths. At 360 × 740 a named Explore journey uses another 24 px for the
destination in the header, leaving 151 px in Half or 456 px in Map. Try
**Denmark and Sweden’s energy use**, then return to a pin with browser Back.

On 25a878bc8 and with the chart and chapter controls, the five measurements
in the table matched at all three widths. In Half, open **Compare over time**
in 1850 and tap the chart. Check that the year on Earth changes and focus
returns when you close the chart. The chart takes space inside the scrolling
sheet. The scale and period selector now sit farther down. Open **Follow
Sweden through time**, select 1915 and use **Back to 1850**. Try the longer
route through Swedish supply, Denmark and a related record. The named return
should restore even a coal-only view with a narrow time window.
