# Three giant black holes, modelled

TON 618, Phoenix A and Holmberg 15A hold three of the heaviest black holes estimated. No telescope has shown any of them. Their close-ups go on in to a model in 3D, worked out from what papers measured. The story beside the view says what was seen and what is drawn for looks. No dialog opens, as at [M87](m87.md).

Pick one, choose **Zoom to it**, then **Zoom in to its black hole**, or keep zooming. The ruler stops at each stretch. The container's `data-heart` names the stretch, and `data-modelled` is there once the model hides what is far behind it.

| Black hole   | On the way in                         | Masses to try, billions of Suns | Gas falling in, Suns a year |
| ------------ | ------------------------------------- | ------------------------------: | --------------------------: |
| TON 618      | the fast gas it was weighed by        |                          66, 41 |              250, our sum † |
| Phoenix A    | two jets and their bubbles, then dust |                         18, 100 |                           5 |
| Holmberg 15A | the stars it was weighed by           |                        40, 21.6 |                  hardly any |

† From its brightness in [Shemmer et al. 2004](https://doi.org/10.1086/423607), if a tenth of the energy of what falls in comes out as light.

## What each part rests on

- **Masses.** Those on each card, the first drawn until another is picked. Phoenix A's are guesses: nobody has weighed it directly.
- **The dark middle.** 2√27 GM/c² across ([EHT 2019](https://doi.org/10.3847/2041-8213/ab0ec7)), for a black hole that does not spin. No one has measured how fast these spin.
- **Bent light.** The paths of light round a black hole that does not spin, as at Sagittarius A\* (`blackHole/rays.ts`).
- **The disc.** As hot at each distance as a thin disc is ([Laor & Davis 2011](https://doi.org/10.1111/j.1365-2966.2011.19310.x), equations 1–5), from three radii of the horizon outwards. TON 618's reaches 13,000 K at 66 billion Suns. Anything above about 8,000 K looks white or blue-white, not orange. The view is exposed for the disc, so that its streaks can be seen: a real one would dazzle.
- **No disc round Holmberg 15A.** X-ray telescopes find no point of light at its centre ([Russell et al. 2013](https://doi.org/10.1093/mnras/stt490)), so hardly any gas falls in. Gas that thin is thought to be hot and faint ([Yuan & Narayan 2014](https://doi.org/10.1146/annurev-astro-082812-141003)). Its haze would glow in radio waves, not in light.
- **TON 618's fast gas.** 10,500 km a second ([Shemmer et al. 2004](https://doi.org/10.1086/423607)). Its distance was never measured. 5.4 light-years is our sum from the rule [Bentz et al. 2013](https://doi.org/10.1088/0004-637X/767/2/149) found for fainter ones.
- **Phoenix A's jets and bubbles.** 10 to 20 kiloparsecs long in radio waves ([Akahori et al. 2020](https://doi.org/10.1093/pasj/psaa039)), where X-rays show hollows ([McDonald et al. 2019](https://doi.org/10.3847/1538-4357/ab464c)).
- **Phoenix A's dust.** X-rays from its centre are dimmed by gas and dust ([Ueda et al. 2013](https://doi.org/10.1088/0004-637X/778/1/33)). Where the dust lies is not known. How much gas falls in is from [Reefe et al. 2025](https://doi.org/10.3847/1538-4357/aded90). Whether it makes a thin disc is not settled.
- **Holmberg 15A's stars.** Its pull equals that of the stars inside 3.8 kiloparsecs ([Mehrgan et al. 2019](https://doi.org/10.3847/1538-4357/ab5856)).
- **Motion.** Clouds, stars and gas go round at the speed gravity gives them there. The corner says how much time a second stands for: it slows as the view closes in. In views wider than some 40 times the horizon's radius, the disc's streaks go slower than that, or they would flicker. Less motion, when the device asks for it, keeps all of it still.

**Drawn for looks:** how each is tilted, each cloud and star, the streaks in the discs, the shape of the dust, and how the jets look and move.

## Where it is made

`src/features/milkyWay/giants/`: the figures in `giants.ts`, the stretches and their words in `giantStretches.ts`, the picture in `giantShader.ts`. A black hole is billions of times smaller than its distance from us, finer than the GPU's numbers can place. `giantSight.ts` works the view out about the black hole itself, in double precision.
