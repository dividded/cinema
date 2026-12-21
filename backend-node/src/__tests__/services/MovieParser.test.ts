import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import fs from 'fs';
import path from 'path';
import { MovieParser } from '../../services/MovieParser';

describe('MovieParser', () => {
  it('should parse movie data from HTML', () => {
    // Given
    const htmlContent = fs.readFileSync(
      path.join(__dirname, '../../__fixtures__/sample-movie-page.html'),
      'utf-8'
    );
    const dom = new JSDOM(htmlContent);
    const document = dom.window.document;

    // When
    const movies = MovieParser.parse(document);

    // Then
    expect(movies).not.toHaveLength(0);

    // Check for specific movie
    const dearEvanHansen = movies.find(movie => movie.title === 'אוון הנסן היקר');
    expect(dearEvanHansen).toBeDefined();

    if (dearEvanHansen) {
      expect(dearEvanHansen.screenings).not.toHaveLength(0);
      
      const firstScreening = dearEvanHansen.screenings[0];
      expect(firstScreening?.dateTime).toBeTruthy();
      expect(firstScreening?.venue).toBeTruthy();
    }

    // Verify no duplicate movies
    const uniqueTitles = new Set(movies.map(movie => movie.title));
    expect(uniqueTitles.size).toBe(movies.length);
  });

  it('should parse movie with english alt name and metadata correctly', () => {
    // Given
    const htmlContent = fs.readFileSync(
      path.join(__dirname, '../../__fixtures__/cinema_co_il_schedule.html'),
      'utf-8'
    );
    const dom = new JSDOM(htmlContent);
    const document = dom.window.document;

    // When
    const movies = MovieParser.parseFromDateHtml(document);

    // Then
    const movie = movies.find(m => m.title === 'הבעלים לשעבר');
    expect(movie).toBeDefined();
    expect(movie?.year).toBe(2023);
    expect(movie?.altName).toBe('Ex-Husbands');
    expect(movie?.imgUrl).toBe('https://www.cinema.co.il/wp-content/uploads/2024/08/הבעלים-לשעבר.jpg');
    expect(movie?.siteUrl).toBe('https://www.cinema.co.il/event/%d7%94%d7%91%d7%a2%d7%9c%d7%99%d7%9d-%d7%9c%d7%a9%d7%a2%d7%91%d7%a8/');
    
    const screening = movie?.screenings.find(s => 
      s.dateTime === '2025-01-25 11:30' && 
      s.venue === 'Cinematheque TLV'
    );
    expect(screening).toBeDefined();
  });

  it('should parse movie with english alt name from description correctly', () => {
    // Given
    const htmlContent = fs.readFileSync(
      path.join(__dirname, '../../__fixtures__/cinema_co_il_schedule.html'),
      'utf-8'
    );
    const dom = new JSDOM(htmlContent);
    const document = dom.window.document;

    // When
    const movies = MovieParser.parseFromDateHtml(document);

    // Then
    const movie = movies.find(m => m.title === 'הסיפור של סולימן');
    expect(movie).toBeDefined();
    expect(movie?.altName).toBe('The Story of Souleymane');
  });

  it('should parse at least 5 movies from another examples fixture', () => {
    // Given
    const htmlContent = fs.readFileSync(
      path.join(__dirname, '../../__fixtures__/cinema_co_another_examples.html'),
      'utf-8'
    );
    const dom = new JSDOM(htmlContent);
    const document = dom.window.document;

    // When
    const movies = MovieParser.parseFromDateHtml(document);

    // Then
    expect(movies.length).toBeGreaterThanOrEqual(5);
    
    // Verify no duplicate movies
    const uniqueTitles = new Set(movies.map(movie => movie.title));
    expect(uniqueTitles.size).toBe(movies.length);
    
    // Log the parsed movies for debugging
    console.log(`Parsed ${movies.length} movies:`, movies.map(m => m.title));
  });

  it('should parse specific movie with all metadata', () => {
    // Given
    const htmlContent = fs.readFileSync(
      path.join(__dirname, '../../__fixtures__/cinema_co_another_examples.html'),
      'utf-8'
    );
    const dom = new JSDOM(htmlContent);
    const document = dom.window.document;

    // When
    const movies = MovieParser.parseFromDateHtml(document);

    // Then - Find the specific movie
    const movie = movies.find(m => m.title === 'סוף שבוע בגליל | תרגום לצרפתית');
    
    expect(movie).toBeDefined();
    expect(movie?.title).toBe('סוף שבוע בגליל | תרגום לצרפתית');
    
    // Log all data we captured for this movie
    console.log('Movie data:', JSON.stringify(movie, null, 2));
    
    // Check for screenings
    expect(movie?.screenings).toBeDefined();
    expect(movie?.screenings.length).toBeGreaterThan(0);
  });

  it('should parse at least 5 movies from cinema another example fixture', () => {
    // Given
    const htmlContent = fs.readFileSync(
      path.join(__dirname, '../../__fixtures__/cinema_another_example.html'),
      'utf-8'
    );
    const dom = new JSDOM(htmlContent);
    const document = dom.window.document;

    // When
    const movies = MovieParser.parseFromDateHtml(document);

    // Then
    expect(movies.length).toBeGreaterThanOrEqual(5);
    
    // Verify no duplicate movies
    const uniqueTitles = new Set(movies.map(movie => movie.title));
    expect(uniqueTitles.size).toBe(movies.length);
    
    // Verify each movie has required fields
    movies.forEach(movie => {
      expect(movie.title).toBeTruthy();
      expect(movie.screenings).toBeDefined();
      expect(movie.screenings.length).toBeGreaterThan(0);
    });
    
    // Log the parsed movies for debugging
    console.log(`Parsed ${movies.length} movies from cinema_another_example.html:`);
    console.log(movies.map(m => m.title));
  });
}); 

describe('MovieParser with the 2026 layout', () => {
  const html = fs.readFileSync(path.join(__dirname, '../../__fixtures__/cinema_2026_layout.html'), 'utf-8');
  const movies = MovieParser.parseFromDateHtml(new JSDOM(html).window.document);
  const find = (title: string) => movies.find(movie => movie.title === title);

  it('reads metadata, lazy images and every showtime of the day with its booking link', () => {
    expect(find('הציירת והגנב')).toEqual({
      title: 'הציירת והגנב',
      altName: 'The Painter and the Thief',
      year: 2020,
      director: "בנג'מין רי",
      languages: ['אנגלית', 'נורווגית'],
      subtitles: ['עברית'],
      durationMinutes: 102,
      imgUrl: 'https://www.cinema.co.il/wp-content/uploads/painter.jpg',
      siteUrl: 'https://www.cinema.co.il/event/painter/',
      screenings: [
        { dateTime: '2026-12-24 11:00', venue: 'Cinematheque TLV', ticketUrl: 'https://cintlv.pres.global/order/135814' },
        { dateTime: '2026-12-24 18:00', venue: 'Cinematheque TLV', ticketUrl: 'https://cintlv.pres.global/order/135815' },
      ],
    });
  });

  it('leaves out what the page does not state, including non-web links', () => {
    const story = find('שעת סיפור');
    expect(story).toMatchObject({ languages: ['עברית'], subtitles: [] });
    expect(story?.year).toBeUndefined();
    expect(story?.durationMinutes).toBeUndefined();
    expect(story?.director).toBeUndefined();
    expect(story?.screenings).toEqual([{ dateTime: '2026-12-24 16:45', venue: 'Cinematheque TLV' }]);
  });

  it('drops a repeated label', () => {
    const doubled = html.replace('בימוי:', 'בימוי: בימוי: ');
    const [first] = MovieParser.parseFromDateHtml(new JSDOM(doubled).window.document).filter(movie => movie.director !== undefined);
    expect(first?.director).toBe("בנג'מין רי");
  });

  it('reads movies that only appear in a popup', () => {
    const late = find('מופע לילה');
    expect(late?.durationMinutes).toBeUndefined();
    expect(late?.languages).toBeUndefined();
    expect(late?.screenings[0]?.ticketUrl).toBe('https://cintlv.pres.global/order/136893');
  });

  it.each([
    ['צרפתית, אנגלית, תרגום לעברית ואנגלית', ['צרפתית', 'אנגלית'], ['עברית', 'אנגלית']],
    ['רוסית ואנגלית, תרגום לעברית ולאנגלית', ['רוסית', 'אנגלית'], ['עברית', 'אנגלית']],
    ['וייטנאמית, תרגום לעברית', ['וייטנאמית'], ['עברית']],
    ['עברית', ['עברית'], undefined],
    ['אנגלית וספרדית | תרגום לעברית', ['אנגלית', 'ספרדית'], ['עברית']],
  ])('splits the language line "%s"', (line, languages, subtitles) => {
    const page = `<div class="text-content"><div class="title"><h3><a href="#">x</a></h3></div><h4>שפה:${line}</h4></div>`;
    const [movie] = MovieParser.parseFromDateHtml(new JSDOM(page).window.document);
    expect(movie?.languages).toEqual(languages);
    expect(movie?.subtitles).toEqual(subtitles);
  });
});
