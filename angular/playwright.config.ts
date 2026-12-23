import { defineConfig } from '@playwright/test';

const origin = process.env['TEST_ORIGIN'];
if (!origin || !/^https:\/\/127\.0\.0\.1:\d+$/.test(origin)) {
  throw new Error('Use tests/run.sh with an isolated loopback deployment.');
}

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: { baseURL: origin, ignoreHTTPSErrors: true, trace: 'off', screenshot: 'off' }
});
