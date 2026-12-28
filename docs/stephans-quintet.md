# Stephan’s Quintet in 3D

Open Stephan’s Quintet and choose **Zoom to it**. **From Earth** gives Webb’s
view. **Turn the group** and **From the side** move round it: NGC 7320, which
only looks as if it belongs, fades, and the five become four. **Go to NGC 7320**
flies to it, in 3D at its own distance, built from the same file.

The card also draws our line of sight from the side, to scale, with a dot for
each published distance. At that scale a galaxy is far smaller than a dot, so it
is a drawing and not a view of the map.

The model is built in the browser from one small image, fetched when the object
is opened. `uv run scripts/stephans_quintet.py <releases directory>` makes it
from `public/pictures/famous/stephans-quintet.webp`
([weic2208a](https://esawebb.org/images/weic2208a/), NASA, ESA, CSA, and STScI,
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). It takes about ten
seconds, needs no network and gives the same bytes each time. It writes:

| File                                  |  Bytes | Contents                                      |
| ------------------------------------- | -----: | --------------------------------------------- |
| `closeup-1.0.0/manifest.json`         |    225 | The release, as every provider release has it |
| `closeup-1.0.0/stephans-quintet.json` |  1,180 | Where each layer lay in the picture, credit   |
| `objects/<sha256>.webp`               | 94,988 | A layer for each galaxy, and one for the tail |

They are served by the
[Universe repository](https://github.com/serroba/histeclipse-universe), pinned
as `closeUps` in `src/data/scientificProviders.json`. If they cannot be
fetched, the flat picture stays.

## What is measured and what is not

- **Measured**: where each galaxy is on the sky, its colours and brightness,
  and the outlines the tilts of NGC 7318B and NGC 7319 come from.
- **Estimated**: which galaxy overlapping light belongs to, what lies behind
  NGC 7320 and NGC 7318A, how thick each galaxy is, and which side of NGC 7319
  is nearer.
- **Not known**: how far apart the four lie along our line of sight. Papers
  disagree on whether NGC 7318B is still behind the group or already in front,
  so the card offers both.
- **Not drawn in place**: NGC 7320 is several times nearer than the others. From
  beside the group it is far behind the camera, so it is a flat stand-in, seen
  only near our line of sight.

## Distances

The estimates in `src/features/milkyWay/quintetDistances.ts` are those NED lists
as independent of redshift, read on 2026-12-26
([Steer et al. 2017](https://doi.org/10.3847/1538-3881/153/1/37)). NED sometimes
answers 503: that is no answer, not an empty list.

- **[NGC 7320](https://ned.ipac.caltech.edu/cgi-bin/nDistance?name=NGC+7320)**: 19 estimates, 9.4 to 19.1 Mpc. The map uses their median,
  13.2 Mpc, give or take their standard deviation, 2.4. Many share the same
  observations, so they are not 19 independent measurements.
- **[NGC 7318A](https://ned.ipac.caltech.edu/cgi-bin/nDistance?name=NGC+7318A)**:
  four, 61.7 to 80.5 Mpc.
- **[NGC 7317](https://ned.ipac.caltech.edu/cgi-bin/nDistance?name=NGC+7317)**:
  four, 65 to 108 Mpc.
- **[NGC 7318B](https://ned.ipac.caltech.edu/cgi-bin/nDistance?name=NGC+7318B)**:
  one, 60 Mpc.
- **[NGC 7319](https://ned.ipac.caltech.edu/cgi-bin/nDistance?name=NGC+7319)**:
  seven. Three are 67.4 to 75.4 Mpc, and four, from two papers of 1984 and 1986,
  are 14.1 to 17.3 Mpc, beside NGC 7320. All seven go by the width of a hydrogen
  line. [Williams et al. (2002)](https://doi.org/10.1086/339839) find no hydrogen
  in the galaxy itself, only in clouds around it, and tell how the same gas gave
  papers of the 1970s different distances. So its seven are the least sure.

Where NED gives an error for the four, it is about a fifth of the distance or
more, too much to tell which is nearest. The map places the group by its redshift,
at about 95 Mpc.

NGC 7320's disc is tilted by 60°, from its outline in
[RC3](https://heasarc.gsfc.nasa.gov/w3browse/all/rc3.html). It is drawn thinner
than such galaxies are: Webb shows its stars one by one, and a thick disc would
smear each into a streak.
