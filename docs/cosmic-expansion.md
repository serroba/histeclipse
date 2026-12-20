# Cosmic expansion

Open **Explore → Space → Cosmic expansion**. Pick a distant galaxy or quasar and follow the light reaching us today. The observer marks our location in the model. Any other observer would have their own horizon centred on them.

## A journey from JADES-GS-z14-0

[Schouws and colleagues](https://doi.org/10.3847/1538-4357/adbf1b) measured a redshift of 14.1793. In the model, space has stretched by a factor of about 15 since that light left. The universe was about 290 million years old then. The source region was about 2.2 billion light-years from our location, and the light spent roughly 13.5 billion years travelling. Today the model puts that same region about 34 billion light-years away. We cannot see its present appearance.

The light always travels locally at the speed of light. Its distance from us can grow at first because the intervening space is expanding. Even while that happens, the light moves towards us relative to nearby matter. [Davis and Lineweaver](https://doi.org/10.1071/AS03040) illustrate the effect in their first figure.

## Two limits on our view

The **particle horizon** is the distance at a given cosmic age to the most distant region that could have sent us a signal since the start of this model. Its radius today is about 46 billion light-years. The universe may extend much farther.

The **cosmic microwave background** is light that last scattered when the universe became transparent, roughly 380,000 years after the Big Bang. [NASA’s explanation](https://science.nasa.gov/mission/webb/big-bang-q-and-a/) describes how this radiation fills the sky. The regions where the light reaching us today last scattered are now about 45 billion light-years away. The transition took time. The model represents it with a single redshift of 1089.8, which gives a starting age of about 372,000 years under the assumptions below.

## Reproducing the calculation

The [universe catalogue](https://serroba.github.io/histeclipse-universe/) supplies spectroscopic measurements and references. The [local expansion table](../src/astro/expansion-v1.json) supplies the history of the scale factor, cosmic age and conformal time. Run `python3 scripts/expansion.py --check` to verify the table. The [model tests](../src/astro/expansion.test.ts) check the interpolation and distances.

The model uses a spatially flat universe with a cosmological constant and cold dark matter. It takes H₀ = 67.66 km/s/Mpc and Ωm = 0.3111 from the last column of Table 2 in [Planck 2018 VI](https://doi.org/10.1051/0004-6361/201833910). It uses an effective radiation density parameter of 0.0000914, from photons at 2.7255 K ([Fixsen 2009](https://doi.org/10.1088/0004-637X/707/2/916)) and neutrinos at N_eff = 3.046 for h = 0.6766, and omits the transition of massive neutrinos from relativistic to nonrelativistic motion. The catalogue and the timeline use the same approximation.

The model tests compare the table with [Astropy’s Planck18 cosmology](https://docs.astropy.org/en/stable/api/astropy.cosmology.realizations.Planck18.html), which treats massive neutrinos separately. The model gives a particle horizon of 46.19 billion light-years today. The reference gives 46.20 billion. This comparison checks the approximation. It does not estimate the observational uncertainty.

With the scale factor `a` equal to 1 today and conformal time `η` measured from the start of the model, the distances below use billion years and billion light-years. In these units light travels one unit of distance per unit of time locally.

- The physical radius of the horizon at age `t` is `a(t) × η(t)`.
- The distance to a photon arriving today is `a(t) × (η(today) − η(t))` along its journey.
- A region at fixed comoving distance `χ` has physical separation `a(t) × χ`. For a measured cosmological redshift `z`, the scale factor at emission is `1 / (1 + z)`.

See [Hogg’s distance measures](https://doi.org/10.48550/arXiv.astro-ph/9905116) for the distance conventions. The calculation assumes smooth expansion on large scales. It omits local motions and gravitational redshifts, and does not stretch gravitationally bound objects. The rounded results depend on the model and the measured redshift. The display does not propagate their uncertainties.
