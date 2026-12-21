import { describe, it, expect } from 'vitest';
import { altNameFrom, yearFromDescription } from '../../utils/description';

describe('altNameFrom', () => {
  it.each([
    ["ליידי נסקה | Lady Nazca       'ליידי נסקה' הוא", 'Lady Nazca'],
    ['חופר | DIGGER (ארה"ב', 'DIGGER'],
    ['מטרופוליס | METROPOLIS (1927, גרמניה', 'METROPOLIS'],
    ['יסמין | BLUE JASMINE . "יסמין', 'BLUE JASMINE'],
    ["אמון מוחלטשם באנגלית:Total Trustבימוי:ג'יאלינג | 97 דקות | סינית", 'Total Trust'],
    ['x | 97 דקות | Total   Trust | סינית', 'Total Trust'],
    ['x | Mamma Mia! עוד', 'Mamma Mia!'],
    ['x | What? עוד', 'What?'],
    ['x | (500) Days of Summer', '(500) Days of Summer'],
    ['x | Paris, Texas', 'Paris, Texas'],
    ['x | Fellini 8½', 'Fellini 8½'],
    ["x | The Boys' עוד", "The Boys'"],
    ['x | Monsters, Inc.', 'Monsters, Inc.'],
    ['x | Suspiria (Remake) ', 'Suspiria (Remake)'],
  ])('reads "%s"', (description, altName) => {
    expect(altNameFrom(description)).toBe(altName);
  });

  it.each(['x | 97 דקות |', 'x | 97 | סינית', 'ללא קו מפריד'])('finds no title in "%s"', description => {
    expect(altNameFrom(description)).toBeUndefined();
  });
});

describe('yearFromDescription', () => {
  it.each([
    ['אלו חיים נפלאים (ארה"ב 1946) בימוי: פרנק קפרה', 1946],
    ['ג\'ומנג\'י | Jumanji (ארה"ב 1995) בימוי', 1995],
    ['בימוי: xגרמניה, הולנד 2023 | 97 דקות', 2023],
    ['סרט (צרפת/בלגיה, 2024) בימוי', 2024],
  ])('reads "%s"', (description, year) => {
    expect(yearFromDescription(description)).toBe(year);
  });

  it.each(['בצרפת 1940 פרצה מלחמה', 'סתיו 1996. אבנר', 'הוא נולד (ב-1968) בצרפת', 'צרפת, 1942. כיבוש'])(
    'ignores plot years in "%s"',
    description => {
      expect(yearFromDescription(description)).toBeUndefined();
    },
  );
});
