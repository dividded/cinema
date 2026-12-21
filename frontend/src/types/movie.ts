import { z } from 'zod';
import { cleanAltName } from '../utils/format';

const AltNameSchema = z.string().transform(cleanAltName).optional();

export const ScreeningSchema = z.object({
  dateTime: z.string(),
  venue: z.string(),
  ticketUrl: z.string().optional(),
});
export type Screening = z.infer<typeof ScreeningSchema>;

export const MovieSchema = z.object({
  title: z.string(),
  originalTitle: z.string().optional(),
  altName: AltNameSchema,
  year: z.number().optional(),
  durationMinutes: z.number().optional(),
  director: z.string().optional(),
  /** Spoken languages, as Hebrew names. */
  languages: z.array(z.string()).optional(),
  /** Subtitle languages, as Hebrew names; empty when there are none. */
  subtitles: z.array(z.string()).optional(),
  imgUrl: z.string().optional(),
  siteUrl: z.string().optional(),
  screenings: z.array(ScreeningSchema),
});
export type Movie = z.infer<typeof MovieSchema>;

/** Every movie plus the dates the API actually has data for (unfetched dates are absent). */
export const ScheduleSchema = z.object({
  updatedAt: z.string().nullable(),
  dates: z.array(z.string()),
  movies: z.array(MovieSchema),
});
export type Schedule = z.infer<typeof ScheduleSchema>;

/** One month of past days, newest day first (same movie shape as the schedule). */
export const HistoryMonthSchema = z.object({
  month: z.string(),
  dates: z.array(z.string()),
  movies: z.array(MovieSchema),
});
export type HistoryMonth = z.infer<typeof HistoryMonthSchema>;

export const HistoryIndexSchema = z.object({
  months: z.array(z.object({ month: z.string(), days: z.number(), movies: z.number() })),
});
export type HistoryMonthSummary = z.infer<typeof HistoryIndexSchema>['months'][number];

/** Every movie the cinematheque has screened (or will), with all its screening times. */
export const ScreenedMovieSchema = z.object({
  title: z.string(),
  altName: AltNameSchema,
  year: z.number().optional(),
  siteUrl: z.string().optional(),
  /** "YYYY-MM-DD HH:MM", oldest first. */
  screenings: z.array(z.string()),
});
export type ScreenedMovie = z.infer<typeof ScreenedMovieSchema>;

export const ScreenedIndexSchema = z.object({ movies: z.array(ScreenedMovieSchema) });
