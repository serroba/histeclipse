"""Build historical comparison inputs from the licensed Mendeley v2 deposit."""
from pathlib import Path
import csv
import hashlib
import sys
from xml.etree import ElementTree as ET
from zipfile import ZipFile

BOOK = Path(sys.argv[1])
HASH = '9daf51573c01120fc1febad8f5bde7db23fdc1b478b23f1e56fe43e55a63870c'
OUT = Path(__file__).resolve().parents[1] / 'public/downloads/comparison/industry.csv'


def observations(book, sheet, area, population, rate):
    xml = ET.fromstring(book.read('xl/worksheets/sheet%d.xml' % sheet))
    for row in xml.findall('.//{*}row'):
        fields = {c.get('r').rstrip('0123456789'): v.text for c in row.findall('{*}c')
                  if c.get('t', 'n') == 'n' and (v := c.find('{*}v')) is not None}
        if not fields.get('A', '').isdigit():
            continue
        year = int(fields['A'])
        if not 1800 <= year <= (1969 if area == 'SE' else 1914):
            continue
        total, people = float(fields['K']), float(fields[population])
        # Check the cached workbook total against reported components only.
        components = sum(float(fields[k]) for k in 'BCDEFGHIJ' if k in fields)
        if abs(components - total) > 1e-6 or abs(total * 1e6 / people - float(fields[rate])) > 1e-6:
            raise ValueError((sheet, year))
        yield [area, year, round(people, 3), round(total, 6),
               *(round(float(fields[k]), 6) if k in fields else '' for k in 'BCDF')]


if hashlib.sha256(BOOK.read_bytes()).hexdigest() != HASH:
    raise ValueError('Expected Energy use and EMCI.xlsx from version 2')
with ZipFile(BOOK) as workbook:
    records = []
    for args in [(9, 'EW', 'M', 'N'), (2, 'SE', 'W', 'X')]:
        rows = list(observations(workbook, *args))
        if [r[1] for r in rows] != list(range(1800, 1970 if args[1] == 'SE' else 1915)):
            raise ValueError('Unexpected observation window')
        records.extend(rows)
with OUT.open('w', encoding='utf-8', newline='') as stream:
    writer = csv.writer(stream, lineterminator='\n')
    writer.writerow(['area', 'year', 'population', 'total_PJ', 'food_PJ',
                     'draught_feed_PJ', 'fuelwood_CRW_PJ', 'coal_PJ'])
    writer.writerows(records)
