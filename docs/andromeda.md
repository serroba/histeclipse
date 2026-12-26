# Andromeda in 3D

Open **Andromeda (M31)** and choose **Zoom to galaxy**. **From Earth** gives the
view we have. **Face-on** and **Edge-on** turn it.

The model is built in the browser from one small image, fetched when the galaxy
is opened close up. `uv run scripts/andromeda.py <inputs> <releases directory>`
makes it, in under a minute, without a network, and gives the same bytes each
time. The releases directory must already hold `closeup-1.0.0`, whose
[Stephan’s Quintet](stephans-quintet.md) it carries on. It writes:

| File                                  |  Bytes | Contents                                      |
| ------------------------------------- | -----: | --------------------------------------------- |
| `closeup-1.1.0/manifest.json`         |    357 | The release, as every provider release has it |
| `closeup-1.1.0/andromeda.json`        |  1,505 | Tilt, layers, bulge, colours, credit          |
| `closeup-1.1.0/stephans-quintet.json` |  1,180 | The Quintet, unchanged                        |
| `objects/<sha256>.webp`               | 67,368 | Old stars, young stars and dust, side by side |

They are served by the
[Universe repository](https://github.com/serroba/histeclipse-universe), pinned
as `closeUps` in `src/data/scientificProviders.json`. If they cannot be
fetched, the flat picture stays.

## Inputs

All were fetched on 2026-12-26. The maps are 1500 × 1500 pixels, 3.2° wide,
centred on RA 10.6847°, Dec 41.2688°, from NASA’s
[SkyView](https://skyview.gsfc.nasa.gov/) (`runquery.pl`, `projection=Tan`,
`coordinates=J2000`, `return=FITS`).

| File                    | Survey       |     Bytes | SHA-256                                                            |
| ----------------------- | ------------ | --------: | ------------------------------------------------------------------ |
| `wise34/w1.fits`        | WISE 3.4     | 9,014,400 | `eafe5683ac93cdb013c2b3c475079a45a95a50ff1e434cc5685cd86f28ad0e10` |
| `wise12/w3.fits`        | WISE 12      | 9,014,400 | `1fd2ef97c30b0cb5faef836e08b53af1495a9fa18d54e07921a4abf3e9f55401` |
| `galexfuv/fuv.fits`     | GALEX Far UV | 9,017,280 | `2221cfb09fe2ca35b991338df46d4e875e4a06a46dc6bdf86a814d1723ca6dae` |
| `picture/heic1112f.jpg` | ESA/Hubble   | 6,419,451 | `b2f56235d2b2df514eba9d7840898e60e8006cdc4cd82412de30367456e811bb` |

- The WISE and GALEX maps are public domain. This publication makes use of data
  products from the Wide-field Infrared Survey Explorer, which is a joint
  project of the University of California, Los Angeles, and the Jet Propulsion
  Laboratory/California Institute of Technology, funded by the National
  Aeronautics and Space Administration.
- The [photograph](https://esahubble.org/images/heic1112f/) is by ESA/Hubble &
  Digitized Sky Survey 2 (acknowledgment: Davide De Martin),
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The Digitized Sky
  Survey behind it is free for scientific, educational and other **non-profit**
  use, so the colours taken from it are too.

## How it is built

After [Viaene et al. (2017)](https://doi.org/10.1051/0004-6361/201629251), who
model Andromeda’s stars and dust in 3D. Foreground stars and M32 are taken out
of each map and filled in from their surroundings. Each is then turned face on
from a tilt of 77.5°, stretching it 4.6 times across.

| Part        | From                                                 | Thickness (scale height) |
| ----------- | ---------------------------------------------------- | -----------------------: |
| Old stars   | WISE 3.4 µm, less the bulge                          |                   538 pc |
| Young stars | GALEX far ultraviolet                                |                   100 pc |
| Dust        | WISE 12 µm                                           |                   100 pc |
| Bulge       | Viaene’s flattened ball, 35% of the old stars’ light |                        – |

- **Dust** shines at 12 µm by the starlight that warms it, so its map is divided
  by the old stars’ light. Its depth, 0.46 in green light straight through the
  main ring, is from
  [Draine et al. (2014)](https://doi.org/10.1088/0004-637X/780/2/172).
- **The nearer side** is the north-west. The dust there darkens the stars behind
  it, as the photograph shows.
- **Thickness**: Viaene has 190 pc for young stars and 238 pc for dust.
  [Dalcanton et al. (2023)](https://doi.org/10.3847/1538-3881/accc83) measure
  770 ± 80 pc for old stars and find the dust far thinner than them. The 100 pc
  drawn here is our estimate.

## What is chosen or left out

- **Chosen**: young stars give 35% of the outer disc’s green light. The bulge’s
  middle is dimmed, as it is far too bright to show beside the disc. The view is
  exposed less the closer it is to edge on.
- **At its limit**: [Viaene et al. (2017)](https://doi.org/10.1051/0004-6361/201629251) call Andromeda about the limiting case for
  turning a disc face on. From above, clouds smear into streaks.
- **Not drawn**: the bulge’s 13.8° turn from the disc and its possible bar
  ([Blaña Díaz et al. 2017](https://doi.org/10.1093/mnras/stw3294)), and the
  bend of the outer disc from about 25 kpc
  ([Corbelli et al. 2010](https://doi.org/10.1051/0004-6361/200913297)). The
  maps fade out from 13 to 21.5 kpc.
