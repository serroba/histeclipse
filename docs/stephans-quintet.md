# Stephan’s Quintet in 3D

Open Stephan’s Quintet and choose **Zoom to it**. **From Earth** gives Webb’s
view. **Turn the group** and **From the side** move round it: NGC 7320, which
only looks as if it belongs, fades, and the five become four.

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
