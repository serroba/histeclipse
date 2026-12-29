import { describe, expect, it } from 'vitest';

import {
  areaOf,
  codeStrings,
  isExcluded,
  jsonStrings,
  kindOf,
  pythonStrings,
  wordsOf,
} from './citeScan';
import { withoutDoiLinks } from './doiLinks';

describe('what the citation lint reads (#1643)', () => {
  it('Given a path, Then it is counted in the first area it belongs to', () => {
    expect(areaOf('src/features/snowball/view.test.ts')).toBe('src-tests');
    expect(areaOf('src/features/snowball/view.ts')).toBe('src');
    expect(areaOf('e2e/snowball.spec.ts')).toBe('e2e');
    expect(areaOf('public/data/humans/claims.json')).toBe('public-humans');
    expect(areaOf('public/data/volcano-details.json')).toBe('public-volcanoes');
    expect(areaOf('public/data/periods.json')).toBe('public');
    expect(areaOf('data-pipeline/src/histeclipse_pipeline/amoc.py')).toBe('data-pipeline');
    expect(areaOf('docs/rebuild.md')).toBe('docs');
    expect(areaOf('README.md')).toBe('docs');
    expect(areaOf('index.html')).toBe('other');
  });

  it('Given the exclusions, Then a folder leaves out what is under it and a file only itself', () => {
    const exclusions = ['public/skycultures/', 'src/sources/sources.json'];
    expect(isExcluded('public/skycultures/greek/description.md', exclusions)).toBe(true);
    expect(isExcluded('src/sources/sources.json', exclusions)).toBe(true);
    expect(isExcluded('src/sources/sources.json.bak', exclusions)).toBe(false);
    expect(isExcluded('public/skyculture.md', exclusions)).toBe(false);
  });

  it('Given a file, Then its kind comes from its extension, and lockfiles and pictures are not read', () => {
    expect(kindOf('src/a.ts')).toBe('code');
    expect(kindOf('src/a.d.ts')).toBeNull();
    expect(kindOf('public/data/a.json')).toBe('json');
    expect(kindOf('models.lock.json')).toBeNull();
    expect(kindOf('data-pipeline/a.py')).toBe('python');
    expect(kindOf('README.md')).toBe('text');
    expect(kindOf('public/a.png')).toBeNull();
    expect(kindOf('Makefile')).toBeNull();
  });

  it('Given code, Then its strings are read and its comments are not', () => {
    const code =
      "// Hoffman et al. say\nconst a = 'Allen & Etienne';\nconst b = `x ${a} Cox et al.`;";
    expect(codeStrings(code)).toEqual(['Allen & Etienne', 'x ', ' Cox et al.']);
  });

  it('Given code, Then a link’s label beside its DOI is not read, and one beside another link is', () => {
    const code = [
      "const a = { label: 'Kasen et al. 2017', href: 'https://doi.org/10.1038/nature24453' };",
      "const b = { label: 'Cox et al.', href: 'https://example.org' };",
      "const c = { note: 'Hoffman et al.', href: 'https://doi.org/10.1/x' };",
    ].join('\n');
    expect(codeStrings(code)).toEqual([
      'https://doi.org/10.1038/nature24453',
      'Cox et al.',
      'https://example.org',
      'Hoffman et al.',
      'https://doi.org/10.1/x',
    ]);
  });

  it('Given a test, Then a link it finds by its name is not read, and other names are', () => {
    const code = [
      "page.getByRole('link', { name: 'Lemen et al. 2012', exact: true });",
      "page.getByRole('button', { name: 'Cox et al.' });",
      "page.getByText('Hoffman et al.');",
    ].join('\n');
    expect(codeStrings(code)).toEqual(['link', 'button', 'Cox et al.', 'Hoffman et al.']);
  });

  it('Given JSON, Then a study named beside its DOI and a picture’s maker are not read', () => {
    const value = {
      claim: 'A jaw (Villmoare et al.)',
      source: { citation: 'Villmoare et al. 2015', doi: '10.1126/science.aaa1343' },
      other: { label: 'Cox et al.', url: 'https://doi.org/10.1/x', note: 'Hoffman et al.' },
      plain: { citation: 'Evans 2000' },
      picture: { artist: 'Art Sowls, U.S. Fish & Wildlife', by: 'Romano & Palombo' },
      list: ['Rooney et al.', 3, null],
    };
    expect(jsonStrings(value)).toEqual([
      'A jaw (Villmoare et al.)',
      '10.1126/science.aaa1343',
      'https://doi.org/10.1/x',
      'Hoffman et al.',
      'Evans 2000',
      'Romano & Palombo',
      'Rooney et al.',
    ]);
  });

  it('Given JSON with comments, Then it is read as text', () => {
    expect(wordsOf('json', '{ // Cox et al.\n "a": 1 }')).toEqual(['{ // Cox et al.\n "a": 1 }']);
    expect(wordsOf('json', '{"a": "Cox et al."}')).toEqual(['Cox et al.']);
  });

  it('Given Python, Then its strings are read, and its comments and docstrings are not', () => {
    const python = [
      'def f():',
      '    """Built from Hoffman et al. (2017)."""',
      '    # Allen & Etienne said so',
      "    credit = f'Cox et al. {year}'  # Rooney et al.",
      '    note = "it\'s #1 (Evans 2000)"',
      "    text = r'''Spans",
      "    lines'''.strip()",
      '    return ("a" \'b\')',
    ].join('\n');
    expect(pythonStrings(python)).toEqual([
      'Cox et al. ',
      "it's #1 (Evans 2000)",
      'Spans\n    lines',
      'ab',
    ]);
    // A docstring that ends the file, with no newline after it.
    expect(pythonStrings('x = 1\n"""Cox et al."""')).toEqual([]);
  });

  it('Given an f-string, Then its fields are code, not words (#1646)', () => {
    const python = [
      "NOTE = f\"Found by {cited('Moyle et al. (2016)', 'moyle2016')}, in {{braces}} {year:{width}}\"",
    ].join('\n');
    expect(pythonStrings(python)).toEqual(['Found by , in {braces} ']);
  });

  it('Given an f-string field naming a DOI, Then it reads as a DOI (#1725)', () => {
    const python = 'CREDIT = f"Sabatier and Evrard 2021, ESSD 13 (doi:{PAPER_DOI}); {year}"';
    expect(pythonStrings(python)).toEqual(['Sabatier and Evrard 2021, ESSD 13 (doi:10.0/field); ']);
  });

  it('Given literals side by side, Then they are read as the one string Python makes of them (#1646)', () => {
    const python = [
      'CREDIT = (',
      '    "IPCC AR6 Sea Level Projections (Garner et al. 2021, Zenodo, "',
      '    # the dataset',
      '    "doi:10.5281/zenodo.5914709), CC BY 4.0"',
      ')',
      'OTHER = "Kopp et al. 2023"',
      'PAIR = ["Huang et al. 2021", "doi:10.1175/JCLI-D-20-0166.1"]',
    ].join('\n');
    expect(pythonStrings(python)).toEqual([
      'IPCC AR6 Sea Level Projections (Garner et al. 2021, Zenodo, doi:10.5281/zenodo.5914709), CC BY 4.0',
      'Kopp et al. 2023',
      'Huang et al. 2021',
      'doi:10.1175/JCLI-D-20-0166.1',
    ]);
  });

  it('Given a study named beside its DOI in a Python call or dict, Then it is not read (#1646)', () => {
    const python = [
      'Series(',
      '    label="Caesar et al. 2018",',
      '    source=("Caesar et al. 2018, Nature 556, " "via Caesar et al. 2021"),',
      '    url="https://doi.org/10.1038/s41586-018-0006-5",',
      '    note="Calibrated (Rahmstorf et al. 2015)",',
      ')',
      'Series(label="Moat et al. 2026", url=RAPID_DOI)',
      '{"source": "Bova et al. 2021", "doi": "10.1038/s41586-020-03155-x"}',
      'Series(label="Cox et al. 2020", url="https://example.org")',
      'x = {"label": "Smith et al. 2014"}',
      'Reading(source="jakobsson2017", name="Jakobsson et al. 2017")',
      'Reading(source="NOAA", name="Levitus et al. 2012")',
    ].join('\n');
    // A note is not a study's name, so it is read even beside a DOI; so are the links.
    expect(pythonStrings(python)).toEqual([
      'https://doi.org/10.1038/s41586-018-0006-5',
      'Calibrated (Rahmstorf et al. 2015)',
      '10.1038/s41586-020-03155-x',
      'Cox et al. 2020',
      'https://example.org',
      'Smith et al. 2014',
      'NOAA',
      'Levitus et al. 2012',
    ]);
  });

  it('Given comments between two Python strings, Then only a pair with nothing else is one', () => {
    const python = [
      'a = ("Cox et al. "  # the first ## author',
      '',
      '     ########',
      '     "2020")',
      // As long a row between two statements once took longer than anyone would wait.
      `b = "Smith et al. 2014"  ${'#'.repeat(80)}`,
      '#'.repeat(80),
      'c = "Kopp et al. 2023"',
    ].join('\n');
    expect(pythonStrings(python)).toEqual([
      'Cox et al. 2020',
      'Smith et al. 2014',
      'Kopp et al. 2023',
    ]);
  });

  it('Given a link that only holds doi.org in its path, Then the study is not linked', () => {
    const url = 'https://example.org/doi.org/10.1/x';
    expect(pythonStrings(`Series(label="Cox et al. 2020", url="${url}")`)).toEqual([
      'Cox et al. 2020',
      url,
    ]);
    expect(wordsOf('json', JSON.stringify({ label: 'Cox et al. 2020', url }))).toContain(
      'Cox et al. 2020',
    );
  });

  it('Given Markdown, Then a study linked to doi.org is taken out, and other links stay', () => {
    expect(
      withoutDoiLinks(
        'See [Allen & Etienne 2008](https://doi.org/10.1038/ngeo355), [Cox et al.](https://example.org) and [B](https://doi.org/10.1016/0012-821X(78)90089-9).',
      ),
    ).toBe('See  , [Cox et al.](https://example.org) and  .');
    expect(wordsOf('text', 'Hoffman et al.')).toEqual(['Hoffman et al.']);
  });
});
