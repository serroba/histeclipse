/**
 * The data catalogue, written with the site (#1317): `data/catalog.json` lists every dataset under
 * `public/data`, from the files as they are at build time (`src/data/servedCatalog.ts`). The dev
 * server answers the same address, so the catalogue is never a file to keep by hand.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import type { Plugin } from 'vite';

import { DATA_PAGE_CSS, dataPage, type PageSource } from './src/data/dataPage.ts';

import {
  catalogueLinks,
  catalogueOf,
  type Catalogue,
  type ContractRef,
  type ServedFile,
} from './src/data/servedCatalog.ts';

const LINKS = 'virtual:catalogue-links';
const ADDRESS = 'data/catalog.json';

/** Every file under `folder`, by its path from there. */
function filesUnder(folder: string, prefix = ''): ServedFile[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry): ServedFile[] => {
    const path = join(folder, entry.name);
    const name = `${prefix}${entry.name}`;
    if (entry.isDirectory()) return filesUnder(path, `${name}/`);
    return [{ path: name, bytes: statSync(path).size }];
  });
}

interface ContractList {
  /** A set in chunks names a pattern and a sample of its files, not `files`. */
  readonly contracts: readonly { readonly schema: string; readonly files?: readonly string[] }[];
}

/** Each served file's contract, from the list the site publishes (`public/schemas/index.json`). */
function publishedContracts(root: string): Map<string, ContractRef> {
  const folder = join(root, 'public', 'schemas');
  const list = JSON.parse(readFileSync(join(folder, 'index.json'), 'utf8')) as ContractList;
  return new Map(
    list.contracts.flatMap(({ schema, files = [] }) => {
      const { title, description } = JSON.parse(readFileSync(join(folder, schema), 'utf8')) as {
        readonly title: string;
        readonly description: string;
      };
      const ref: ContractRef = { address: `schemas/${schema}`, title, description };
      return files.map((file) => [file, ref] as const);
    }),
  );
}

/** The catalogue of the data under `root`'s `public/data`, as it is now. */
export function servedCatalogue(root: string): Catalogue {
  const data = join(root, 'public', 'data');
  return catalogueOf(
    filesUnder(data),
    (path) => JSON.parse(readFileSync(join(data, path), 'utf8')) as unknown,
    publishedContracts(root),
  );
}

/** The registry of sources, by id: the names and addresses the data page links. */
function registry(root: string): Record<string, PageSource> {
  return JSON.parse(readFileSync(join(root, 'src', 'sources', 'sources.json'), 'utf8')) as Record<
    string,
    PageSource
  >;
}

/** The data page (#1368), from the catalogue as it is now. */
export function servedDataPage(root: string): string {
  return dataPage(servedCatalogue(root), registry(root));
}

/** Serve the catalogue and the data page in development, and write both into the build. */
export function catalogue(): Plugin {
  return {
    name: 'histeclipse-catalogue',
    resolveId(id) {
      return id === LINKS ? '\0' + LINKS : null;
    },
    load(id) {
      if (id !== '\0' + LINKS) return null;
      const links = catalogueLinks(servedCatalogue(process.cwd()));
      return `export default ${JSON.stringify(links)};`;
    },
    configureServer(server) {
      server.middlewares.use(`/${ADDRESS}`, (_request, response) => {
        response.setHeader('Content-Type', 'application/json; charset=utf-8');
        response.end(JSON.stringify(servedCatalogue(server.config.root)));
      });
      server.middlewares.use('/data/data.css', (_request, response) => {
        response.setHeader('Content-Type', 'text/css; charset=utf-8');
        response.end(DATA_PAGE_CSS);
      });
      server.middlewares.use((request, response, next) => {
        // Match Pages directory indexes even when a shared link carries tracking parameters.
        const path = request.url?.split('?')[0];
        if (path === '/explore/') request.url = '/explore/index.html';
        if (path !== '/data/' && path !== '/data/index.html') {
          next();
          return;
        }
        response.setHeader('Content-Type', 'text/html; charset=utf-8');
        response.end(servedDataPage(server.config.root));
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: ADDRESS,
        source: JSON.stringify(servedCatalogue(process.cwd())),
      });
      this.emitFile({
        type: 'asset',
        fileName: 'data/index.html',
        source: servedDataPage(process.cwd()),
      });
      this.emitFile({ type: 'asset', fileName: 'data/data.css', source: DATA_PAGE_CSS });
    },
  };
}
