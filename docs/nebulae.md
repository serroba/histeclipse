# Nebulae and stellar remnants

Open **Explore → Space → Nebulae** or select a purple marker in the present-day Milky Way overview. The marker and its label both open that specific field, flying in from the map. There is no separate page to go back from: zoom out past the farthest orbit and the same continuous zoom carries the view back to the Milky Way viewpoint you left. Stop partway and it settles back into the nebula. Escape, or Back on an Android phone, returns by the same zoom, after putting away a film or an illustration. The browser's own Back, or a swipe from the edge of an iPhone, puts away a film first, and otherwise zooms straight out to the view the nebula was opened from, which has not moved. Reduced motion skips the flight.

The map uses the right ascension, declination and approximate distance of each Galactic image field linked below. It interprets the coordinates as J2000 equatorial directions and rotates them into the simulator’s Galactic frame relative to the Sun. The field is one point within a larger region. The marker size and the transition to the telescope view are illustrative. Labels move to avoid one another while the ends of the lines track the projected field positions.

Beside the picture is the ruler of every view in space ([zooming](navigation.md)), with a stop close up, as near as a tapped name goes, and one for all that is modelled. The distance beside its knob is true to the picture: the front view lies over the telescope's image, whose width is known, so a unit of the model is the same share of that width in light-years (`src/features/nebulae/ruler.ts`). It is measured from the middle of the view, which a tapped name moves to what it names. The slider stops at the farthest orbit; one more press of −, or more scrolling, goes back to the map.

Drag to orbit and scroll or pinch to zoom. **Side** looks across the line of sight. **Reset** restores the front angle and scale. **Cutaway** hides the half nearest the front camera, even as you rotate. **Telescope image** shows the published field in its original colours, recompressed for the web.

## What the model represents

The perspective models focus on selected structures. Image widths describe the photographs, and set the scale of the ruler. The front view projects the published photograph onto the 3D structures and a diffuse volume of surrounding gas. We align Gum 31 with the Roman bubble, rotate the four pillars together to follow Webb’s view, and centre the Hubble view on Herschel 36. The framing and landmark alignment are approximate. As you orbit, the front projection gradually gives way to shading anchored to the model. The surrounding sky uses a blurred sample of the same telescope image for colour, with illustrative dust and catalogue sources fixed in model space. This is an artistic extension of a single viewing direction. Cutaway removes the projected foreground dust and the near half of the model while keeping the distant sky. If the image fails to load, the model uses illustrative colours. Point density, hidden surfaces and the depths of gas and stars are illustrative. Do not use these views to measure depths.

- **Carina** focuses on [Gum 31 around NGC 3324](https://science.nasa.gov/missions/roman-space-telescope/nasas-roman-sees-stellar-melting-pot-in-carina-nebula-complex/). [Cappa et al.](https://doi.org/10.1051/0004-6361:20067028) report a neutral hydrogen shell of radius 10 ± 1.7 pc. We approximate the cavity with an irregular hollow shell around the cluster.
- **Pillars of Creation** uses the [NASA/STScI 3D print model](https://science.nasa.gov/asset/webb/pillars-of-creation-model-for-3d-printing/) by Leah Hustak and Ralf Crawford. The four tips follow the sculpture’s interpretation of the relative placement of 1A, 1B, 2 and 3.
- **Lagoon** follows the geometry proposed by [Damiani et al., figure 31](https://doi.org/10.1051/0004-6361/201730986). Near and far fragments around Herschel 36 represent gas moving towards and away from us. The gap to the background molecular cloud and the exact fragment outlines are schematic.

Turned away from the front, the gas is a volume, marched through a 3D grid of density, and lit by a simple physical model rather than the picture:

- Ultraviolet from the hot stars ionises the gas it reaches. It is used up by recombinations, which grow with the density squared, so dense gas is ionised only in a thin skin.
- Ionised gas glows in its spectral lines, brightest where it is densest. [O III] appears where the ultraviolet is strongest for the density.
- The ionisation front glows where the starlight runs out.
- Dust dims and reddens the light that crosses it, and scatters the starlight that reaches it.
- Each line takes the colour its filter has in that telescope's picture.

The gas between each point and the stars is summed once, when the field opens, not at every step of the march. The observation stays still while you orbit it. Choose the play button to open the time view. This is an illustration, not a radiative-transfer simulation: the densities come from the model, and the fine structure close up is drawn from turbulence. Replacing these guesses with measurements is tracked in #1926.

Where the Pillars' light comes from is measured (#1927). The ultraviolet comes from the 13 O stars of NGC 6611 in Table 11 of [Evans et al. 2005](https://doi.org/10.1051/0004-6361:20042446), each at its Gaia DR3 position, each giving the ionising photons of its type on the observational scale of [Martins et al. 2005](https://doi.org/10.1051/0004-6361:20042386). Together they give log Q0 = 49.95 photons a second; [McLeod et al. 2016](https://doi.org/10.1093/mnras/stw1864) find 49.87 from the same stars. One point stands in for them (`src/features/nebulae/cluster.ts`). It lies towards each star in proportion to its light at the Pillars, its photons over its distance squared across the sky, as that study weighs them, and as far away as one star with all their photons would stand to give the Pillars as much light. That puts it 39° up from straight right on the picture, where the earlier guess was 52°, and about 3.9 pc away across the sky. Two of the stars, W401 and W367, appear on the picture itself and are left out: nothing measures how far in front of or behind the Pillars they stand, and at their small distances on the sky a guess would outweigh the rest of the cluster. The light weakens as 1/r² across the Pillars, at the strength the view was tuned to at their centre. The stars' depth is modelled. They sit halfway between the tips of 1A and 1B in the sculpture, because [McLeod et al. 2015](https://doi.org/10.1093/mnras/stv680), with the velocities of [Pound 1998](https://doi.org/10.1086/311131), place the upper part of pillar 1 behind the O stars and its lower part and pillars 2 and 3 in front.

On a slower GPU, while frames come slowly, the view is drawn at fewer pixels and scaled up: the gas most, the rest down to one pixel per CSS pixel. It sharpens again after a run of quick frames.

## Sources and how they are filtered

The raw files behind these views never enter git, and only what the filters write reaches the site. Each source has a manifest in [`data-pipeline/src/histeclipse_pipeline/nebula_manifests/`](../data-pipeline/src/histeclipse_pipeline/nebula_manifests/). For every file it gives the URL, SHA-256, size and access date, the credit where it differs, and whether the URL returns the same bytes again. Release images, films and the print model do. Release pages and catalogue queries do not, so for those the NAS holds the only copy.

| Source                | Files                                                                      | Terms                                                 |
| --------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------- |
| `nasa-images`         | carina.jpg, pillars.png, lagoon.png, hh47.tif, sn1987a.png and their pages | NASA media guidelines; credit each release's partners |
| `hubble-timelapses`   | hh47.mp4, sn1987a.mp4 and their pages                                      | NASA media guidelines                                 |
| `stsci-pillars-model` | pillars-full.stl and its page                                              | NASA media guidelines; STScI asks for credit          |
| `2mass-psc`           | carina-2mass.csv, pillars-2mass.csv, lagoon-2mass.csv (queries below)      | none stated; the 2MASS acknowledgement                |
| `gaia-dr3-ngc6611`    | ngc6611-o-stars.csv (a query of the ESA Gaia archive by source id)         | CC BY-NC 3.0 IGO; credit ESA/Gaia/DPAC                |

The NAS, muse, keeps the full copy in `~/histeclipse-cache/nebulae/<source>/`, with the manifest beside the files as `MANIFEST.json` and a `RESTORE.txt` above them. A checkout keeps a cache it may delete, `data-pipeline/.cache/nebulae/<source>/`. From `data-pipeline/`:

```sh
uv run histeclipse-pipeline nebula-fetch
uv run histeclipse-pipeline nebula-pillars --out ../src/features/nebulae/pillars.b64
uv run histeclipse-pipeline nebula-stars --out ../src/features/nebulae/sources.json
uv run histeclipse-pipeline nebula-ngc6611 --out ../public/data/nebulae/ngc6611-stars.json
uv run histeclipse-pipeline nebula-sizes
```

A file the cache lacks, or holds with the wrong checksum, comes back from the NAS first, over ssh as `HISTECLIPSE_NAS` (by default `serroba@muse`). Failing that it comes from its URL, over IPv4 because IPv6 hangs here. Nothing reads a file before its checksum matches, and anything downloaded goes to the NAS with the manifest. `nebula-fetch` brings every source and sends the NAS whatever it lacks. Files reach the NAS as tar streams over ssh: its own rsync refuses accounts that lack DSM's rsync permission. The store downloads only from the hosts listed in `nebula_store.HOSTS`. A source on another host adds it there and to the fetching commands in `src/data/rebuild.json`.

If the NAS copy is lost, `nebula-fetch` downloads every file whose URL is exact, sends them back to the NAS, and names the pages and queries it could not restore. Those must be fetched by hand and pinned again. IRSA returns the same 2MASS rows, though not always in the same order.

`nebula-pillars` reads the [full STL](<https://assets.science.nasa.gov/content/dam/science/missions/webb/outreach/migrated/2024/STScI-01HZ7N38N8CXJGNQCCJMPSET2P.tif/jcr:content/renditions/Full%20Model%20(All%20Four%20Pillars%20and%20Base).stl>). It removes the print base, samples 192,000 points by triangle area with a fixed seed and packs three 9-bit coordinates and 5 bits of lighting per sample into `src/features/nebulae/pillars.b64`. The viewer downloads this asset only when the Pillars are opened. Carina and the Lagoon generate their gas locally. The fine folds and star halos illustrate structure at high zoom. They add no new observational measurements. `nebula-stars` is described under [Infrared point sources](#infrared-point-sources).

`nebula-ngc6611` reads the Gaia DR3 rows of NGC 6611's 13 O stars and checks that each lies within 1 arcsecond of its position in Table 11 of [Evans et al. 2005](https://doi.org/10.1051/0004-6361:20042446). It reads each star's log Q0 from Tables 4 and 5 of [Martins et al. 2005](https://doi.org/10.1051/0004-6361:20042386), taking O6-7 as O6.5, O9.7 as O9.5 and class II as III, and leaving companions out. It places each star on Webb's picture with the fit `nebula-stars` uses for the Pillars. It writes `public/data/nebulae/ngc6611-stars.json` (4 KB, contract `nebula-ngc6611-stars`), which the viewer fetches only when the Pillars open. If that file cannot load, the Pillars fall back to the telescope picture, as when their model fails.

`nebula-sizes` reports the nebulae's data in the site, per nebula, and fails once the total passes 100 MB. Anything larger, such as tile pyramids, belongs in the independent releases (#1901). New filtered data goes in `public/data/nebulae/`, with a contract and a provenance header ([data contracts](data-contracts.md)). The two older files above are bundled with the code and described on this page instead.

## Image credits and data

NASA release pages supply the descriptions, distances, image widths and credits. The simulator links each one from its panel. The originals and their pages are in the `nasa-images` source, with their checksums in its manifest. Each local WebP was encoded with `cwebp -q 87` from the linked rendition.

- [Roman · Carina Nebula Complex](https://science.nasa.gov/asset/roman/carina-nebula-complex/) — NASA, STScI, Caltech/IPAC. Processing by Joseph DePasquale and Alyssa Pagan (STScI), Robert Hurt (Caltech/IPAC), Dario Fadda (STScI) and Maxime Rizzo (NASA-GSFC). [carina.jpg](https://assets.science.nasa.gov/content/dam/science/missions/rst/releases/2026/12/STScI-01M9127D0NP9VQR3GVYXKY7AYM.jpg/jcr:content/renditions/2000x1244.jpg)
- [Webb · Pillars of Creation](https://science.nasa.gov/asset/webb/pillars-of-creation-nircam-image/) — NASA, ESA, CSA, STScI. Processing by Joseph DePasquale, Anton Koekemoer and Alyssa Pagan (STScI). [pillars.png](https://assets.science.nasa.gov/content/dam/science/missions/webb/science/2022/10/STScI-01GGF8H15VZ09MET9HFBRQX4S3.png/jcr:content/renditions/1155x2000.png)
- [Hubble · Lagoon Nebula](https://science.nasa.gov/asset/hubble/lagoon-nebula-visible-light-view/) — NASA, ESA and STScI. [lagoon.png](https://assets.science.nasa.gov/content/dam/science/missions/hubble/releases/2018/04/STScI-01EVT0PETF5KP1TK3RZSCS2GYM.tif/jcr:content/renditions/1699x2000.png)

## Infrared point sources

The [NASA/IPAC Infrared Science Archive](https://irsa.ipac.caltech.edu/Missions/2mass.html) supplies directions and Ks magnitudes from the 2MASS Point Source Catalog. The University of Massachusetts and IPAC at Caltech jointly produced the Two Micron All Sky Survey with funding from NASA and the National Science Foundation.

The CSV files are the `2mass-psc` source, and its manifest holds each query's URL. For each field, they request CSV from [IRSA TAP](https://irsa.ipac.caltech.edu/TAP/sync) with these parameters in degrees.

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

`nebula-stars` places them on carina.jpg, lagoon.png and pillars.png from `nasa-images` and writes `src/features/nebulae/sources.json`. Each base64 record stores two unsigned 16-bit normalized image coordinates and Ks in tenths of a magnitude. Brightness is compressed for display.

Roman and Hubble use the embedded AVM tangent-plane transforms. The Hubble crop needs a vertical shift of 0.13227 image heights to align its stars, including [Herschel 36](https://simbad.harvard.edu/simbad/sim-id?Ident=NAME+Herschel+36) at roughly pixel (729, 848). The Carina label uses 2MASS J10372226-5837229 near [HD 92206](https://simbad.harvard.edu/simbad/sim-id?Ident=HD+92206) as a reference in NGC 3324, not a measured cluster centroid. For Webb, a similarity transform fitted to 58 of 80 bright peaks has a median residual of 0.52 pixels on the 1155 × 2000 release. These calibrations apply only to the archived crops.

The catalogue is magnitude and footprint limited. Its point sources may include foreground and background objects. Only their directions in the front view are constrained. Depth offsets provide illustrative parallax and cancel in the front projection. Neither the offsets nor apparent proximity to the gas imply physical association.

## Focus and stellar evolution

Select a label in the telescope image for a 3× view or in the spatial model to orbit that feature. Select it again for the overview. The second 2MASS records in Carina and Lagoon are J10372707-5844000 and J18034510-2422053. The stars use the same rendered points as their markers. The Webb tip marker indicates the red protostar region identified in [NASA’s Pillars visualization](https://science.nasa.gov/missions/hubble/new-hubble-webb-pillars-of-creation-visualization/). Its depth follows the sculpture. The jet source near 1A is obscured.

Choose the play button in the header from either the telescope image or the 3D view. Drag to orbit and pinch or scroll to zoom. The five chapter buttons pause at a stage. Scrub the slider to look between them. With reduced motion the first stage waits for Play. The field name or Escape restores the previous view, selected label, cutaway and distance. Zooming out from there still returns to the Galaxy.

The animations use the same canvas and camera. The slider measures progress through a story. A second of playback can stand for different durations within one story. The captions identify changes of pace. The light-year ruler and telescope projection are put away because star sizes, colours and motion are illustrative. The moving points show a possible sequence, without a fluid simulation or a fit to individual knots over time.

- **Star formation** opens a close-up near the middle pillar. It follows a Sun-like example through collapse, disk accretion, jets and hydrogen fusion. [Webb’s view of L1527](https://science.nasa.gov/asset/webb/l1527-and-protostar-nircam-image/) shows a disk and outflow cavities elsewhere. The example makes no prediction of the mass or fate of the embedded star.
- **Supernova** opens the enlarged star to show core collapse. The flash illuminates the existing tilted ring before the slower shock reaches it. [Hubble traced the impact](https://science.nasa.gov/missions/hubble/new-hubble-observations-of-supernova-1987a-trace-shock-wave/) in gas probably shed around 20,000 years earlier. Years refer to observations on Earth.
- **Jet motion** follows two pulses at different speeds along the model of HH 47. Look for the faster pulse catching up, then for the bow shock.
- **Star cluster** shows gas collapsing in pockets in Carina. The points stand for young stars around NGC 3324. The clearing grows towards the model of the Gum 31 shell.
- **Stellar winds** follows the opening around Herschel 36 in the Lagoon. The background molecular cloud stays in place as the shell expands.

Choose **Star lives** in any animation to follow two [examples of stellar evolution](https://science.nasa.gov/universe/stars/). Switch between **Sun-like star** and **Massive star** to pause at the same stage and viewing angle. Their clocks differ by orders of magnitude. Try **Fusion** to compare how long they burn hydrogen, then **Core** to compare the white dwarf in a planetary nebula with a neutron star in supernova debris. The remnants are enlarged. These examples are independent of the individual stars in the field. Go back once to resume exploring the original animation at the same stage and angle.

Under **Massive star**, select **Giant** and press **Play**. Switch endings to pause at the same stage and angle. Watch which way the gas moves. A star’s birth mass alone cannot tell us [which outcome to expect](https://science.nasa.gov/mission/webb/star-lifecycle/).

- **Neutron star** shows a supernova that ejects enough gas for the surviving core to stay below its mass limit.
- **Fallback** shows a weaker blast. Some ejecta turn around and fall onto the young neutron star. The extra mass pushes it beyond its stability limit, forming a black hole.
- **Direct collapse** replaces **Blast** with **Fade**. The shock stalls and most gas keeps falling inward. A black hole forms promptly, without a spectacular supernova. Some loosely bound outer gas can still escape. Red represents infrared light from warm dust, inspired by [NASA’s account of M31-2014-DS1](https://www.jpl.nasa.gov/news/archival-data-from-nasas-neowise-tracks-star-turning-into-black-hole/).

The key difference between [fallback and direct collapse](https://bdfields.web.illinois.edu/ASTR404_Fall2025/LECTURES/NOTES/L38.pdf#page=3) is whether the black hole forms after ejected gas returns or during the initial collapse. Gas in the fallback example has enough angular momentum to form a luminous disk. The direct example assumes a dim, nearly spherical inflow. The presence of a disk alone cannot distinguish the two. Orbit to see light bend around the [shadow](https://science.nasa.gov/universe/black-holes/anatomy/). Both examples use the Galaxy viewer’s light paths for a nonrotating black hole seen from far away. Gas motion, brightness, colour and relative sizes are illustrative.

**Hubble films** pauses the illustration and plays in the nebula's place, with its credit under it. The panel tells of the film meanwhile. Close it, or go back, to return to the same stage. Choose the named field in the panel to switch to its 3D model.

The two silent Hubble time-lapses are separate examples of [stellar evolution](https://science.nasa.gov/universe/stars/). They cover a young star’s jet and a supernova remnant. They do not show the entire collapse of a cloud or the moment of explosion. Both 1280 × 720 MP4 files are unchanged from NASA’s releases. They and their pages are the `hubble-timelapses` source.

- [HH 47](https://science.nasa.gov/asset/hubble/time-lapse-of-hh-47-jet/) — NASA, ESA, P. Hartigan (Rice University) and G. Bacon (STScI). `hh47.mp4`.
- [Supernova 1987A, annotated](https://science.nasa.gov/asset/hubble/hubble-chronicles-brightening-of-ring-around-an-exploded-star-annotated/) — NASA, ESA, Robert Kirshner (CfA, Moore Foundation) and Peter Challis (CfA). `sn1987a.mp4`.

Browsers without H.264 playback receive VP9 WebM versions made with FFmpeg (libvpx-vp9, CRF 27, zero target bitrate, speed 4). The frames, dimensions and timing follow the original Hubble clips.

## Exploring the Hubble time-lapse subjects

Select **HH 47** or **SN 1987A** in the viewer, or open **Hubble films** and choose the 3D button beside either film's story. The films show observations over time. Each spatial model depicts one arrangement of the gas. The two fields use photographs for the surrounding sky and do not add 2MASS stars.

- **HH 47** has a Milky Way marker at the [Hubble field](https://science.nasa.gov/asset/hubble/hh-47/) in Vela. The model traces bends in the visible jet, tilted toward the observer by 37° according to [Hartigan et al., section 3.5](https://doi.org/10.1088/0004-637X/736/1/29). A flared cavity and curved bow shock illustrate the flow. The knot depths and cross sections are approximate. The picture is 0.62 light-years wide: in NASA's [compass and scale image](https://science.nasa.gov/asset/hubble/compass-and-scale-image-of-stellar-jets/), which has the same crop, the bar of 10,000 AU (22.2 arcseconds at 450 parsecs) spans 210 of 830 pixels. Credit goes to NASA, ESA and P. Hartigan (Rice University).
- **SN 1987A** is in the Large Magellanic Cloud, outside the Milky Way map. The model combines the [43° inner ring inclination](https://science.nasa.gov/missions/hubble/nasas-hubble-space-telescope-establishes-accurate-new-distance-measurement-to-neighboring-galaxy/) with [Webb’s NIRCam view](https://science.nasa.gov/asset/webb/supernova-1987a-nircam-image/). The picture is 5.9 light-years wide: the sky scale stored in the release file makes it 7.5 arcseconds, at 163,000 light-years. [Webb’s page](https://science.nasa.gov/asset/webb/supernova-1987a-nircam-image/) says 10.8 arcseconds, 8.5 light-years. The ring decides: it spans 22% of the picture, so 1.68 arcseconds on the first scale and 2.42 on the second, and [Hubble measured 1.66](https://science.nasa.gov/missions/hubble/nasas-hubble-space-telescope-establishes-accurate-new-distance-measurement-to-neighboring-galaxy/). The outer rings share a model axis. Their depths, the individual knots and the internal shapes of the ejecta are illustrative. Credit goes to NASA, ESA, CSA, Mikako Matsuura (Cardiff University), Richard Arendt (NASA-GSFC, UMBC), Claes Fransson (Stockholm University) and Josefin Larsson (KTH). Alyssa Pagan (STScI) processed the image.

Their stills are `hh47.tif` and `sn1987a.png` in the `nasa-images` source. Each was encoded with `cwebp -q 95 INPUT -o public/pictures/nebulae/ID.webp`.
