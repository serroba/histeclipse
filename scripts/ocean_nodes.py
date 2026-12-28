"""Run data-pipeline/.venv/bin/python scripts/ocean_nodes.py from the project root.

Sample the site's NOAA ETOPO1 shelf at the AR6 nodes. The shelf builder already
excludes negative elevations disconnected from the deep sea. Require strictly
negative heights here: a rounded zero is ambiguous. This conservative screen can
miss shallow water or seas behind straits narrower than the 0.1° shelf grid.
"""

import base64
import json
from pathlib import Path

import numpy as np
from PIL import Image

shelf = Path("public/data/shelf")
index = json.loads((shelf / "index.json").read_text())
heights = np.asarray(Image.open(shelf / index["file"]).convert("L"))
if heights.shape != (1801, 3601) or index["lowest"] != -200:
    raise ValueError("Expected the 0.1 degree ETOPO1 shelf band")
ocean = heights[::10, ::10] < -index["lowest"]
packed = base64.b64encode(np.packbits(ocean).tobytes()).decode()
Path("src/features/climateFutures/oceanNodes.json").write_text(json.dumps(packed) + "\n")
