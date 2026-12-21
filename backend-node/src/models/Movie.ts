export interface Screening {
  dateTime: string;
  venue: string;
  /** Booking page for this screening. */
  ticketUrl?: string;
}

export interface Movie {
  // Basic Info
  title: string;
  originalTitle?: string;
  altName?: string;
  year?: number;
  director?: string;

  // Technical Details
  /** Hebrew language names as written on the site. */
  languages?: string[];
  /** Subtitle languages; empty when the site says there are none, absent when it doesn't say. */
  subtitles?: string[];
  durationMinutes?: number;

  // URLs
  imgUrl?: string;
  siteUrl?: string;

  // Screenings
  screenings: Screening[];
}
