import { definePreview } from '@storybook/react-vite';
import mockDate from 'storybook-addon-mock-date';

// The same frozen instant for every story, so a clock that leaks out of one
// file reads the same in all the files after it.
export default definePreview({
  addons: [mockDate()],
  parameters: {
    mockingDate: '2024-01-01T00:00:00Z',
  },
});
