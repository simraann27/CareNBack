import { defineConfig } from '@playwright/test';
const env = {
  VITE_SUPABASE_URL: 'https://fixture.supabase.invalid',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'fixture-only',
  VITE_VENDOR_SITE_URL: 'http://127.0.0.1:5273',
  VITE_CLIENT_SITE_URL: 'http://127.0.0.1:5271',
};
export default defineConfig({
  workers: 1,
  timeout: 60000,
  expect: { timeout: 12000 },
  use: {
    headless: true,
    actionTimeout: 10000,
    channel: process.env.PW_CHANNEL || 'chrome',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  },
  webServer: ['frontend', 'admin', 'frontend'].map((app, i) => ({
    command:
      'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port ' + (5271 + i) + ' --strictPort' + (i === 2 ? ' --mode vendor' : ''),
    cwd: '../../' + app,
    env,
    url: 'http://127.0.0.1:' + (5271 + i),
    timeout: 25000,
    stdout: 'pipe',
  })),
});
