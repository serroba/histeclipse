/** Build each guide from the same catalogues and selections the simulator uses. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Plugin } from 'vite';

import { loadFamousEclipses } from './src/data/famousEclipses.ts';
import { LunarCatalog } from './src/data/lunarCatalog.ts';
import { SolarCatalog } from './src/data/solarCatalog.ts';
import { DeltaT } from './src/time/deltaT.ts';
import { eclipseGuide, SITE } from './src/explore/eclipseGuide.ts';

interface View {
  readonly id: string;
  readonly anchors: readonly { readonly view: string }[];
}

export async function guideFiles(root: string): Promise<Map<string, string>> {
  const read = (path: string): string => readFileSync(join(root, 'public/data', path), 'utf8');
  const fetchFile = (path: string): Promise<Response> => Promise.resolve(new Response(read(path)));
  const { passages } = JSON.parse(read('passages.json')) as { passages: View[] };
  const pages = await eclipseGuide(
    await loadFamousEclipses('famous-eclipses.json', fetchFile),
    new Map(passages.map(({ id, anchors }) => [id, anchors[0]?.view])),
    {
      solar: await SolarCatalog.load('solar/', fetchFile),
      lunar: await LunarCatalog.load('lunar/', fetchFile),
    },
    await DeltaT.load('delta-t.json', fetchFile),
  );
  const routes = ['', 'explore/', 'data/', ...pages.keys()];
  const files = new Map([...pages].map(([path, html]) => [path + 'index.html', html]));
  files.set(
    'sitemap.xml',
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...routes.map((path) => '  <url><loc>' + SITE + path + '</loc></url>'),
      '</urlset>\n',
    ].join('\n'),
  );
  return files;
}

export function fieldGuide(): Plugin {
  return {
    name: 'histeclipse-field-guide',
    configureServer(server) {
      let files: ReturnType<typeof guideFiles> | undefined;
      server.watcher.on('change', (path) => {
        if (path.startsWith(join(server.config.root, 'public/data/'))) files = undefined;
      });
      server.middlewares.use((request, response, next) => {
        const path = request.url?.split('?')[0]?.slice(1) ?? '';
        if (
          path !== 'sitemap.xml' &&
          !path.startsWith('eclipses/') &&
          !path.startsWith('science/')
        ) {
          next();
          return;
        }
        files ??= guideFiles(server.config.root);
        void files
          .then((pages) => {
            const body = pages.get(path.endsWith('/') ? path + 'index.html' : path);
            if (body === undefined) {
              next();
              return;
            }
            const type = path === 'sitemap.xml' ? 'application/xml' : 'text/html';
            response.setHeader('Content-Type', type + '; charset=utf-8');
            response.end(body);
          })
          .catch(next);
      });
    },
    async generateBundle() {
      for (const [fileName, source] of await guideFiles(process.cwd())) {
        this.emitFile({ type: 'asset', fileName, source });
      }
    },
  };
}
