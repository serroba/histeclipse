/** Build before listening so a failed build can never serve yesterday's viewer. */
import { build, preview } from 'vite';

// Reuse Vite in this process. Only the normal build needs the per-file gzip report.
await build({ build: { reportCompressedSize: false } });
await preview({ preview: { port: 4173, strictPort: true } });
