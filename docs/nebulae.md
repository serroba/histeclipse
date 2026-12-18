# Nebulae in the Milky Way

Open **Explore → Space → Nebulae** or select a purple marker in the present-day Milky Way overview. The marker and its label both open that specific field. Zoom all the way out from a map visit, press Escape or use Back to return to the same view. Reduced motion skips the flight.

The map uses the right ascension, declination and approximate distance of each NASA image field linked below. It interprets the coordinates as J2000 equatorial directions and rotates them into the simulator’s Galactic frame relative to the Sun. The field is one point within a larger region. The marker size and the transition to the telescope view are illustrative. Labels move to avoid one another while the ends of the lines track the projected field positions.

Drag to orbit, scroll or pinch to zoom, and use Reset for the view from Earth. **Telescope image** displays the original field in its published colours, recompressed for the web.

## What the model represents

Each image supplies projected positions and display colours. We sample the longer side at 640 pixels and place particles along each line of sight. A split shell suggests the cavity in Carina, folds separate the pillars, and a curved surface suggests the hollow in the Lagoon. Bright points scatter through a wider depth range. The initial orthographic projection aligns the model with the photo. The edges fade because the images cover only part of each region.

The depths are artistic choices. Brightness and colour cannot determine distance from a single image. The quoted widths refer to the published fields, not the whole nebulae. The model cannot measure physical separations or identify individual stars.

## Image credits and data

NASA release pages supply the descriptions, distances, image widths and credits. The simulator links each one from its panel. Original files and release pages are stored on muse under `~/histeclipse-cache/nebulae/raw`. Each local WebP was encoded with `cwebp -q 87` from the linked rendition. The SHA-256 values refer to the source files.

- [Roman · Carina Nebula Complex](https://science.nasa.gov/asset/roman/carina-nebula-complex/) — NASA, STScI, Caltech/IPAC. Processing by Joseph DePasquale and Alyssa Pagan (STScI), Robert Hurt (Caltech/IPAC), Dario Fadda (STScI) and Maxime Rizzo (NASA-GSFC). [carina.jpg](https://assets.science.nasa.gov/content/dam/science/missions/rst/releases/2026/12/STScI-01M9127D0NP9VQR3GVYXKY7AYM.jpg/jcr:content/renditions/2000x1244.jpg) `882e2b888da113860872c11b4288f847cccbf4153131c5bd8d65fe8743a6ef3a`
- [Webb · Pillars of Creation](https://science.nasa.gov/asset/webb/pillars-of-creation-nircam-image/) — NASA, ESA, CSA, STScI. Processing by Joseph DePasquale, Anton Koekemoer and Alyssa Pagan (STScI). [pillars.png](https://assets.science.nasa.gov/content/dam/science/missions/webb/science/2022/10/STScI-01GGF8H15VZ09MET9HFBRQX4S3.png/jcr:content/renditions/1155x2000.png) `c25e1d9fe6322eff13021f964349ba606947ab04dd86688cb30305a543f68cb7`
- [Hubble · Lagoon Nebula](https://science.nasa.gov/asset/hubble/lagoon-nebula-visible-light-view/) — NASA, ESA and STScI. [lagoon.png](https://assets.science.nasa.gov/content/dam/science/missions/hubble/releases/2018/04/STScI-01EVT0PETF5KP1TK3RZSCS2GYM.tif/jcr:content/renditions/1699x2000.png) `b38840a626ceab338730afaa0a5f6d16950409e64e0d7f438b0ccdfd6a86c02a`
