/// <reference types="node" />
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import manifest from '../package.json';

// Use the actual format:check flags on a tiny project, with its own disposable cache.
it('checks changed content and changed options on a warm formatter cache (#2483)', () => {
  const [command, ...args] = manifest.scripts['format:check'].split(' ');
  expect(command).toBe('prettier');
  const cli = createRequire(import.meta.url).resolve('prettier/bin/prettier.cjs');
  const cwd = mkdtempSync(join(tmpdir(), 'histeclipse-format-'));
  const file = join(cwd, 'test.ts');
  const config = join(cwd, '.prettierrc.json');
  function check(status: number) {
    const result = spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' });
    expect(result.status, result.stderr).toBe(status);
    if (status === 1) expect(result.stderr).toContain('test.ts');
  }
  try {
    writeFileSync(join(cwd, 'package.json'), '{}\n');
    writeFileSync(config, '{ "singleQuote": true }\n');
    writeFileSync(file, "const name = 'Earth';\n");
    utimesSync(file, 1, 1);
    check(0);
    expect(existsSync(join(cwd, 'node_modules/.cache/prettier/.prettier-cache'))).toBe(true);

    // Replace the quotes without changing the size or timestamp.
    writeFileSync(file, 'const name = "Earth";\n');
    utimesSync(file, 1, 1);
    check(1);

    writeFileSync(config, '{ "singleQuote": false }\n');
    check(0);
    writeFileSync(config, '{ "singleQuote": true }\n');
    check(1);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
