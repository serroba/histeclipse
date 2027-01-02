# From the hot Big Bang to the observable universe

At the cosmic web scale, **Play the universe** starts a 40-second journey. **Big Bang** opens the first chapter paused. The corner of the scene names what was observed of each chapter as the story reaches it. Open it to see the picture and read about it. **Sources and credits** opens under it. Nothing covers the scene. In **Dark ages**, **First stars** and **Early galaxies** the corner tells of three galaxies Webb observed. From each, **Find in 3D** goes to its measured position in the sky and **Follow its light** [follows that light](cosmic-expansion.md) across the map from when it left. **Early galaxies** leads to the other two as well. **Webb galaxies** beside the map's clock goes straight to the farthest. In the far view **What Webb saw** opens the picture under the galaxy's name, with its credit and licence. It is open from the start on a wide screen. **Today** returns to the interactive globe at the observable-universe zoom stop. At the final stop, **Observations** beside the map's clock tells of a nearby galaxy group. The separate **What we observe** mode keeps the map clock and its light-cone filter.

## Observations along the way

Opening the corner pauses the timeline, and its picture loads then. Tap an image or use **Enlarge**, then scroll to inspect it. The archive link and credit stay available if the local copy fails. On a small screen the corner stands in the place of the clock until it is put away. Pick another chapter while it is open and it tells of that one. **Play** puts it away.

The browser’s Back and Escape go one step at a time. They put away what is open in the corner, then leave the story. From a galaxy or a survey visited in 3D, Back returns to the moment you left with the corner as it was. **Back to timeline** on the map’s clock returns to that moment too.

- **Big Bang** and **Oldest light** share the first light that reaches us. The Planck image gives later evidence of the hot beginning. In the equal-area Mollweide view, right ascension increases leftwards and north is up. With WebGL available, pick a direction by tap or arrow keys and open that part of the sky. The view uses the same equatorial temperature texture as the full-screen scene.
- **Dark ages** uses a spectrum from after that period. A bright hydrogen line provides a clue about [the ionisation of the gas](https://esawebb.org/news/weic2505/). **First stars** opens a later galaxy where [ALMA measured oxygen](https://www.eso.org/public/news/eso2507/), evidence of earlier stellar activity. Neither observation pictures the first star.
- **Cosmic web** shows [hydrogen emission between quasar hosts](https://doi.org/10.1038/s41550-024-02463-w). The Sloan Great Wall and Boötes Void are separate, closer structures to compare on the map. They have no assigned counterparts in the simulation.
- **Acceleration** lets you compare five host galaxies with and without a visible supernova. The viewer crops the top or bottom panel from the same column of Hubble’s contact sheet. The earlier [evidence for acceleration](https://doi.org/10.1086/300499) came from comparing distances and redshifts across a sample.
- **Pull back** visits the [Hubble Ultra Deep Field](https://esahubble.org/images/heic0406a/). Its marker stands for a whole direction at a representative distance. **Today** visits [Stephan’s Quintet](https://esawebb.org/images/weic2208a/), where one apparent member lies in front of the others. Both views use the existing map photographs and credits.

## Black hole winds

Open **Explore → Space → Black hole winds**, or **Compare black hole winds** in the Galaxy’s
**Black holes**. The view goes out to the whole Galaxy and draws the wind on it, with a dashed
line from the centre to the Sun to measure it against. Pick another galaxy in the corner to see
how far its wind would reach. Choose **Find Padma in 3D** to visit its host, then **Compare
winds** to return. The address bar records the selection.

Light from ionised oxygen traces winds in four other spiral galaxies
([Smethurst et al. 2021](https://doi.org/10.1093/mnras/stab2340)).
Table 1 gives the names, positions and redshifts of the four galaxies. Table 2
gives the maximum speeds and projected radii with uncertainties. A ring on the
Milky Way model marks the radius, and the band shows the quoted uncertainty.
Keck could not resolve the shape of each wind. The comparison uses the present-day
Milky Way as a scale even when opened from a view of the past.

## What the pictures mean

- The opening illustrates [the hot early universe](https://science.nasa.gov/universe/overview/). Space expands everywhere, as [NASA explains](https://science.nasa.gov/mission/webb/big-bang-q-and-a/). The first labelled epoch is the electroweak era. The timing of the earliest stages is schematic. The clock interpolates logarithmically in age up to 2.3 billion years. It then runs at a constant number of years per second up to the present and holds there for a ten-second pullback to the map. The acceleration stop uses the clock’s existing matter–Λ transition.

The early ruler compares the scale factor to last scattering, with its length compressed by an exponent of 0.204. At 283 million years, two markers take over. They stay a tenth of the simulation box apart in comoving coordinates. Their physical separation is 10 h⁻¹ Mpc × a, where a is the scale factor. Ticks count multiples of their original physical separation (about 3.1 million light-years) at the depth of the focus. The guided view draws the box 1 + 3a times the longer screen dimension. To keep the edge of the 3D sample out of view at early times, it adds 0.16 × (1 − smoothstep(0.01, 0.26, a)) to that factor. This compresses the growth while preserving the change in speed once the clock is linear. The particles can still fall together under gravity as these reference points separate. **Spacing** hides these guides.

- The oldest light is a view of the full-sky temperature map from **ESA/Planck and the Planck Collaboration**, [Planck 2018 SMICA, release 3](https://doi.org/10.26131/IRSA558). The [texture generator](../data-pipeline/src/histeclipse_pipeline/cmb_sky.py) uses Planck’s display map with obscured regions along the Galactic plane filled in, smoothed to 20 arcminutes. The camera looks out in different directions from one point. The map gives no depth information. The colours and contrast exaggerate small differences in temperature. **Temperature map** uses blue for cooler regions and red for warmer ones. Based on observations obtained with Planck, an ESA science mission with instruments and contributions directly funded by ESA Member States, NASA, and Canada. This research has made use of the NASA/IPAC Infrared Science Archive, which is funded by the National Aeronautics and Space Administration and operated by the California Institute of Technology.
- The web begins with a three-dimensional sample from an independent simulation. The transition from the microwave sky previews the first simulated frame until redshift 99. The simulated phases are random. No observed galaxy is identified with a simulated knot. The particles trace matter. Points of starlight added at high densities illustrate cosmic dawn. There is no gas cooling, radiative transfer, star formation or galaxy catalogue in this run.
- **Pull back** pauses at the start of the last ten seconds. Press **Play** to watch or drag the slider to retrace the zoom. The clock stays at 13.8 billion years. The gold dots remain 48.2 million light-years apart while the simulated region recedes. Its full width is about 482 million light-years. We match the scale of the simulation to the map at Earth's distance from the camera for comparison only. The simulation has no location in the catalogue.
- The camera eases into a logarithmic zoom and slows to a stop. Distance rings around Earth use the same perspective as the live map. The ring labels progress from 100 million to 30 billion light-years. The observable horizon is about 46.2 billion light-years away in every direction in the [Planck-based model](cosmic-expansion.md). **Spacing** controls the extra guides. The map's own rings stay visible. During the journey, DESI DR1 and the southern [6dF Galaxy Survey](https://doi.org/10.1111/j.1365-2966.2009.15338.x) each use their overview sample (one in 256 targets in each population). On returning to the interactive map, zooming in loads finer tiles again.
- The final view shows present-day model distances in the site's [observational map](https://serroba.github.io/histeclipse-universe/desi.html#acknowledgments), with the observable horizon and the existing DESI DR1, 6dF Galaxy Survey and HECATEv2 selection, coverage and credits. Our horizon limits what could have reached us. It says nothing about a physical edge to space.

## Exploring each chapter

Drag to turn, pinch or scroll to zoom. If the journey is playing, dragging or pinching holds the clock until the last pointer lifts. If you paused it, it stays paused. Wheel and keyboard navigation preserve playback. With the view focused, the arrow keys turn, + and − zoom and Home resets the view.

In **Big Bang**, the camera looks through a procedural volume. The shader samples a seeded density field along each ray to illustrate hot plasma expanding and cooling. In **Oldest light**, the same camera looks around the Planck sky. Tap to centre a direction. The sky and the simulated matter keep independent camera settings.

From **Dark ages** through **Acceleration**, the diffuse blue field shows the density of matter. The illustrative points of light fade in during **First stars**. Select a point to center the view on a simulated particle. The ring tracks that particle through time, including when you rewind. **Follow space** holds the framing in comoving coordinates. The gold marks stay the same distance apart on screen while matter moves under gravity and more intervals of the original physical length fit between the marks.

The renderer interpolates the same particles between snapshots and projects them in perspective. It fades the outer edge of the sample and matter far from the plane of focus to reveal filaments. The colour and glow of the points illustrate local density. A click favours dense matter near the pointer. Many particles can project to the same place. A selected point is a simulation tracer with no observed identity.

The pullback begins at the current magnification. The focus returns to the volume centre as the camera recedes. The interactive survey keeps its own orientation because the simulation has no sky coordinates. Drag to orbit, pinch or scroll to move along the pullback, or press Home to return to its start. If WebGL 2 is unavailable, the original opening and projected slice continue with the same clock and pullback. If the volume fails to load or the browser lacks `DecompressionStream`, the sky remains interactive and the projection takes over for the simulation.

## Reproducing the numerical data

Run `uv run scripts/cosmic_web.py` from the repository. The script pins the Python minor version and packages. The build uses the checked-in binary and needs no Python environment. The integration is Histeclipse's own, based on the following inputs.

1. [Planck 2018 results VI, Table 2, final column](https://doi.org/10.1051/0004-6361/201833910) supplies the flat ΛCDM parameters. [CAMB](https://camb.info/) by [Lewis, Challinor and Lasenby](https://doi.org/10.1086/309179) supplies the linear matter power spectrum at redshift 99. CAMB's linear σ₈ today was 0.81024, compared with Planck's 0.8102. The spectrum is sampled out to 12 h/Mpc. Only modes below the spherical mesh cutoff of 6.04 h/Mpc enter the initial field.
2. Draw Gaussian white noise with NumPy seed 1950, filter it with the amplitude of the spectrum and displace a regular lattice using the Zel’dovich approximation. The starting logarithmic growth rate is approximated by one. Evolve 192³ collisionless particles in a periodic comoving cube 100 h⁻¹ Mpc across. The background includes matter, radiation and Λ. The force treats matter as a single collisionless species.
3. Deposit mass on a 192³ mesh with cloud-in-cell weights. Solve Poisson's equation in Fourier space with zero mean mode, corrected assignment windows and a small-scale Gaussian taper. Interpolate the acceleration with the same weights. Leapfrog in comoving position and canonical momentum over 128 steps uniform in log scale factor. This educational run has limited volume and force resolution. The output is unsuitable for inferring cosmological parameters.
4. Check the mean mass density against unity to within 10⁻⁶ at every step. The rms density contrast grew from 0.0423 to 8.33. A projection of long-wavelength modes onto their initial values grew by a factor of 68.42. These are regression and sanity checks. They do not establish convergence at small scales.

### Binary format

`public/textures/web-density-v1.bin` is 3,969,088 bytes. Its SHA-256 is `0996a311ccd61158bdd213402915821547d0d782fe84ba9bdc0755aab07da781`. Floating-point and FFT differences across platforms may change the hash of a fresh run.

- A 64-byte NUL-padded header holds the signature `HISTWEB1` and the source registry keys `planck2018Cosmology` and `camb2000`, separated by NUL bytes. The following 626,688 bytes hold 17 row-major 192 × 192 unsigned byte images at a = 0.01 × 100^(i/16), i = 0 through 16. Each projects cells 84 through 107 on the third axis, a comoving thickness of 12.5 h⁻¹ Mpc. For log projected density L the byte value is rounded and clipped from 105 + 42 × (L − mean L) / max(0.07, std L). This stretches contrast separately for each image.
- The rest holds 17 groups of 49,152 little-endian 32-bit words. Each tracks the same particle, sampled without replacement with seed 1951 from an initially wider slab. The low 12 bits encode column, the next 12 row, both in units of 1/4096 of the box. The top byte fades particles through the two slab faces over two cells. This is a display sample. The density images include all particles.
- The renderer interpolates images, positions and weights in log scale factor, taking the shorter periodic displacement. The crop and false colours are editorial. [Cosmic expansion](cosmic-expansion.md) supplies the independent relation between age and scale factor.

### 3D particle tracks

`public/textures/web-volume-v2-{0,1}.bin` contains 17 snapshots in two zlib streams. The first file holds 10 snapshots (2,291,298 bytes compressed) and the second holds seven (2,664,296 bytes compressed). The files load on demand in the journey. The SHA-256 of all 17 reconstructed snapshots in order, excluding headers, is `a7e818e6987f476f7540b8c744c1046801b7cc8e0bd5931bd16cde7cbf1e838f`. The last 12 match the previous release byte for byte (`437785740bb1dc4b00d8aa016e387fc5146202010f3bb80a1d27aaa557b24cff`).

- After decompression each 64-byte header holds `HISTVOL2` and the same two source keys as the projection. The last byte is the zero-based file index.
- A uniform sample without replacement (seed 1952) selects 180,224 particles initially within 0.48 box lengths of the centre. This sampling radius is a rendering choice. It has no cosmological significance.
- Steps 0 through 128 at intervals of eight give 17 snapshots in the same particle order. In the first snapshot each little-endian 32-bit word holds the column, row and depth in successive 10-bit fields, each in units of 1/1024 of the box. The top two bits identify four density ranges from the nearest mesh cell, with thresholds of 1, 3 and 12 times the mean.
- Each subsequent snapshot stores four blocks of 180,224 bytes. The first three blocks are signed displacements in column, row and depth from the previous snapshot, wrapping modulo 1024. The fourth is the unsigned density class. The second file continues from the last snapshot in the first file. After reconstruction the shader interpolates positions along the shorter periodic displacement and blends density classes for display.

## Telescope observations and image rights

The three files in `public/pictures/webb/` are unchanged screen JPEGs from [ESA/Webb](https://esawebb.org/copyright/), used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Each picture links to the original and carries its credit on screen. Measured redshifts and rounded model ages use [Histeclipse Universe release 1.5.0](https://serroba.github.io/histeclipse-universe/releases/1.5.0/landmarks.json).

- [MoM-z14](https://esawebb.org/images/weic2603a/) (`weic2603a.jpg`) — NASA, ESA, CSA, STScI, R. Naidu (MIT), Image Processing: J. DePasquale (STScI). [Naidu et al.](https://doi.org/10.33232/001c.156033) measured redshift 14.44.
- [JADES-GS-z14-0](https://esawebb.org/images/jades4/) (`jades4.jpg`) — NASA, ESA, CSA, STScI, B. Robertson (UC Santa Cruz), B. Johnson (CfA), S. Tacchella (Cambridge), P. Cargile (CfA). The corner uses the later ALMA oxygen-line redshift 14.1793 from [Schouws et al.](https://doi.org/10.3847/1538-4357/adbf1b), linked from the corner and the landmark record.
- [JADES-GS-z13-1](https://esawebb.org/images/weic2505c/) (`weic2505c.jpg`) — ESA/Webb, NASA, CSA, STScI, J. Olmsted (STScI), S. Carniani (Scuola Normale Superiore), P. Jakobsen. The graphic labels the hydrogen line at z = 13.05. The landmark uses z = 13.01 from [Witstok et al.](https://doi.org/10.1038/s41586-025-08779-5) and what is told of it also links the [later preprint](https://arxiv.org/abs/2606.30787).

Two other unchanged screen JPEGs also carry [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) credits. The [ESO](https://www.eso.org/public/outreach/copyright/) and [ESA/Hubble](https://esahubble.org/copyright/) archive conditions apply.

- [Revealing a filament from the cosmic web](https://www.eso.org/public/images/potw2504a/) (`eso/potw2504a.jpg`) combines [MUSE measurements by Tornotti et al.](https://doi.org/10.1038/s41550-024-02463-w) with a Hubble field. The figure links the complete ESO and Hubble credit to the archive.
- [Host galaxies of distant supernovae](https://esahubble.org/images/opo0652a/) (`hubble/opo0652a.jpg`) — NASA, ESA, and A. Riess (STScI).
