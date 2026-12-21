import { Movie, Screening } from '../models/Movie';
import { createLogger } from '../utils/Logger';
import { altNameFrom, yearFromDescription } from '../utils/description';
import { MoviesByTitle, addMovie, listMovies } from '../utils/mergeMovie';

const logger = createLogger('MovieParser');

/** An element's trimmed text, or '' when the element or its text is missing. */
const textOf = (element: Element | null | undefined): string => element?.textContent.trim() ?? '';

/** The release year in "country / 2024 / אורך:92", if any; the running time is never one. */
function yearIn(element: Element | null | undefined): number | undefined {
  const text = textOf(element).replace(/אורך:\s*\d+/g, '');
  const match = /(?<!\d)(?:18|19|20)\d{2}(?!\d)/.exec(text);
  return match ? parseInt(match[0], 10) : undefined;
}

/** Minutes from "אורך:92". */
function durationIn(element: Element | null | undefined): number | undefined {
  const minutes = parseInt(/אורך:\s*(\d{1,3})(?!\d)/.exec(textOf(element))?.[1] ?? '', 10);
  return minutes > 0 ? minutes : undefined;
}

/** "צרפתית, אנגלית" and "רוסית ואנגלית" -> separate names. */
const namesIn = (list: string): string[] =>
  list
    .split(/\s*[,;+/|]\s*|\s+ו-?(?=\S)/)
    .map(name => name.replace(/[.\s]+$/, '').trim())
    .filter(name => name !== '');

/** "צרפתית, תרגום לעברית ואנגלית" -> spoken languages and subtitle languages. */
function parseLanguages(value: string): { languages?: string[]; subtitles?: string[] } {
  const none = /(?:ללא|בלי) (?:תרגום|כתוביות)/;
  const untranslated = none.test(value);
  const [spoken = '', ...translated] = value.replace(none, '').split(/(?:עם )?(?:תרגום|כתוביות)/);
  const languages = /מדובב|דיבוב/.test(spoken) ? ['עברית'] : namesIn(spoken);
  // "לעברית ולאנגלית" -> עברית, אנגלית (לטבית and ליטאית really do start with ל).
  const subtitles = namesIn(translated.join(',')).map(name => name.replace(/^[לב]-?(?!טבית|יטאית)/, ''));
  return {
    languages: languages.length > 0 ? languages : undefined,
    subtitles: untranslated ? [] : subtitles.length > 0 ? subtitles : undefined,
  };
}

/** The text after "label:" in the movie's h4 lines (the site sometimes repeats the label). */
function labelled(content: Element, label: string): string | undefined {
  for (const heading of content.querySelectorAll('h4')) {
    let text = textOf(heading);
    if (!text.startsWith(`${label}:`)) continue;
    while (text.startsWith(`${label}:`)) text = text.slice(label.length + 1).trim();
    return nonEmpty(text);
  }
  return undefined;
}

/** The value if it is an http(s) URL. */
function webUrl(value: string | null | undefined): string | undefined {
  return value !== null && value !== undefined && /^https?:\/\//i.test(value.trim()) ? value.trim() : undefined;
}

/** The first image with a matching file extension; lazy-loaded images keep it in data-src. */
function imageIn(element: Element | null | undefined, extension: RegExp): string | undefined {
  for (const img of element?.querySelectorAll('img') ?? []) {
    const src = img.getAttribute('data-src') ?? img.getAttribute('src');
    if (src !== null && extension.test(src)) return src;
  }
  return undefined;
}

/** "שבת 25.01.25" -> "2025-01-25" */
function dateFromHeader(header: string): string | undefined {
  const parts = header.split(' ')[1]?.split('.');
  if (parts?.length !== 3) return undefined;
  const [day, month, year] = parts;
  return `20${year}-${month}-${day}`;
}

/** Legacy parser for the old per-movie page layout. */
function parse(document: Document): Movie[] {
  const movieMap = new Map<string, Movie>();

  const titleDivs = document.querySelectorAll('div.title');
  logger.debug('Found title divs:', titleDivs.length);

  titleDivs.forEach((titleDiv, index) => {
    const title = textOf(titleDiv.querySelector('h3'));
    logger.debug(`Movie ${index + 1} title:`, title);

    let movie = movieMap.get(title);
    if (!movie) {
      movie = { title, screenings: [] };
      movieMap.set(title, movie);
    }

    const screeningBlocks = titleDiv.querySelectorAll('div.n_block_r');
    logger.debug(`Found ${screeningBlocks.length} screening blocks for movie:`, title);

    for (const screeningBlock of screeningBlocks) {
      const screeningText = textOf(screeningBlock.querySelector('p'));
      // Format: "25-01-2025 | שבת | 11:00"
      const [date, , time] = screeningText.split('|').map(part => part.trim());
      if (date !== undefined && time !== undefined) {
        const screening: Screening = { dateTime: `${date} ${time}`, venue: 'סינמטק תל אביב' };
        movie.screenings.push(screening);
        logger.debug('Added screening:', screening);
      }
    }
  });

  const movies = Array.from(movieMap.values());
  logger.debug('Total movies parsed:', movies.length);
  return movies;
}

const nonEmpty = (value: string | null | undefined): string | undefined =>
  value === null || value === undefined || value === '' ? undefined : value;

const screeningAt = (date: string, time: string, ticketUrl: string | undefined): Screening => ({
  dateTime: date === '' ? time : `${date} ${time}`,
  venue: 'Cinematheque TLV',
  ...(ticketUrl !== undefined && { ticketUrl }),
});

/** A movie in the grid layout: one movie per div.text-content. */
function extractMovieFromContainer(content: Element, date: string, movies: MoviesByTitle): void {
  const titleElement = content.querySelector('div.title');
  const titleLink = titleElement?.querySelector('h3 a') ?? titleElement?.querySelector('a');
  const title = textOf(titleLink);
  if (title === '') return;

  const description =
    nonEmpty(content.querySelector('div.paragraph p')?.textContent) ?? content.querySelector('div.desc')?.textContent ?? '';
  const imgUrl =
    imageIn(content.parentElement?.querySelector('div.img-wraper'), /\.(?:jpe?g|png|webp)$/i) ??
    imageIn(content, /\.jpg$/i);
  const metadata = titleElement?.querySelector('p');
  const language = labelled(content, 'שפה');

  const screenings = Array.from(content.querySelectorAll('span.time, div.time')).flatMap(element => {
    const time = textOf(element);
    const ticketUrl = webUrl(element.closest('a.cal_link')?.getAttribute('href'));
    return time === '' ? [] : [screeningAt(date, time, ticketUrl)];
  });

  addMovie(movies, {
    title,
    altName: altNameFrom(description),
    year: yearIn(metadata) ?? yearFromDescription(description),
    director: labelled(content, 'בימוי'),
    ...(language !== undefined && parseLanguages(language)),
    durationMinutes: durationIn(metadata),
    imgUrl,
    siteUrl: nonEmpty(titleLink?.getAttribute('href')),
    screenings,
  });
}

/** A movie inside a popup (div.outer-wrapper), which can hold several movies sharing one time. */
function extractMovieFromTitleElement(
  titleElement: Element,
  container: Element,
  date: string,
  movies: MoviesByTitle,
): void {
  const titleLink = titleElement.querySelector('h3 a') ?? titleElement.querySelector('a');
  const title = textOf(titleLink);
  if (title === '') return;

  // The venue (running time) precedes each title; its description and links follow it.
  const venue = titleElement.previousElementSibling;
  let description = '';
  let ticketUrl: string | undefined;
  for (
    let element = titleElement.nextElementSibling;
    element && !element.matches('div.title, div.venue');
    element = element.nextElementSibling
  ) {
    if (element.matches('div.desc')) description = textOf(element);
    if (element.matches('div.links')) {
      const order = Array.from(element.querySelectorAll('a')).find(link => textOf(link) === 'להזמנה');
      ticketUrl = webUrl(order?.getAttribute('href'));
    }
  }
  const time = textOf(container.querySelector('div.time'));

  addMovie(movies, {
    title,
    altName: altNameFrom(description),
    year: yearIn(titleElement.querySelector('p')) ?? yearFromDescription(description),
    durationMinutes: venue?.matches('div.venue') === true ? durationIn(venue) : undefined,
    siteUrl: nonEmpty(titleLink?.getAttribute('href')),
    screenings: time === '' ? [] : [screeningAt(date, time, ticketUrl)],
  });
}

/** Parses a day's schedule page (https://www.cinema.co.il/shown/?date=YYYY-MM-DD). */
function parseFromDateHtml(document: Document): Movie[] {
  // The page's own date header, falling back to the ?date= of the page URL.
  const date =
    dateFromHeader(textOf(document.querySelector('span.main-date'))) ??
    new URLSearchParams(document.location.search).get('date') ??
    '';

  const movies: MoviesByTitle = new Map();
  for (const content of document.querySelectorAll('div.text-content')) {
    extractMovieFromContainer(content, date, movies);
  }
  for (const wrapper of document.querySelectorAll('div.outer-wrapper')) {
    for (const titleElement of wrapper.querySelectorAll('div.title')) {
      extractMovieFromTitleElement(titleElement, wrapper, date, movies);
    }
  }
  return listMovies(movies);
}

export const MovieParser = { parse, parseFromDateHtml };
