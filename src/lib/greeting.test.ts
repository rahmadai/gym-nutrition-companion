import { describe, expect, it } from 'vitest';

import { greetingForHour, greetingName } from './greeting';

describe('greeting helpers', () => {
  it.each([
    [5, 'Good morning'],
    [11, 'Good morning'],
    [12, 'Good afternoon'],
    [17, 'Good afternoon'],
    [18, 'Good evening'],
    [4, 'Good evening'],
  ])('uses the user local hour %s for %s', (hour, expected) => {
    expect(greetingForHour(hour)).toBe(expected);
  });

  it('uses the first name from the Google profile', () => {
    expect(greetingName('Rahmad Kurniawan')).toBe('Rahmad');
    expect(greetingName('')).toBe('there');
    expect(greetingName(null)).toBe('there');
  });
});
