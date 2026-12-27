# Reading the site's data

Everything the site draws comes from files you can fetch yourself, from any origin. This note shows how to find a dataset, read a table and turn an image back into numbers, with nothing but the files and a few lines of Python. The rule for how the files may change is [`data-contracts.md`](data-contracts.md).

## Finding a dataset

Open **Sources** on the globe and choose the book beside a layer. **Related datasets** links
to catalogue rows that cite the same sources. Use Back to return to the same view. The
catalogue also reports `coverage` where a file gives a region, date range or sampled years.

- [Independently published datasets](scientific-providers.md) have a versioned manifest at their own address. The [data page](https://histeclipse.limits.world/data/) lists both kinds of publication.
- [`/data/catalog.json`](https://histeclipse.limits.world/data/catalog.json) lists the files, size, sources, licence and reuse terms for each dataset hosted directly by Histeclipse (`reuse`: `open`, or `source` where you should get it from its maker).
- Each part names its `contract`: a JSON Schema under `/schemas/` that says what every field is, its type and range, and what it means.
- [`/schemas/changes.json`](https://histeclipse.limits.world/schemas/changes.json) records each change of shape. A file's `schemaVersion` rises only when a change could break a reader.

For `enso-ersst` and `enso-sst`, the local `index.json` describes the grid. The catalogue's `imageManifest` links to [Histeclipse Earth](https://serroba.github.io/histeclipse-earth/). Read the index named for the series and decade (for example, `enso-sst-1990`). Match the month to a row of `[YYYY-MM, bytes, sha256]`. The image is at `releases/objects/<sha256>.png` under the Earth site. The monthly filenames in the header identify the source frames. Local file counts exclude these external images.

For `ocean-currents`, follow the entry’s own `imageManifest`. Use `ocean-currents-surface-2010` or `ocean-currents-1500m-2010` for January 2010, for example. Resolve the month and PNG as above. The local header gives each depth’s velocity scale. Credit [Cheng Lijing and CODC](https://msdc.qdio.ac.cn/data/metadata-special-detail?id=1530625175370862593), link [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and describe your changes.

Credit the sources each file names.

## Citing

- **Data the site takes from others** (a temperature record, a fossil database, a reanalysis): cite its source. Each file names its sources, credit and licence, and the registry gives each source's full reference.
- **What the site computes or compiles** (the eclipse catalogues, the calendars, the lists of finds and routes): cite histeclipse, with the date you used it and the commit, which every page states in its `histeclipse-version` tag. The files of that commit stay at `https://github.com/serroba/histeclipse/tree/<commit>`. [`CITATION.cff`](../CITATION.cff) gives the reference; GitHub offers it as "Cite this repository".

## Linked, not bundled

Check redistribution rights before adding files. The existing IAP temperature maps remain in the viewer pending [clarification](scientific-providers.md#iap-redistribution-review). Their catalogue entry directs readers to the source. A source used only as a link is marked "Linked only, not bundled" in its `licence` in the registry ([`src/sources/sources.json`](../src/sources/sources.json)).

| Source                                                       | Why it is only linked                                                                                                                                                                                           | Linked from                       | What would change it                                                                     |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------------------- |
| [GEOMAGIA50](https://geomagia.gfz-potsdam.de/) (GFZ Potsdam) | It states no licence. It asks to be cited as GEOMAGIA50, with [Brown et al. 2015](https://doi.org/10.1186/s40623-015-0232-0) for its archaeological and volcanic data, and its disclaimer gives the data as-is. | The archaeomagnetism card (#1490) | An open licence, or GFZ's written permission, would let its sites be drawn on the globe. |

Two sources are bundled although their pages state no licence. The maintainer chose to use both with credit. histeclipse can't pass on rights to them, so ask their makers before you use the files elsewhere.

- **Roman mines:** the Oxford Roman Economy Project's [database](https://oxrep.site.ox.ac.uk/mines-database), in `roman-mines.json`, with the credit the project asks for (#2079).
- **What people take each year:** the [online data](https://boku.ac.at/wiso/isec/data-download) of [Krausmann et al. 2018](https://doi.org/10.1016/j.gloenvcha.2018.07.003) at BOKU University, Vienna, in `extraction/materials-taken.json`, rounded (#2080). To withdraw it, remove the file, its contract, and the `taken` curve in `src/data/haloCurves.ts` and `src/features/extraction/`.

## Reading a table

Many tables are kept as rows of values, without names, to keep the files small. The contract names each column, in order, as the `title` of each item of the row.

```python
import json
from urllib.request import urlopen

SITE = "https://histeclipse.limits.world/"


def fetch(path):
    with urlopen(SITE + path) as response:
        return json.load(response)


volcanoes = fetch("data/volcanoes.json")
contract = fetch("schemas/volcanoes.schema.json")
columns = [item["title"] for item in contract["properties"]["eruptions"]["items"]["items"]]
eruptions = [dict(zip(columns, row)) for row in volcanoes["eruptions"]]
print(columns)  # volcano, year, plusMinus, month, day, vei, confirmed, evidence
```

Where a column points into another list (`volcano`, a `study`, a `group`), its description in the contract says which.

Numbers kept as integers carry a `scale` beside them, whose description says what it multiplies and in what order the values come: with `scale` 100, the integer 5478 is 54.78°.

## Reading an image

Most of the data are PNG or lossless WebP images with numbers packed into their channels. WebP has no greyscale: where an index describes one channel, `L`, read any of the three. Every index of images says how, under `raster`:

- `images`: each kind of image it lists.
- `files`: how a kind's files are named.
- `grid`: where each pixel is.
- `channels`: what each byte of each channel stands for.

A byte `b` in a piece's `bytes` `[first, last]` stands for `from + (to - from) * (b - first) / (last - first)`. A `from` or `to` given as a name is the number with that name on the image's entry, or else on what holds the entry, or else on the index; a leading `-` negates it.

```python
import io
import json
from urllib.request import urlopen

import numpy as np
from PIL import Image

SITE = "https://histeclipse.limits.world/"


def fetch(path):
    with urlopen(SITE + path) as response:
        return response.read()


index = json.loads(fetch("data/paleotemp/index.json"))
kind = index["raster"]["images"][0]
frame = index["frames"][0]  # today; each frame names its file
pixels = np.asarray(Image.open(io.BytesIO(fetch("data/paleotemp/" + frame["file"]))).convert("L"))


def number(bound, *places):
    if not isinstance(bound, str):
        return bound
    name = bound.lstrip("-")
    value = next(place[name] for place in places if name in place)
    return -value if bound.startswith("-") else value


channel = kind["channels"][0]
values = np.full(pixels.shape, np.nan)
for piece in channel["pieces"]:
    first, last = piece["bytes"]
    low, high = number(piece["from"], frame, index), number(piece["to"], frame, index)
    inside = (pixels >= first) & (pixels <= last)
    values[inside] = low + (high - low) * (pixels[inside] - first) / (last - first)

grid = kind["grid"]  # row r at latitude north - r * step, column c at longitude west + c * step
row = round((grid["north"] - 51.5) / grid["step"])
column = round((-0.1 - grid["west"]) / grid["step"])
print(channel["holds"], values[row, column], channel["units"])  # London today, °C
```

An image with four channels gives `pixels` a last axis of R, G, B, A: take `pixels[..., 0]` for R. Where `noData` names a channel and bytes, those pixels hold no value.

The pipeline's own reader, `data-pipeline/src/histeclipse_pipeline/raster.py`, does the same for every kind of image the site serves, and its tests use it to read every one back.

## A whole example

[`examples/read_data.py`](../examples/read_data.py) does all of this in one short script: it reads the catalogue, counts the datasets open to reuse, reads a table of carbon dioxide from Antarctic ice by its contract's column names, and reads a map of measured warming at London by its index's description. It needs only `numpy` and `pillow`, and reads the site or a copy on disk (`--site path`). The repository's tests run it against the files and check its numbers against the pipeline's own reader.

## Making a dataset again

[`rebuild.md`](rebuild.md) lists, for each file, the command that writes it, the hosts it fetches from and whether that needs an account; or, for the few kept by hand, who keeps them. Only two commands need an account, both Copernicus's.

See [Health and population](climate-health.md) for heat exposure scenarios, periods and assumptions.

See [Water comparisons at a pinned location](climate-water.md) for coastal and inland scenario coverage and model assumptions.
