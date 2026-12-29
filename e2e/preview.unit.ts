import { afterEach, expect, it, vi } from 'vitest';

const { build, preview } = vi.hoisted(() => ({ build: vi.fn(), preview: vi.fn() }));
vi.mock('vite', () => ({ build, preview }));

afterEach(() => {
  vi.resetAllMocks();
  vi.resetModules();
  vi.unstubAllEnvs();
});

it('builds the viewer before starting a strict preview on each invocation', async () => {
  vi.stubEnv('BASE_URL', undefined);
  const { default: config } = await import('../playwright.config');
  expect(config.webServer).toContainEqual(
    expect.objectContaining({
      command: expect.stringContaining('e2e/preview.ts') as string,
      reuseExistingServer: false,
      url: 'http://localhost:4173/',
    }),
  );
  await import('./preview');
  expect(build).toHaveBeenCalledWith({ build: { reportCompressedSize: false } });
  expect(preview).toHaveBeenCalledWith({ preview: { port: 4173, strictPort: true } });
  expect(build).toHaveBeenCalledBefore(preview);
});

it('never starts a preview after a failed build', async () => {
  build.mockRejectedValueOnce(new Error('broken build'));
  await expect(import('./preview')).rejects.toThrow('broken build');
  expect(preview).not.toHaveBeenCalled();
});

it('leaves a deployed site alone', async () => {
  vi.stubEnv('BASE_URL', 'https://example.org');
  const { default: config } = await import('../playwright.config');
  expect(config.webServer).toBeUndefined();
  expect(config.use?.baseURL).toBe('https://example.org');
});
