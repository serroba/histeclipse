# Rendering audit: findings

Baseline of 14 November 2026, on main at `2afe0e49` (after #660, the stage sleeping when idle).
Procedure and the scenario matrix: [README.md](README.md).

## Environment

- Chromium 156.0.8078.4 (Playwright 1.64.1), headless, `--use-angle=metal`
- GPU: ANGLE Metal Renderer, Apple M5
- desktop: 1440 × 900 at scale 1, CPU as is
- phone: 412 × 915 at scale 2.625, CPU ×4 throttle, the Mac's GPU
- HTTP cache warm; 60 Hz display; 3 repeats; medians unless marked otherwise

Times are main-thread time from Chromium's metrics. They are comparisons on this machine, not CPU or battery figures.

## Ranked findings

Ranked by measured cost against expected benefit and implementation risk. Each issue holds the measurements, the profile breakdown and its acceptance criteria.

| #   | Finding                                                                                                                                           | Measured cost                                                                                  | Likely cause                                                           | Expected benefit                              | Risk       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | --------------------------------------------- | ---------- |
| 1   | [#667](https://github.com/serroba/histeclipse/issues/667) The air-shower story, paused at its start, draws at 60 fps forever on an upright screen | 180 draws every 3 s, indefinitely; 3/3 phone setups never rest                                 | Story camera and OrbitControls `change` waking each other (unverified) | The paused story rests                        | Low        |
| 2   | [#666](https://github.com/serroba/histeclipse/issues/666) Sky look changes recompute the whole moment                                             | Sky drag script 285 ms (desktop), 619 ms (phone) per 60 frames, 6–12× the globe drag per frame | `sky.render` runs `bodiesSeen` and `setMoment` on any state change     | ~80% of sky drag script                       | Low–medium |
| 3   | [#668](https://github.com/serroba/histeclipse/issues/668) A story chapter turn stalls the main thread                                             | 379–415 ms long frame on desktop, 241–254 ms on the phone profile                              | Little JS, so most likely shader compile/link on first draw            | Most of the stall                             | Medium     |
| 4   | [#339](https://github.com/serroba/histeclipse/issues/339) The globe draws behind the 3D story                                                     | 242 globe frames plus 241 story frames in 4 s                                                  | The globe is not paused while covered                                  | About half the story's draws                  | Low–medium |
| 5   | [#669](https://github.com/serroba/histeclipse/issues/669) Sky → globe hand-off after tapping the Sun                                              | One 152–156 ms frame (desktop), 202–312 ms (phone)                                             | `texSubImage2D`, 287 ms in the phone profile                           | That frame                                    | Medium     |
| 6   | [#670](https://github.com/serroba/histeclipse/issues/670) Deep-time play re-renders unchanged DOM                                                 | 1,014 ms of tasks in 4 s on the phone profile (25%), 586 ms on desktop                         | Milestone cards rebuilt per frame; polarity spans recomputed           | 30–40% of play's script                       | Low        |
| 7   | [#671](https://github.com/serroba/histeclipse/issues/671) Sky resizes the renderer on every look change                                           | 120 same-size canvas resets per 60 drag frames                                                 | `applyLook` calls `stage.resize()`                                     | Drawing buffer churn (GPU side, not measured) | Low        |
| 8   | [#672](https://github.com/serroba/histeclipse/issues/672) Eclipse play evaluates the Moon's ELP series per frame                                  | 227 ms of 370 ms state update (phone profile, 4 s)                                             | `showTime` → `moon.position` once per frame                            | Most of the 227 ms                            | Medium     |

## Where nothing worthwhile was found

| Scenario                          | Result                                                                                                                             |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| globe idle, sky idle              | 0 animation-frame callbacks in 3 s, under 1 ms of main thread                                                                      |
| rest after every scenario         | 0 callbacks in the 2 s rest, for all 11 scenarios on both profiles (one exception: #667)                                           |
| globe drag                        | 120 frames, one draw each; the damping settles in 1.1 s, then rests. Script 0.4 ms a frame on desktop, 0.8 ms on the phone profile |
| globe flight to the Moon and back | 147 frames for two 2.5 s flights; at rest the moment each lands                                                                    |
| eclipse scrubbed by keyboard      | one frame per key press (60 for 60)                                                                                                |
| globe to sky and back             | the hidden view draws nothing; one draw each on arrival                                                                            |
| heap                              | no growth across repeats beyond normal variation (8–42 MB)                                                                         |

## Limits of this baseline

- One machine, one GPU. The phone profile slows the CPU, not the GPU. Real phones' GPU costs, shader compilation (#668) and texture uploads (#669) are likely worse, and are not measured.
- Interaction inputs come from Playwright at about one move per 16–33 ms. Sky drag's 33 ms gap is the input rate, not dropped frames.
- The `gap` statistics include deliberate waits inside a scenario (flights, the globe-to-sky stay). Read the worst gap against the action.
- Allocation and garbage-collection rates were not profiled: GC was under 1% of each CPU profile.

## Repeatability check for the keyboard scrub (#2472)

Two runs of the [comparison recipe](README.md#comparing-a-change) on the same desktop build
(`f607dc03f`, Chromium 161, 1440 × 900 at scale 1, 60 Hz, native CPU, Metal). Each row gives
the median active phase of three warm visits, each with 60 ArrowRight presses. Each run also
profiled a separate first visit. All eight visits settled.

| Run    |  Elapsed | Main-thread tasks |  Script |  Layout |    Style | WebGL draws |
| ------ | -------: | ----------------: | ------: | ------: | -------: | ----------: |
| First  | 1,378 ms |          251.4 ms | 68.8 ms | 16.3 ms | 114.1 ms |         120 |
| Repeat | 1,386 ms |          252.9 ms | 69.9 ms | 16.7 ms | 113.7 ms |         120 |

The action waits between key presses. In both runs, recalculating styles took more time than
script. Check what triggers those recalculations before optimising numerical code. These runs
cannot tell us how long the GPU took or how a phone would behave.

## M51 reconstruction baseline (#2479)

On `45c834a81`, the [Whirlpool audit](README.md#whirlpool-close-up) used the bundled
`heic0506a.webp` (1,280 × 888, 110,940 bytes). Chromium 161, Metal, 60 Hz. Each cell is
the median of three visits in milliseconds. The phone is the emulated 4× page CPU profile
on the same Mac. No physical phone was measured.

| Profile | Zoom, prebuilt stars | Zoom, build | Zoom, hit | Cold decode | Preparation elapsed | Worker CPU in preparation | Store | Cold handoff | Hit lookup |
| ------- | -------------------: | ----------: | --------: | ----------: | ------------------: | ------------------------: | ----: | -----------: | ---------: |
| Desktop |                1,630 |       1,630 |     1,631 |         7.7 |               1,292 |                     1,278 |  19.7 |          0.5 |        8.9 |
| Phone   |                1,638 |       1,638 |     1,638 |         8.7 |               1,316 |                     1,311 |  20.3 |          9.4 |        8.6 |

Zoom measures the click through the first usable frame. The cold fallback took 3,788 ms on
desktop and 4,199 ms on the emulated phone from document setup through that frame. This includes
startup, polling for the initial camera distance and Playwright waiting for the button. By the
click, 997 and 371 ms of preparation had already elapsed respectively. Medians are independent.

The default path uses prebuilt stars. Only the forced fallback reconstructed the two bodies.
Cold local image reads took 1.3 and 1.8 ms respectively. Both cold and warm replies transferred
12,550,144 bytes. The cache skipped decoding and preparation on every hit. Cold worker replies
arrived at least 555 ms before the camera landed, even on the phone profile (rounded).
Keep the existing worker and cache. To improve responsiveness, investigate the page next.
Across the cold fallback visit, long frames reported 195 ms of blocking on desktop and 1,167 ms
on the emulated phone. The phone's worker CPU was close to desktop's, so this run gives little
evidence about reconstruction on a slower physical device.

## Matched M51 repeat and WASM decision (#2480, #2481)

**Stay with TypeScript for M51 reconstruction in `galaxyBuild.answer`.** The ordinary
M51 path already avoids this calculation. The repeat changed other viewer code
but kept this calculation and the inputs unchanged, so it tests repeatability.

We ran the [Whirlpool audit](README.md#whirlpool-close-up) on both revisions and
[compared the summaries](README.md#keeping-comparable-profiles), including the baseline's
saved samples. Same local image, prebuilt assets per profile, Chromium 161, Mac, GPU,
viewport, scale, refresh and throttle as above. Each row shows three cold visits in ms.
Values are medians with min–max in parentheses. The last two columns measure elapsed time.

| Revision    | Profile        |      Setup to frame |       Zoom to frame | Worker CPU in preparation | Preparation before click | Reply before landing |
| ----------- | -------------- | ------------------: | ------------------: | ------------------------: | -----------------------: | -------------------: |
| `45c834a81` | Desktop        | 3,788 (3,776–3,811) | 1,630 (1,630–1,631) |       1,278 (1,276–1,311) |                      997 |                1,300 |
| `f40fb339a` | Desktop        | 3,767 (3,763–3,777) | 1,631 (1,630–1,633) |       1,179 (1,177–1,247) |                      997 |                1,393 |
| `45c834a81` | Emulated phone | 4,199 (4,145–5,179) | 1,638 (1,637–1,639) |       1,311 (1,292–1,410) |                      371 |                  663 |
| `f40fb339a` | Emulated phone | 5,074 (4,083–5,077) | 1,625 (1,621–1,627) |       1,176 (1,167–1,181) |                    1,179 |                1,804 |

Selection starts the worker. Startup, waiting for the camera and automation polling all
precede the click. That interval varied by about a second on the emulated phone. Median
preparation overlapping its zoom was 940 ms initially and zero on repeat. In all twelve
cold visits the reply arrived before the camera landed. At fixed UI and flight timing,
**eliminating preparation would remove 0 ms of direct waiting for the worker**. It could
save at most the measured preparation CPU, including packing. We cannot isolate any indirect
effect on rendering from CPU contention. Three visits per condition do not establish a trend.

On the emulated phone, median page CPU during cold zoom was 1,524 and 1,432 ms, including
throttling effects. Local image reads took under 3 ms in each cold visit. Decode, IndexedDB,
handoff and scheduling are separate from numerical work. Real network latency, GPU completion,
peak worker memory and physical phone performance remain unknown. Repeat zoom medians on the
prebuilt and cache-hit paths were 1,624 and 1,626 ms on this profile (three visits each).

Keep the existing worker, typed arrays and cache. Each hit avoided fitting and packing.
A new module would have to justify its download and startup, build tools and maintenance,
and preserve the model's precision through half-float packing. The decoded image alone is
4,546,560 bytes. Copying it or the 12,550,144 bytes now transferred by ownership could
increase peak memory. If physical phones repeatedly wait for reconstruction, first check
how often fallback runs, whether the cache misses unnecessarily and which work can be removed.
Revisit a separate experiment only if one measured routine still delays a usable frame.
The ONNX search runtime is unaffected.
