# Nebulae and stellar remnants

Open **Explore → Space → Nebulae** or select a purple marker in the present-day Milky Way overview. The marker and its label both open that specific field, flying in from the map. There is no separate page to go back from: zoom out past the farthest orbit and the same continuous zoom carries the view back to the Milky Way viewpoint you left. Stop partway and it settles back into the nebula. Escape also returns. Reduced motion skips the flight.

The map uses the right ascension, declination and approximate distance of each Galactic image field linked below. It interprets the coordinates as J2000 equatorial directions and rotates them into the simulator’s Galactic frame relative to the Sun. The field is one point within a larger region. The marker size and the transition to the telescope view are illustrative. Labels move to avoid one another while the ends of the lines track the projected field positions.

Drag to orbit and scroll or pinch to zoom. **Side** looks across the line of sight. **Reset** restores the front angle and scale. **Cutaway** hides the half nearest the front camera, even as you rotate. **Telescope image** shows the published field in its original colours, recompressed for the web.

## What the model represents

The perspective models focus on selected structures. Image widths describe the photographs. The front view projects the published photograph onto the 3D structures and a diffuse volume of surrounding gas. We align Gum 31 with the Roman bubble, rotate the four pillars together to follow Webb’s view, and centre the Hubble view on Herschel 36. The framing and landmark alignment are approximate. As you orbit, the front projection gradually gives way to shading anchored to the model. The surrounding sky uses a blurred sample of the same telescope image for colour, with illustrative dust and catalogue sources fixed in model space. This is an artistic extension of a single viewing direction. Cutaway removes the projected foreground dust and the near half of the model while keeping the distant sky. If the image fails to load, the model uses illustrative colours. Point density, hidden surfaces and the depths of gas and stars are illustrative. Do not use these views to measure depths.

- **Carina** focuses on [Gum 31 around NGC 3324](https://science.nasa.gov/missions/roman-space-telescope/nasas-roman-sees-stellar-melting-pot-in-carina-nebula-complex/). [Cappa et al.](https://doi.org/10.1051/0004-6361:20067028) report a neutral hydrogen shell of radius 10 ± 1.7 pc. We approximate the cavity with an irregular hollow shell around the cluster.
- **Pillars of Creation** uses the [NASA/STScI 3D print model](https://science.nasa.gov/asset/webb/pillars-of-creation-model-for-3d-printing/) by Leah Hustak and Ralf Crawford. The four tips follow the sculpture’s interpretation of the relative placement of 1A, 1B, 2 and 3.
- **Lagoon** follows the geometry proposed by [Damiani et al., figure 31](https://doi.org/10.1051/0004-6361/201730986). Near and far fragments around Herschel 36 represent gas moving towards and away from us. The gap to the background molecular cloud and the exact fragment outlines are schematic.

Turned away from the front, the gas is a volume, marched through a 3D grid of density, and lit by a simple physical model rather than the picture:

- Ultraviolet from the hot stars ionises the gas it reaches. It is used up by recombinations, which grow with the density squared, so dense gas is ionised only in a thin skin.
- Ionised gas glows in its spectral lines, brightest where it is densest. [O III] appears where the ultraviolet is strongest for the density.
- The ionisation front glows where the starlight runs out.
- Dust dims and reddens the light that crosses it, and scatters the starlight that reaches it.
- Each line takes the colour its filter has in that telescope's picture.

The gas between each point and the stars is summed once, when the field opens, not at every step of the march. Nothing moves, because changes at these scales take from decades (SN 1987A) to tens of thousands of years (the Pillars). This is an illustration, not a radiative-transfer simulation: the densities come from the model, and the fine structure close up is drawn from turbulence. Replacing these guesses with measurements is tracked in #1926.

On a slower GPU, while frames come slowly, the view is drawn at fewer pixels and scaled up: the gas most, the rest down to one pixel per CSS pixel. It sharpens again after a run of quick frames.

## Rebuilding the Pillars

The [full STL](<https://assets.science.nasa.gov/content/dam/science/missions/webb/outreach/migrated/2024/STScI-01HZ7N38N8CXJGNQCCJMPSET2P.tif/jcr:content/renditions/Full%20Model%20(All%20Four%20Pillars%20and%20Base).stl>) is archived on muse under `~/histeclipse-cache/nebulae/raw/pillars-full.stl`. Its SHA-256 is `d6c9f77a9b5f9a9c7c60a1f8ed7d2dc875d70ba205ae4896bad4f98da594f522`. With RAW pointing to a locally accessible copy of the raw directory, run this from the repository root with NumPy installed.

```sh
data-pipeline/.venv/bin/python scripts/nebula_pillars.py "$RAW/pillars-full.stl"
```

The script verifies the source, removes the print base, samples 192,000 points by triangle area with a fixed seed and packs three 9-bit coordinates and 5 bits of lighting per sample into `src/features/nebulae/pillars.b64`. The viewer downloads this asset only when the Pillars are opened. Carina and the Lagoon generate their gas locally. The fine folds and star halos illustrate structure at high zoom. They add no new observational measurements.

## Image credits and data

NASA release pages supply the descriptions, distances, image widths and credits. The simulator links each one from its panel. Original files and release pages are stored on muse under `~/histeclipse-cache/nebulae/raw`. Each local WebP was encoded with `cwebp -q 87` from the linked rendition. The SHA-256 values refer to the source files.

- [Roman · Carina Nebula Complex](https://science.nasa.gov/asset/roman/carina-nebula-complex/) — NASA, STScI, Caltech/IPAC. Processing by Joseph DePasquale and Alyssa Pagan (STScI), Robert Hurt (Caltech/IPAC), Dario Fadda (STScI) and Maxime Rizzo (NASA-GSFC). [carina.jpg](https://assets.science.nasa.gov/content/dam/science/missions/rst/releases/2026/12/STScI-01M9127D0NP9VQR3GVYXKY7AYM.jpg/jcr:content/renditions/2000x1244.jpg) `882e2b888da113860872c11b4288f847cccbf4153131c5bd8d65fe8743a6ef3a`
- [Webb · Pillars of Creation](https://science.nasa.gov/asset/webb/pillars-of-creation-nircam-image/) — NASA, ESA, CSA, STScI. Processing by Joseph DePasquale, Anton Koekemoer and Alyssa Pagan (STScI). [pillars.png](https://assets.science.nasa.gov/content/dam/science/missions/webb/science/2022/10/STScI-01GGF8H15VZ09MET9HFBRQX4S3.png/jcr:content/renditions/1155x2000.png) `c25e1d9fe6322eff13021f964349ba606947ab04dd86688cb30305a543f68cb7`
- [Hubble · Lagoon Nebula](https://science.nasa.gov/asset/hubble/lagoon-nebula-visible-light-view/) — NASA, ESA and STScI. [lagoon.png](https://assets.science.nasa.gov/content/dam/science/missions/hubble/releases/2018/04/STScI-01EVT0PETF5KP1TK3RZSCS2GYM.tif/jcr:content/renditions/1699x2000.png) `b38840a626ceab338730afaa0a5f6d16950409e64e0d7f438b0ccdfd6a86c02a`

## Infrared point sources

The [NASA/IPAC Infrared Science Archive](https://irsa.ipac.caltech.edu/Missions/2mass.html) supplies directions and Ks magnitudes from the 2MASS Point Source Catalog. The University of Massachusetts and IPAC at Caltech jointly produced the Two Micron All Sky Survey with funding from NASA and the National Science Foundation.

The raw CSV files are archived with the release images under `~/histeclipse-cache/nebulae/raw` on muse. For each field, request CSV from [IRSA TAP](https://irsa.ipac.caltech.edu/TAP/sync) with these parameters in degrees.

```sql
SELECT ra,dec,designation,j_m,h_m,k_m FROM fp_psc
WHERE CONTAINS(POINT(ra,dec),CIRCLE(ra0,dec0,radius))=1 AND k_m<limit_mag
ORDER BY k_m
```

| Field   |       ra0 |       dec0 | radius | limit_mag | In frame |
| ------- | --------: | ---------: | -----: | --------: | -------: |
| carina  | 159.24583 | -58.616667 |   0.75 |      11.5 |     3620 |
| pillars |    274.70 |     -13.81 |   0.09 |        16 |      882 |
| lagoon  |   270.925 |     -24.38 |   0.05 |        16 |      367 |

Run `python scripts/nebula_sources.py /path/to/raw > src/features/nebulae/sources.json` with NumPy and the original carina.jpg, lagoon.png, pillars.png and matching FIELD-2mass.csv files. Each base64 record stores two unsigned 16-bit normalized image coordinates and Ks in tenths of a magnitude. Brightness is compressed for display.

Roman and Hubble use the embedded AVM tangent-plane transforms. The Hubble crop needs a vertical shift of 0.13227 image heights to align its stars, including [Herschel 36](https://simbad.harvard.edu/simbad/sim-id?Ident=NAME+Herschel+36) at roughly pixel (729, 848). The Carina label uses 2MASS J10372226-5837229 near [HD 92206](https://simbad.harvard.edu/simbad/sim-id?Ident=HD+92206) as a reference in NGC 3324, not a measured cluster centroid. For Webb, a similarity transform fitted to 58 of 80 bright peaks has a median residual of 0.52 pixels on the 1155 × 2000 release. These calibrations apply only to the archived crops.

The catalogue is magnitude and footprint limited. Its point sources may include foreground and background objects. Only their directions in the front view are constrained. Depth offsets provide illustrative parallax and cancel in the front projection. Neither the offsets nor apparent proximity to the gas imply physical association.

## Focus and stellar evolution

Select a label in the telescope image for a 3× view or in the spatial model to orbit that feature. Select it again for the overview. The second 2MASS records in Carina and Lagoon are J10372707-5844000 and J18034510-2422053. The stars use the same rendered points as their markers. The Webb tip marker indicates the red protostar region identified in [NASA’s Pillars visualization](https://science.nasa.gov/missions/hubble/new-hubble-webb-pillars-of-creation-visualization/). Its depth follows the sculpture. The jet source near 1A is obscured.

The two silent Hubble time-lapses are separate examples of [stellar evolution](https://science.nasa.gov/universe/stars/). They cover a young star’s jet and a supernova remnant. They do not show the entire collapse of a cloud or the moment of explosion. Both 1280 × 720 MP4 files are unchanged from NASA’s releases. The original files and release pages are archived on muse alongside the nebula sources.

- [HH 47](https://science.nasa.gov/asset/hubble/time-lapse-of-hh-47-jet/) — NASA, ESA, P. Hartigan (Rice University) and G. Bacon (STScI). `hh47.mp4` SHA-256 `68d9c05ca29a94dcd96b79b530a85e149a3a3a911575af4aacb116916642acc2`.
- [Supernova 1987A, annotated](https://science.nasa.gov/asset/hubble/hubble-chronicles-brightening-of-ring-around-an-exploded-star-annotated/) — NASA, ESA, Robert Kirshner (CfA, Moore Foundation) and Peter Challis (CfA). `sn1987a.mp4` SHA-256 `c30e7dbe1041ffb9420e37771a824d6b02c33d23cfcc7369162ede9e0523c84a`.

Browsers without H.264 playback receive VP9 WebM versions made with FFmpeg (libvpx-vp9, CRF 27, zero target bitrate, speed 4). The frames, dimensions and timing follow the original Hubble clips.

## Exploring the Hubble time-lapse subjects

Select **HH 47** or **SN 1987A** in the viewer, or open **Star birth & supernova** and choose the 3D button below either film. The films show observations over time. Each spatial model depicts one arrangement of the gas. The two fields use photographs for the surrounding sky and do not add 2MASS stars.

- **HH 47** has a Milky Way marker at the [Hubble field](https://science.nasa.gov/asset/hubble/hh-47/) in Vela. The model traces bends in the visible jet, tilted toward the observer by 37° according to [Hartigan et al., section 3.5](https://doi.org/10.1088/0004-637X/736/1/29). A flared cavity and curved bow shock illustrate the flow. The knot depths and cross sections are approximate. Credit goes to NASA, ESA and P. Hartigan (Rice University).
- **SN 1987A** is in the Large Magellanic Cloud, outside the Milky Way map. The model combines the [43° inner ring inclination](https://science.nasa.gov/missions/hubble/nasas-hubble-space-telescope-establishes-accurate-new-distance-measurement-to-neighboring-galaxy/) with [Webb’s NIRCam view](https://science.nasa.gov/asset/webb/supernova-1987a-nircam-image/). The outer rings share a model axis. Their depths, the individual knots and the internal shapes of the ejecta are illustrative. Credit goes to NASA, ESA, CSA, Mikako Matsuura (Cardiff University), Richard Arendt (NASA-GSFC, UMBC), Claes Fransson (Stockholm University) and Josefin Larsson (KTH). Alyssa Pagan (STScI) processed the image.

The raw releases and their web pages are on muse in `~/histeclipse-cache/nebulae/raw`. Run `cwebp -q 95 INPUT -o public/pictures/nebulae/ID.webp` with the following originals.

| ID      | Original    | SHA-256                                                          |
| ------- | ----------- | ---------------------------------------------------------------- |
| hh47    | hh47.tif    | 0b974b0d2bf5bebe32ee03228334bf65b23d775c42106e40fbf72a3c9fa67b81 |
| sn1987a | sn1987a.png | 4f1099bb612687e883b3e5bb8c56b2ddff97af42e32b0c048e20c2da5d15a0cf |
