/** What can be read out of a movie's free-text description. */

const HEBREW = /[\u0590-\u05FF]/;
const LATIN = /\p{Script=Latin}/u;
/** Longer than this is English prose, not a title. */
const MAX_TITLE_LENGTH = 100;

const count = (text: string, chars: RegExp): number => text.split(chars).length - 1;

/** Whether the closing quote or bracket ending `text` has nothing to close. */
function endsUnbalanced(text: string): boolean {
  const last = text.slice(-1);
  if (last === ')') return count(text, /\)/) > count(text, /\(/);
  if (last === ']') return count(text, /\]/) > count(text, /\[/);
  // A plural possessive ("The Boys'") is not a stray quote.
  if (/['’]/.test(last)) return count(text, /['’‘]/) % 2 === 1 && !/s['’]$/.test(text);
  if (/["“”״]/.test(last)) return count(text, /["“”״]/) % 2 === 1;
  return false;
}

/** Collapses whitespace and drops stray punctuation, quotes and brackets around a title. */
function cleanTitle(raw: string): string {
  let title = raw.replace(/\s+/g, ' ').replace(/^(?:[-–—:,)\]]|\.(?= )| )+/, '');
  for (;;) {
    let next = title.replace(/(?:[\s([{<,;:\-–—/\\*+=_~]|\s[.!?"'’”])+$/, '');
    if (endsUnbalanced(next)) next = next.slice(0, -1);
    // An opening bracket that is never closed ("DIGGER (1927").
    const open = next.lastIndexOf('(');
    if (open > next.lastIndexOf(')')) next = next.slice(0, open);
    if (next === title) return title;
    title = next;
  }
}

/**
 * The English (or other Latin-script) name: after "שם באנגלית:", or in "… | English Name עברית …"
 * where it may not be the first "|" segment.
 */
export function altNameFrom(description: string): string | undefined {
  const [, ...segments] = description.split('|');
  const labelled = /שם באנגלית:([^|]*)/.exec(description)?.[1];
  for (const segment of labelled === undefined ? segments : [labelled, ...segments]) {
    const hebrewAt = segment.search(HEBREW);
    const title = cleanTitle(hebrewAt === -1 ? segment : segment.slice(0, hebrewAt));
    if (LATIN.test(title) && title.length <= MAX_TITLE_LENGTH) return title;
  }
  return undefined;
}

const COUNTRY = `(?:${[
  'ארה["״]ב', 'ארצות הברית', 'בריטניה', 'אנגליה', 'צרפת', 'ישראל', 'איטליה', 'גרמניה', 'ספרד', 'יפן',
  '(?:דרום )?קוריאה', 'סין', 'הונג קונג', 'טייוואן', 'הודו', 'איראן', 'טורקיה', 'רוסיה', 'ברית המועצות',
  'פולין', "צ'כיה", "צ'כוסלובקיה", 'הונגריה', 'רומניה', 'בולגריה', 'יוון', 'שוו?דיה', 'נורו?בגיה', 'דנמרק',
  'פינלנד', 'איסלנד', 'הולנד', 'בלגיה', 'שוו?ייץ', 'שוויץ', 'אוסטריה', 'אירלנד', 'פורטוגל', 'קנדה',
  'אוסטרליה', 'ניו זילנד', 'מקסיקו', 'ברזיל', 'ארגנטינה', "צ'ילה", 'קולומביה', 'מצרים', 'לבנון', 'מרוקו',
  'תוניסיה', "אלג'יר(?:יה)?", 'לטביה', 'ליטא', 'אסטוניה', 'אוקראינה', 'גאורגיה', 'סרביה', 'קרואטיה',
  'לוקסמבורג', 'יוגוסלביה',
].join('|')})`;
const COUNTRIES = `(?<![\\u0590-\\u05FF])${COUNTRY}(?:\\s*[,/–-]\\s*ו?${COUNTRY})*\\s*[,/]?\\s*`;
const YEAR = '((?:19|20)\\d{2})';
/** "(ארה״ב 1946)", or "גרמניה, הולנד 2023 |". A year anywhere else is probably part of the plot. */
const COUNTRY_YEAR = new RegExp(`\\(\\s*${COUNTRIES}${YEAR}\\s*\\)|${COUNTRIES}${YEAR}(?=\\s*\\|)`);
/** The credits sit at the top of a description. */
const CREDITS_LENGTH = 400;

export function yearFromDescription(description: string): number | undefined {
  const match = COUNTRY_YEAR.exec(description.slice(0, CREDITS_LENGTH));
  const year = match?.[1] ?? match?.[2];
  return year === undefined ? undefined : parseInt(year, 10);
}
