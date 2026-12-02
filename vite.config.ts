import { fmt, react } from '@k8o/oxc-config';
import reactPlugin from '@vitejs/plugin-react';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  fmt: {
    ...fmt,
    // The Storybook addon catalog requires `storybook-addon` to be the
    // first keyword in package.json, but oxfmt's sortPackageJson sorts
    // the keywords array alphabetically and breaks that contract.
    sortPackageJson: false,
    ignorePatterns: [
      'CHANGELOG.md',
      'dist/**',
      'storybook-static/**',
      '.changeset/**',
      'manager.js',
      'preview.js',
    ],
  },
  lint: {
    extends: [react],
    ignorePatterns: [
      'CHANGELOG.md',
      'dist/**',
      'storybook-static/**',
      '.changeset/**',
      'manager.js',
      'preview.js',
    ],
    options: {
      reportUnusedDisableDirectives: 'error',
    },
    settings: {
      react: { version: '19.2.1' },
    },
    overrides: [
      {
        files: ['**/*.stories.{ts,tsx}', '**/.storybook/**/*.{ts,tsx}'],
        rules: {
          'no-console': 'off',
          'typescript/strict-void-return': 'off',
          'typescript/no-floating-promises': 'off',
          'typescript/no-misused-promises': 'off',
          'typescript/no-non-null-assertion': 'off',
          'typescript/no-unsafe-assignment': 'off',
        },
      },
      {
        // The story fixtures read the clock during render on purpose: that
        // read is what the addon mocks.
        files: ['src/stories/**/*.tsx'],
        rules: {
          'react/purity': 'off',
        },
      },
    ],
  },
  staged: {
    '*.{js,ts,cjs,mjs,jsx,tsx,json,jsonc}': 'vp check --fix',
  },
  pack: {
    entry: ['src/index.ts', 'src/manager.ts', 'src/preview.ts'],
    format: 'esm',
    dts: true,
    platform: 'browser',
    external: [
      'react',
      'react/jsx-runtime',
      'react-dom',
      '@storybook/icons',
      '@sinonjs/fake-timers',
    ],
    clean: true,
  },
  plugins: [reactPlugin()],
});
