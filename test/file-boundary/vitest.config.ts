import { fileURLToPath } from 'node:url';

import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import reactPlugin from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

const resolve = (path: string): string =>
  fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  root: resolve('.'),
  plugins: [
    reactPlugin(),
    storybookTest({ configDir: resolve('./.storybook') }),
  ],
  optimizeDeps: {
    include: ['@sinonjs/fake-timers'],
  },
  test: {
    // One page runs every file, so whatever a file leaves behind reaches the
    // next one.
    isolate: false,
    maxWorkers: 1,
    setupFiles: ['./setup.ts'],
    browser: {
      enabled: true,
      provider: playwright(),
      headless: true,
      screenshotFailures: false,
      instances: [{ browser: 'chromium' }],
    },
  },
});
