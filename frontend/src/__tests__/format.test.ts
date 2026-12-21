import { describe, expect, it } from 'vitest';
import { cleanAltName, formatMonth, formatShortDate } from '../utils/format';

describe('formatMonth', () => {
  it('formats long and short month names', () => {
    expect(formatMonth('2026-09')).toBe('September 2026');
    expect(formatMonth('2026-01', true)).toBe('Jan 2026');
  });
});

describe('formatShortDate', () => {
  it('includes the weekday and time', () => {
    expect(formatShortDate('2026-10-03 19:00')).toBe('Sat 3 Oct 2026 · 19:00');
    expect(formatShortDate('2026-10-04')).toBe('Sun 4 Oct 2026');
  });
});

describe('cleanAltName', () => {
  it('drops the stray punctuation of older saved data', () => {
    expect(cleanAltName("Lady Nazca       '")).toBe('Lady Nazca');
    expect(cleanAltName('DIGGER (')).toBe('DIGGER');
    expect(cleanAltName('BLUE JASMINE . "')).toBe('BLUE JASMINE');
    expect(cleanAltName('97')).toBeUndefined();
  });

  it('keeps real endings', () => {
    for (const name of ['Mamma Mia!', "The Boys'", 'Carmen (1983)', 'Atlas (and His Friends)', "Pan's Labyrinth"]) {
      expect(cleanAltName(name)).toBe(name);
    }
  });
});
