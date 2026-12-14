export interface ApiEnvelope<T> {
  data: T | null;
  error: ApiErrorPayload | null;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  details: unknown;
}

export interface HealthStatus {
  status: "ok";
  service: string;
}

export type MediaWatchStatus =
  | "WANT_TO_WATCH"
  | "WATCHING"
  | "WATCHED"
  | "ON_HOLD"
  | "DROPPED";

export type LibraryMediaType = "MOVIE" | "TV";

export interface LibraryEntry {
  id: number;
  media_type: LibraryMediaType;
  tmdb_id: number;
  status: MediaWatchStatus;
  title: string;
  poster_path: string | null;
  poster_url: string | null;
  release_date: string | null;
  date_added: string;
  date_updated: string;
}

export interface WatchHistoryEntry {
  id: number;
  media_type: LibraryMediaType;
  tmdb_id: number;
  watched_date: string;
  notes: string;
  created_at: string;
  title: string;
  poster_url: string | null;
}
