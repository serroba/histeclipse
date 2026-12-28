import { defineConfig } from '@playwright/test';
import base, { componentServer } from './playwright.config';

if (process.env['BASE_URL'] !== undefined) {
  throw new Error('Unset BASE_URL to run component tests on localhost.');
}

// The sheet is a touch test. A desktop-only run would skip every assertion.
const mobile = base.projects?.find((project) => project.name === 'mobile');
if (!mobile) throw new Error('Component tests need the mobile project.');

export default defineConfig({
  ...base,
  projects: [{ ...mobile, testMatch: /\.component\.spec\.ts$/ }],
  use: { ...base.use, baseURL: new URL(componentServer.url).origin },
  webServer: componentServer,
});
