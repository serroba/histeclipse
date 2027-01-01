# The way in to Omega Centauri

Omega Centauri is a cluster of stars in the Milky Way, and teams disagree on whether a black hole of thousands of Suns is at its centre. The camera flies from the Galaxy into the cluster, among its stars, to the seven at the centre that move too fast. No dialog opens: as with [M87](m87.md), the story is told beside the view.

Choose **Black holes** in the Galaxy, then **Omega Centauri**. **Go in**, or keep zooming. The ruler stops at **Star cluster**, **In the crowd** and **Fast stars**. The container's `data-cluster` names the stretch, and `data-cluster-stars` how many stars are drawn.

## What is measured, and what is not

| What                                           | How it is known                                                                                                                                                                                          |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Each star's place, motion, light and colour    | Measured by Hubble: [oMEGACat II, Häberle et al. 2024](https://doi.org/10.3847/1538-4357/ad47f5). 760 motions, mainly of the brightest, are Gaia's                                                       |
| How far each star is in front or behind        | Not measured. Drawn from a round model whose stars thin out as they do on the sky                                                                                                                        |
| The seven fast stars, their places and motions | Measured by Hubble over 20 years: [Häberle et al. 2024, Nature](https://doi.org/10.1038/s41586-024-07511-z), Extended Data Table 1. How deep each lies is not known: all are drawn level with the centre |
| Their paths                                    | Drawn straight, as nobody has measured a bend. The same years pass over and over, as few as keep that fair                                                                                               |
| How bright the stars look                      | Ours: the closer in, the longer the exposure, or the crowd would be dark                                                                                                                                 |

The file holds 54,951 stars: those brighter than magnitude 18.5 within 265″ of the centre, and fainter ones too within 20″. So the ball on screen is the middle of the cluster, not all of it. The [publisher's notes](https://github.com/serroba/histeclipse-universe#the-stars-of-omega-centauri) say how they were picked.

"Over a thousand stars next door" is counted from that file: 1,179 are within 1.7 light-years of the centre, with the modelled depths.

## The masses

Every published mass in `omegaCentauri.ts` is a button, none chosen, and the papers that find no black hole are among them. The one picked draws a circle: a black hole that heavy could hold a star as fast as A anywhere inside it. It is the rule of the paper's Methods, v² = 62² + 2GM/r, with its escape speed from the cluster alone of 62 km/s and A's 113 km/s. The speeds towards us are not known, so a star might have to be nearer still.

The circles are drawn round the place where the paper finds that the lightest black hole, 8,200 Suns, would do. A test checks that A and C are then just within its reach.

## Time

The stars' real motions are far too slow to see. Years pass by the hundred each second, more of them the wider the view, and the view says how many (`cluster/clusterClock.ts`). For a reader who asks for less motion, the stars stand still where they were measured.
