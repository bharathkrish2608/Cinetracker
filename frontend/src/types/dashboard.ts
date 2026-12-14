import type { LibraryMediaType } from "./api";

export interface MonthlyViewingPoint {
  month: string;
  label: string;
  count: number;
  movies: number;
  tv: number;
}

export interface GenreWatchCount {
  name: string;
  count: number;
}

export interface RecentlyWatchedItem {
  id: number;
  media_type: LibraryMediaType;
  tmdb_id: number;
  title: string;
  poster_url: string | null;
  watched_date: string;
  notes: string;
}

export interface PersonalDashboardStats {
  totalMoviesWatched: number;
  totalTvShowsWatched: number;
  totalWatchEntries: number;
  totalWatchMinutes: number;
  moviesWithRuntimeCount: number;
  averagePersonalRating: number | null;
  ratedTitlesCount: number;
  currentlyWatchingCount: number;
  wantToWatchCount: number;
  monthlyActivity: MonthlyViewingPoint[];
  topGenres: GenreWatchCount[];
  recentlyWatched: RecentlyWatchedItem[];
}
