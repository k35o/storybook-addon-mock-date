import { defineMain } from '@storybook/react-vite/node';

export default defineMain({
  stories: ['../*.stories.tsx'],
  addons: ['@storybook/addon-vitest'],
  framework: '@storybook/react-vite',
  core: { disableTelemetry: true },
});
