/** HTML shared by the reading pages. The simulator and library work under a path too. */
import { escaped, link } from '../data/dataPage.ts';

export const SITE = 'https://histeclipse.limits.world/';

export function guidePage(
  path: string,
  name: string,
  description: string,
  body: string,
  article = true,
): string {
  const root = '../'.repeat(path.split('/').length - 1);
  const title = escaped(name + ' | histeclipse');
  const url = SITE + path;
  const search = path === 'library/' || path === 'references/';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${escaped(description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="${article ? 'article' : 'website'}">
<meta property="og:site_name" content="histeclipse">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${escaped(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}earth-and-sky.png">
<meta property="og:image:alt" content="Earth and sky through time, with a solar eclipse over a dark sky">
<meta name="twitter:card" content="summary_large_image">
<link rel="describedby" href="${root}llms.txt" type="text/plain">
<link rel="icon" href="${root}favicon.svg">
<link rel="stylesheet" href="${root}explore/guide.css">
<link rel="stylesheet" href="${root}explore/eclipses.css">
<link rel="stylesheet" href="${root}explore/library.css">
${search ? '<script defer src="../explore/search.js"></script>' : ''}
</head>
<body>
<header>
<a class="brand" href="${root}"><img src="${root}favicon.svg" width="30" height="30" alt="">histeclipse</a>
<nav aria-label="Field guide">${link(root + 'explore/', 'Field guide')}${link(root + 'library/', 'Library')}${link(root + 'references/', 'References')}</nav>
</header>
<main>${body}</main>
<footer>${link(root + 'eclipses/', 'Eclipse records')} · ${link(root + 'explore/', 'Explore Earth and sky')} · ${link(root + 'data/', 'Browse the data')}</footer>
</body>
</html>\n`;
}

export interface SearchEntry {
  title: string;
  path: string;
  group: string;
  terms?: string;
}

export function searchBox(references = false): string {
  const label = references ? 'Find a reference' : 'Search the library';
  const example = references ? 'Author, paper title, planet or DOI' : 'Topic, name, author or DOI';
  return `<div class="lookup" data-scope="${references ? 'references' : 'all'}" hidden>
 <label for="query">${label}</label><input id="query" type="search" placeholder="${example}" autocomplete="off">
 <p role="status"></p><ul></ul><button type="button" hidden>Show more results</button></div>`;
}
