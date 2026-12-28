import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it('runs the mobile component fixture without starting the viewer', async () => {
  vi.stubEnv('BASE_URL', undefined);
  const { default: components } = await import('../playwright.components.config');
  expect(components.webServer).toMatchObject({
    command: 'pnpm exec vite --config vite.components.config.ts',
    reuseExistingServer: false,
  });
  expect(components.use?.baseURL).toBe('http://127.0.0.1:4174');
  expect(components.projects?.map(({ name }) => name)).toEqual(['mobile']);
  const match = components.projects?.[0]?.testMatch;
  if (!(match instanceof RegExp)) throw new Error('Expected a component spec filter');
  expect('e2e/sheet.component.spec.ts').toMatch(match);
  expect('e2e/sheet.spec.ts').not.toMatch(match);
});

it('refuses to run component checks against a deployment', async () => {
  vi.stubEnv('BASE_URL', 'https://example.org');
  await expect(import('../playwright.components.config')).rejects.toThrow('Unset BASE_URL');
});
