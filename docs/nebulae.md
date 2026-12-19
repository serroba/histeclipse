# Nebulae in the Milky Way

Open **Explore → Space → Nebulae** or select a purple marker in the present-day Milky Way overview. The marker and its label both open that specific field. Zoom all the way out from a map visit, press Escape or use Back to return to the same view. Reduced motion skips the flight.

The map uses the right ascension, declination and approximate distance of each NASA image field linked below. It interprets the coordinates as J2000 equatorial directions and rotates them into the simulator’s Galactic frame relative to the Sun. The field is one point within a larger region. The marker size and the transition to the telescope view are illustrative. Labels move to avoid one another while the ends of the lines track the projected field positions.

Drag to orbit and scroll or pinch to zoom. **Side** looks across the line of sight. **Reset** restores the front angle and scale. **Cutaway** hides the half nearest the front camera, even as you rotate. **Telescope image** shows the published field in its original colours, recompressed for the web.

## What the model represents

The perspective models focus on selected structures. Image widths describe the photographs. The front view projects the published photograph onto the 3D structures and a diffuse volume of surrounding gas. We align Gum 31 with the Roman bubble, rotate the four pillars together to follow Webb’s view, and centre the Hubble view on Herschel 36. The framing and landmark alignment are approximate. As you orbit, the front projection gradually gives way to shading anchored to the model. The surrounding sky uses a blurred sample of the same telescope image for colour, with illustrative dust and stars fixed in space. This is an artistic extension of a single viewing direction. Cutaway removes the projected foreground dust and the near half of the model while keeping the distant sky. If the image fails to load, the model uses illustrative colours. Point density, hidden surfaces and the depths of gas and stars are illustrative. Do not use these views to measure depths.

- **Carina** focuses on [Gum 31 around NGC 3324](https://science.nasa.gov/missions/roman-space-telescope/nasas-roman-sees-stellar-melting-pot-in-carina-nebula-complex/). [Cappa et al.](https://doi.org/10.1051/0004-6361:20067028) report a neutral hydrogen shell of radius 10 ± 1.7 pc. We approximate the cavity with an irregular hollow shell around the cluster.
- **Pillars of Creation** uses the [NASA/STScI 3D print model](https://science.nasa.gov/asset/webb/pillars-of-creation-model-for-3d-printing/) by Leah Hustak and Ralf Crawford. The four tips follow the sculpture’s interpretation of the relative placement of 1A, 1B, 2 and 3.
- **Lagoon** follows the geometry proposed by [Damiani et al., figure 31](https://doi.org/10.1051/0004-6361/201730986). Near and far fragments around Herschel 36 represent gas moving towards and away from us. The gap to the background molecular cloud and the exact fragment outlines are schematic.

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
