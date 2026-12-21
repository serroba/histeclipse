/** @typedef {import('../../src/explore/guidePage').SearchEntry} SearchEntry */

/** @param {string} text */
function fold(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

/**
 * @param {unknown} entry
 * @returns {entry is SearchEntry}
 */
function isEntry(entry) {
  return (
    typeof entry === 'object' &&
    entry !== null &&
    'title' in entry &&
    typeof entry.title === 'string' &&
    'group' in entry &&
    typeof entry.group === 'string' &&
    'path' in entry &&
    typeof entry.path === 'string'
  );
}

/** @param {boolean} references */
async function entries(references) {
  const response = await fetch('../library/search.json');
  if (!response.ok) throw new Error('Search index unavailable');
  /** @type {unknown} */
  const data = await response.json();
  if (!Array.isArray(data) || !data.every(isEntry)) throw new Error('Invalid search index');
  return data
    .filter((entry) =>
      references
        ? entry.path.startsWith('references/') || entry.group === 'Eclipse source'
        : entry.group !== 'Eclipse source',
    )
    .map((entry) => ({ ...entry, terms: fold([entry.title, entry.group, entry.terms].join(' ')) }));
}

/** @param {HTMLElement} box */
function enableSearch(box) {
  const input = box.querySelector('input');
  const status = box.querySelector('p');
  const results = box.querySelector('ul');
  const more = box.querySelector('button');
  if (!input || !status || !results || !more) return;
  box.hidden = false;
  /** @type {ReturnType<typeof entries> | undefined} */
  let index;
  /** @type {SearchEntry[]} */
  let matches = [];

  function showMore() {
    if (!results || !more) return;
    const start = results.childElementCount;
    for (const entry of matches.slice(start, start + 12)) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = '../' + entry.path;
      link.textContent = entry.title;
      const label = document.createElement('span');
      label.textContent = entry.group;
      item.append(link, label);
      results.append(item);
    }
    more.hidden = results.childElementCount >= matches.length;
  }

  async function search() {
    if (!input || !results || !status || !more) return;
    const query = fold(input.value);
    results.replaceChildren();
    more.hidden = true;
    status.textContent = '';
    if (!query) return;
    status.textContent = 'Searching…';
    try {
      index ??= entries(box.dataset['scope'] === 'references');
      const data = await index;
      if (fold(input.value) !== query) return;
      const words = query.split(/\s+/);
      matches = data.filter((entry) => words.every((word) => entry.terms.includes(word)));
      matches.sort(
        (a, b) => Number(fold(b.title).includes(query)) - Number(fold(a.title).includes(query)),
      );
      status.textContent = matches.length === 1 ? '1 result' : String(matches.length) + ' results';
      showMore();
    } catch {
      index = undefined;
      if (fold(input.value) === query)
        status.textContent = 'Search is unavailable. Browse the lists below.';
    }
  }

  more.addEventListener('click', showMore);
  input.addEventListener('input', () => {
    void search();
  });
  if (input.value) void search();
}

document.querySelectorAll('.lookup').forEach((box) => {
  if (box instanceof HTMLElement) enableSearch(box);
});
