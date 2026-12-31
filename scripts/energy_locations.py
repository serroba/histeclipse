"""Representative points for reporting areas missing from the 2024 outline layer."""
import hashlib
import json
from pathlib import Path
import sys

import shapefile
from shapely.geometry import Point, shape

SHA = '45bebe2aaf8bf42b9daf4428594925bcb11eabd32fe9dc6e0acf681438053eb5'
CODES = set('ASM BMU VGB CYM COK FLK PYF GIB HKG KIR MAC MDV MSR NRU ABW SXM BES NIU '
            'MNP BLM SHN AIA MAF SPM TON TCA TUV WLF WSM'.split())


def build(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != SHA:
        raise ValueError('Expected Natural Earth 1:10m map units 5.1.1')
    points = {}
    with shapefile.Reader(str(path)) as reader:
        for item in reader.iterShapeRecords():
            row = item.record
            if row.ISO_A3 not in CODES:
                continue
            area = shape(item.shape.__geo_interface__)
            point = Point(row.LABEL_X, row.LABEL_Y)
            # The Caribbean Netherlands label is offshore. Place it on Bonaire.
            if row.ISO_A3 == 'BES':
                point = max(area.geoms, key=lambda part: part.area).representative_point()
            lon, lat = round(point.x, 5), round(point.y, 5)
            if not area.contains(Point(lon, lat)) or row.ISO_A3 in points:
                raise ValueError(row.ISO_A3)
            points[row.ISO_A3] = dict(latitude=lat, longitude=lon)
    if points.keys() != CODES:
        raise ValueError(CODES - points.keys())
    dest = Path(__file__).resolve().parents[1] / 'src/features/energy/energyLocations.json'
    dest.write_text(json.dumps(points, sort_keys=True, indent=2) + '\n')


if __name__ == '__main__':
    build(Path(sys.argv[1]))
