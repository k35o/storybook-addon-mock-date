import { buildArgsParam } from 'storybook/internal/router';
import { describe, expect, it } from 'vitest';

import { formatForInput, parseInputValue } from './datetime-local';

describe('parseInputValue', () => {
  it('turns a picked date into a global that Storybook keeps in the URL', () => {
    const mockingDate = parseInputValue('2024-02-29T12:00');

    expect(buildArgsParam(undefined, { mockingDate })).toMatch(
      /^mockingDate:\d+$/u,
    );
  });

  it('round-trips through the datetime-local input', () => {
    expect(formatForInput(parseInputValue('2024-02-29T12:00'))).toBe(
      '2024-02-29T12:00',
    );
  });

  it('rejects a value that is not a date', () => {
    expect(parseInputValue('2024-02-30T25:00')).toBeUndefined();
  });
});
