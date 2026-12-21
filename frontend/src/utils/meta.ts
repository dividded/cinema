import { Movie } from '../types/movie';

const LANGUAGES: Readonly<Partial<Record<string, string>>> = {
  אוקראינית: 'Ukrainian', איטלקית: 'Italian', איסלנדית: 'Icelandic', אלבנית: 'Albanian', אמהרית: 'Amharic',
  אנגלית: 'English', אינדונזית: 'Indonesian', אסטונית: 'Estonian', בולגרית: 'Bulgarian', בוסנית: 'Bosnian',
  בנגלית: 'Bengali', גאורגית: 'Georgian', גיאורגית: 'Georgian', גרמנית: 'German', דנית: 'Danish',
  הולנדית: 'Dutch', הונגרית: 'Hungarian', הינדי: 'Hindi', הינדית: 'Hindi', וייטנאמית: 'Vietnamese',
  טורקית: 'Turkish', טמילית: 'Tamil', יוונית: 'Greek', יידיש: 'Yiddish', יפנית: 'Japanese',
  לטבית: 'Latvian', ליטאית: 'Lithuanian', מנדרינית: 'Mandarin', נורווגית: 'Norwegian', נפאלית: 'Nepali',
  סינית: 'Chinese', ספרדית: 'Spanish', סרבית: 'Serbian', עברית: 'Hebrew', ערבית: 'Arabic',
  פולנית: 'Polish', פורטוגזית: 'Portuguese', פינית: 'Finnish', פרסית: 'Persian', "צ'כית": 'Czech',
  צרפתית: 'French', קוריאנית: 'Korean', קטלאנית: 'Catalan', קנטונזית: 'Cantonese', קרואטית: 'Croatian',
  רומנית: 'Romanian', רוסית: 'Russian', שבדית: 'Swedish', שוודית: 'Swedish', תאית: 'Thai',
};
const MAX_LANGUAGES = 2;

/** The English name of a Hebrew language name, or the name itself. */
export const languageName = (name: string): string => LANGUAGES[name.trim().replace('׳', "'")] ?? name.trim();

/** "Hindi, Italian +1", or "" when unknown. */
export const formatLanguages = (languages: readonly string[] = []): string => {
  const names = [...new Set(languages.map(languageName))].filter(Boolean);
  const more = names.length - MAX_LANGUAGES;
  return `${names.slice(0, MAX_LANGUAGES).join(', ')}${more > 0 ? ` +${more}` : ''}`;
};

/** What follows the director on a card: runtime, languages, and English subtitles. */
export const movieFacts = (movie: Pick<Movie, 'durationMinutes' | 'languages' | 'subtitles'>): string[] => {
  const { durationMinutes = 0 } = movie;
  return [
    durationMinutes > 0 ? `${durationMinutes} min` : '',
    formatLanguages(movie.languages),
    // Hebrew subtitles are the norm, so only English ones are worth mentioning.
    movie.subtitles?.some((name) => languageName(name) === 'English') === true ? 'English subs' : '',
  ].filter(Boolean);
};
